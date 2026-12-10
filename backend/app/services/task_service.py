"""
Task Service — business logic for creating and running tasks.
Bridges the HTTP layer with the LangGraph workflow engine.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func

from app.db.models.task import Task, TaskStatus, TaskStep, ExecutionLog
from app.workflows.graph import run_workflow
from app.core.logging import get_logger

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
        """Execute the full multi-agent workflow for a task."""
        task.status = "running"
        task.updated_at = datetime.now(timezone.utc)
        await self.db.flush()

        try:
            start_time = datetime.now(timezone.utc)
            full_request = task.title
            if task.description:
                full_request += "\n\n" + task.description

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

            # Create step records
            results = final_state.get("results", {})
            for order, agent_type in enumerate(final_state.get("completed_agents", []), 1):
                step = TaskStep(
                    task_id=task.id,
                    order=order,
                    name=f"{agent_type.replace('_', ' ').title()} Agent",
                    agent_type=agent_type,
                    status="completed",
                    output_data={"output": str(results.get(agent_type, ""))[:2000]},
                )
                self.db.add(step)

            self.db.add(ExecutionLog(
                task_id=task.id,
                agent_type="system",
                level="info",
                message=f"Workflow completed with status: {task.status}",
                metadata={
                    "tokens_used": task.tokens_used,
                    "execution_time_ms": elapsed_ms,
                    "agents": task.assigned_agents,
                },
            ))

            await self.db.flush()
            logger.info("task_completed", task_id=str(task.id), status=task.status, tokens=task.tokens_used)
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
        return await self.run_task(task)

    async def cancel_task(self, task: Task) -> Task:
        task.status = "cancelled"
        await self.db.flush()
        return task
