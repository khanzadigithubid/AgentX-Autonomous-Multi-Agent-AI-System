"""
Task Service — business logic for creating and running tasks.
Now integrates full observability tracking via ObservabilityService.
"""
from __future__ import annotations

import json
import time
import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func

from app.db.models.task import Task, TaskStatus, TaskStep, ExecutionLog
from app.workflows.graph import run_workflow
from app.core.logging import get_logger
from app.services import observability_service as obs

logger = get_logger(__name__)


class TaskService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_task(
        self,
        owner_id: str,
        title: str,
        description: Optional[str] = None,
        priority: str = "medium",
    ) -> Task:
        task = Task(
            owner_id=str(owner_id),
            title=title,
            description=description,
            priority=priority,
            status="pending",
            assigned_agents=[],
        )
        self.db.add(task)
        await self.db.flush()
        await self.db.refresh(task)
        logger.info("task_created", task_id=str(task.id), owner=str(owner_id))
        return task

    async def run_task(self, task: Task) -> Task:
        """Execute the full multi-agent workflow with observability tracking."""
        task.status = "running"
        task.updated_at = datetime.now(timezone.utc)
        await self.db.flush()

        # Create workflow trace
        await obs.get_or_create_workflow_trace(self.db, str(task.id))

        try:
            start_time = datetime.now(timezone.utc)
            start_ms = int(start_time.timestamp() * 1000)

            full_request = task.title
            if task.description:
                full_request += "\n\n" + task.description

            # ── Run workflow with per-agent tracking ──────────────────────────
            final_state = await run_workflow(
                task_id=str(task.id),
                user_id=str(task.owner_id),
                request=full_request,
            )

            end_time = datetime.now(timezone.utc)
            elapsed_ms = int((end_time - start_time).total_seconds() * 1000)

            task.final_result = final_state.get("final_output")
            task.tokens_used = final_state.get("total_tokens", 0)
            task.execution_time_ms = elapsed_ms
            task.assigned_agents = final_state.get("completed_agents", [])

            workflow_status = final_state.get("status", "completed")
            if workflow_status == "awaiting_approval":
                task.status = "awaiting_approval"
                task.requires_approval = True
            elif workflow_status == "failed":
                task.status = "failed"
                task.error_message = final_state.get("error")
            else:
                task.status = "completed"
                task.completed_at = end_time

            # ── Create TaskStep records ───────────────────────────────────────
            results = final_state.get("results", {})
            agent_executions: dict[str, str] = {}  # agent_type -> execution_id
            exec_order = 0

            for order, agent_type in enumerate(final_state.get("completed_agents", []), 1):
                agent_output = str(results.get(agent_type, ""))
                step = TaskStep(
                    task_id=task.id,
                    order=order,
                    name=f"{agent_type.replace('_', ' ').title()} Agent",
                    agent_type=agent_type,
                    status="completed",
                    output_data={"output": agent_output[:2000]},
                )
                self.db.add(step)
                exec_order = order

                # Create AgentExecution record
                from app.core.config import settings
                ae = await obs.start_agent_execution(
                    self.db,
                    task_id=str(task.id),
                    agent_type=agent_type,
                    execution_order=order,
                    input_summary=full_request[:300] if order == 1 else f"Previous context from {task.assigned_agents[order-2] if order > 1 else 'user'}",
                    model_used=settings.DEFAULT_MODEL,
                )
                await obs.complete_agent_execution(
                    self.db,
                    execution=ae,
                    output=agent_output,
                    tokens_used=0,  # per-agent tokens not tracked in current workflow
                    duration_ms=0,
                )
                agent_executions[agent_type] = ae.id

                # Create OutputVersion
                ov = await obs.create_output_version(
                    self.db,
                    task_id=str(task.id),
                    agent_type=agent_type,
                    content=agent_output,
                    agent_execution_id=ae.id,
                    change_summary=f"Initial output from {agent_type} agent",
                    is_final=(agent_type == task.assigned_agents[-1] if task.assigned_agents else False),
                )

                # Decision log
                await obs.log_decision(
                    self.db,
                    task_id=str(task.id),
                    agent_type=agent_type,
                    decision_type="output_generated",
                    description=f"{agent_type.replace('_',' ').title()} agent generated output",
                    agent_execution_id=ae.id,
                    new_version_id=ov.id,
                    metadata={"output_length": len(agent_output), "version": ov.version_number},
                )

                # Update workflow trace
                await obs.update_workflow_trace(
                    self.db,
                    task_id=str(task.id),
                    agent_type=agent_type,
                    execution_id=ae.id,
                    status="completed",
                    tokens=0,
                )

            # ── Record handoffs between agents ────────────────────────────────
            completed = final_state.get("completed_agents", [])
            for i in range(len(completed) - 1):
                from_a = completed[i]
                to_a = completed[i + 1]
                await obs.record_handoff(
                    self.db,
                    task_id=str(task.id),
                    from_agent=from_a,
                    to_agent=to_a,
                    from_execution_id=agent_executions.get(from_a),
                    handoff_type="sequential",
                    instructions=f"Pass context to {to_a} agent",
                )

            # ── QA Review if qa ran ───────────────────────────────────────────
            qa_output = results.get("qa")
            qa_verdict = None
            qa_score = None
            if qa_output:
                try:
                    qa_data = json.loads(qa_output)
                    qa_verdict = qa_data.get("verdict")
                    qa_score = qa_data.get("quality_score")
                    await obs.create_qa_review(
                        self.db,
                        task_id=str(task.id),
                        qa_assessment=qa_data,
                        qa_execution_id=agent_executions.get("qa"),
                        review_round=1,
                    )
                    await obs.log_decision(
                        self.db,
                        task_id=str(task.id),
                        agent_type="qa",
                        decision_type="qa_approved" if qa_data.get("approved") else "qa_rejected",
                        description=f"QA verdict: {qa_verdict} (score: {qa_score:.2f})" if qa_score else f"QA verdict: {qa_verdict}",
                        agent_execution_id=agent_executions.get("qa"),
                        reasoning=qa_data.get("summary"),
                    )
                except (json.JSONDecodeError, TypeError):
                    pass

            # ── Finalize trace ────────────────────────────────────────────────
            await obs.finalize_workflow_trace(
                self.db,
                task_id=str(task.id),
                workflow_status=task.status,
                total_duration_ms=elapsed_ms,
                qa_verdict=qa_verdict,
                qa_score=qa_score,
            )

            # ── Execution log ─────────────────────────────────────────────────
            self.db.add(ExecutionLog(
                task_id=task.id,
                agent_type="system",
                level="info",
                message=f"Workflow completed with status: {task.status}",
                log_metadata={
                    "tokens_used": task.tokens_used,
                    "execution_time_ms": elapsed_ms,
                    "agents": task.assigned_agents,
                    "qa_verdict": qa_verdict,
                },
            ))

            await self.db.flush()
            logger.info(
                "task_completed",
                task_id=str(task.id),
                status=task.status,
                tokens=task.tokens_used,
            )
            return task

        except Exception as exc:
            task.status = "failed"
            task.error_message = str(exc)
            self.db.add(ExecutionLog(
                task_id=task.id,
                agent_type="system",
                level="error",
                message=f"Task failed: {exc}",
            ))
            # Finalize trace as failed
            try:
                await obs.finalize_workflow_trace(
                    self.db,
                    task_id=str(task.id),
                    workflow_status="failed",
                )
            except Exception:
                pass
            await self.db.flush()
            logger.error("task_failed", task_id=str(task.id), error=str(exc))
            raise

    async def get_tasks(
        self,
        owner_id: str,
        limit: int = 50,
        offset: int = 0,
        status: Optional[str] = None,
    ) -> list[Task]:
        q = select(Task).where(Task.owner_id == str(owner_id))
        if status:
            q = q.where(Task.status == status)
        q = q.order_by(desc(Task.created_at)).limit(limit).offset(offset)
        result = await self.db.execute(q)
        return list(result.scalars().all())

    async def get_task(self, task_id: str, owner_id: str) -> Optional[Task]:
        result = await self.db.execute(
            select(Task).where(
                Task.id == str(task_id),
                Task.owner_id == str(owner_id),
            )
        )
        return result.scalar_one_or_none()

    async def approve_task(self, task: Task, approver_id: str) -> Task:
        task.status = "running"
        task.approved_by = str(approver_id)
        task.approved_at = datetime.now(timezone.utc)
        await self.db.flush()
        await obs.log_decision(
            self.db,
            task_id=str(task.id),
            agent_type="system",
            decision_type="approval_granted",
            description=f"Task approved by user {approver_id}",
            metadata={"approver_id": approver_id},
        )
        return await self.run_task(task)

    async def cancel_task(self, task: Task) -> Task:
        task.status = "cancelled"
        await self.db.flush()
        return task
