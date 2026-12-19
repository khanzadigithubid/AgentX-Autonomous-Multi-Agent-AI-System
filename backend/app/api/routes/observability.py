"""
Observability API — Agent Execution timeline, Decision Audit Trail,
QA Reports, and Workflow Traces.
"""
from __future__ import annotations

from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, desc, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.db.base import get_db
from app.db.models.observability import (
    AgentExecution, AgentHandoff, DecisionLog,
    OutputVersion, QAReview, QAIssue, WorkflowTrace,
)
from app.db.models.task import Task
from app.db.models.user import User

router = APIRouter(prefix="/observability", tags=["Observability"])


# ── Pydantic response schemas ──────────────────────────────────────────────────

class AgentExecutionResponse(BaseModel):
    id: str
    task_id: str
    agent_type: str
    execution_order: int
    input_summary: Optional[str]
    output_summary: Optional[str]
    full_output: Optional[str]
    status: str
    started_at: datetime
    completed_at: Optional[datetime]
    duration_ms: int
    tokens_used: int
    model_used: Optional[str]
    tools_used: list
    error_message: Optional[str]
    warnings: list
    exec_metadata: dict
    model_config = {"from_attributes": True}


class AgentHandoffResponse(BaseModel):
    id: str
    task_id: str
    from_agent: str
    to_agent: str
    from_execution_id: Optional[str]
    to_execution_id: Optional[str]
    handoff_type: str
    instructions: Optional[str]
    handoff_at: datetime
    model_config = {"from_attributes": True}


class DecisionLogResponse(BaseModel):
    id: str
    task_id: str
    agent_execution_id: Optional[str]
    agent_type: str
    decision_type: str
    description: str
    reasoning: Optional[str]
    previous_version_id: Optional[str]
    new_version_id: Optional[str]
    decision_metadata: dict
    created_at: datetime
    model_config = {"from_attributes": True}


class OutputVersionResponse(BaseModel):
    id: str
    task_id: str
    agent_execution_id: Optional[str]
    agent_type: str
    version_number: int
    content: str
    content_hash: Optional[str]
    change_summary: Optional[str]
    change_reason: Optional[str]
    is_final: bool
    previous_version_id: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}


class QAIssueResponse(BaseModel):
    id: str
    qa_review_id: str
    task_id: str
    severity: str
    category: str
    description: str
    suggestion: Optional[str]
    affected_agent: Optional[str]
    resolved: bool
    resolution_note: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}


class QAReviewResponse(BaseModel):
    id: str
    task_id: str
    qa_execution_id: Optional[str]
    target_execution_id: Optional[str]
    verdict: str
    quality_score: float
    completeness_score: float
    accuracy_score: float
    summary: Optional[str]
    strengths: list
    approved: bool
    correction_requested: bool
    correction_target_agent: Optional[str]
    correction_instructions: Optional[str]
    correction_applied: bool
    review_round: int
    created_at: datetime
    issues: List[QAIssueResponse] = []
    model_config = {"from_attributes": True}


class WorkflowTraceResponse(BaseModel):
    id: str
    task_id: str
    agent_sequence: list
    total_agents: int
    successful_agents: int
    failed_agents: int
    workflow_status: str
    total_duration_ms: int
    total_tokens: int
    qa_verdict: Optional[str]
    qa_score: Optional[float]
    qa_issues_count: int
    qa_corrections_count: int
    started_at: datetime
    completed_at: Optional[datetime]
    trace_metadata: dict
    model_config = {"from_attributes": True}


# ── Helpers ────────────────────────────────────────────────────────────────────

async def _verify_task_owner(db: AsyncSession, task_id: str, user_id: str) -> Task:
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.owner_id == user_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return task


# ── Endpoints ──────────────────────────────────────────────────────────────────

# --- Live Execution ---

@router.get("/tasks/{task_id}/executions", response_model=List[AgentExecutionResponse])
async def get_agent_executions(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all agent executions for a task in timeline order."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    result = await db.execute(
        select(AgentExecution)
        .where(AgentExecution.task_id == task_id)
        .order_by(AgentExecution.execution_order.asc())
    )
    return list(result.scalars().all())


@router.get("/tasks/{task_id}/executions/{execution_id}", response_model=AgentExecutionResponse)
async def get_agent_execution(
    task_id: str,
    execution_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _verify_task_owner(db, task_id, str(current_user.id))
    result = await db.execute(
        select(AgentExecution).where(
            AgentExecution.id == execution_id,
            AgentExecution.task_id == task_id,
        )
    )
    ae = result.scalar_one_or_none()
    if not ae:
        raise HTTPException(status_code=404, detail="Execution not found.")
    return ae


@router.get("/tasks/{task_id}/handoffs", response_model=List[AgentHandoffResponse])
async def get_agent_handoffs(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get agent-to-agent communication/handoff records."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    result = await db.execute(
        select(AgentHandoff)
        .where(AgentHandoff.task_id == task_id)
        .order_by(AgentHandoff.handoff_at.asc())
    )
    return list(result.scalars().all())


# --- Decision Audit Trail ---

@router.get("/tasks/{task_id}/decisions", response_model=List[DecisionLogResponse])
async def get_decision_audit_trail(
    task_id: str,
    agent_type: Optional[str] = Query(None),
    decision_type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Full decision audit trail for a task."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    q = select(DecisionLog).where(DecisionLog.task_id == task_id)
    if agent_type:
        q = q.where(DecisionLog.agent_type == agent_type)
    if decision_type:
        q = q.where(DecisionLog.decision_type == decision_type)
    q = q.order_by(DecisionLog.created_at.asc())
    result = await db.execute(q)
    return list(result.scalars().all())


# --- Output Versions ---

@router.get("/tasks/{task_id}/versions", response_model=List[OutputVersionResponse])
async def get_output_versions(
    task_id: str,
    agent_type: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all output versions for a task (optionally filtered by agent)."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    q = select(OutputVersion).where(OutputVersion.task_id == task_id)
    if agent_type:
        q = q.where(OutputVersion.agent_type == agent_type)
    q = q.order_by(OutputVersion.created_at.asc())
    result = await db.execute(q)
    return list(result.scalars().all())


@router.get("/versions/{version_id}/compare", response_model=dict)
async def compare_versions(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Compare an output version with its previous version."""
    result = await db.execute(
        select(OutputVersion).where(OutputVersion.id == version_id)
    )
    current_v = result.scalar_one_or_none()
    if not current_v:
        raise HTTPException(status_code=404, detail="Version not found.")

    # Verify ownership
    await _verify_task_owner(db, current_v.task_id, str(current_user.id))

    previous_v = None
    if current_v.previous_version_id:
        prev_result = await db.execute(
            select(OutputVersion).where(OutputVersion.id == current_v.previous_version_id)
        )
        previous_v = prev_result.scalar_one_or_none()

    return {
        "current": {
            "id": current_v.id,
            "version": current_v.version_number,
            "agent_type": current_v.agent_type,
            "content": current_v.content,
            "change_summary": current_v.change_summary,
            "change_reason": current_v.change_reason,
            "created_at": current_v.created_at.isoformat(),
            "content_hash": current_v.content_hash,
        },
        "previous": {
            "id": previous_v.id,
            "version": previous_v.version_number,
            "content": previous_v.content,
            "created_at": previous_v.created_at.isoformat(),
        } if previous_v else None,
        "has_previous": previous_v is not None,
    }


# --- QA Reports ---

@router.get("/tasks/{task_id}/qa-reviews", response_model=List[QAReviewResponse])
async def get_qa_reviews(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all QA review records for a task with their issues."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    result = await db.execute(
        select(QAReview)
        .options(selectinload(QAReview.issues))
        .where(QAReview.task_id == task_id)
        .order_by(QAReview.created_at.asc())
    )
    return list(result.scalars().all())


@router.get("/tasks/{task_id}/qa-issues", response_model=List[QAIssueResponse])
async def get_qa_issues(
    task_id: str,
    severity: Optional[str] = Query(None),
    resolved: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get QA issues for a task with optional filters."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    q = select(QAIssue).where(QAIssue.task_id == task_id)
    if severity:
        q = q.where(QAIssue.severity == severity)
    if resolved is not None:
        q = q.where(QAIssue.resolved == resolved)
    q = q.order_by(QAIssue.created_at.asc())
    result = await db.execute(q)
    return list(result.scalars().all())


# --- Workflow Trace ---

@router.get("/tasks/{task_id}/trace", response_model=WorkflowTraceResponse)
async def get_workflow_trace(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the full workflow trace for a task."""
    await _verify_task_owner(db, task_id, str(current_user.id))
    result = await db.execute(
        select(WorkflowTrace).where(WorkflowTrace.task_id == task_id)
    )
    trace = result.scalar_one_or_none()
    if not trace:
        raise HTTPException(status_code=404, detail="Workflow trace not found.")
    return trace


# --- Summary / Dashboard ---

@router.get("/summary", response_model=dict)
async def observability_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """High-level observability stats for the current user."""
    from sqlalchemy import func
    uid = str(current_user.id)

    # Get all task IDs for user
    task_ids_result = await db.execute(
        select(Task.id).where(Task.owner_id == uid)
    )
    task_ids = [r[0] for r in task_ids_result.all()]

    if not task_ids:
        return {
            "total_executions": 0, "successful_executions": 0,
            "failed_executions": 0, "avg_duration_ms": 0,
            "total_qa_reviews": 0, "qa_pass_rate": 0.0,
            "total_issues": 0, "critical_issues": 0,
            "total_decisions": 0, "total_versions": 0,
        }

    total_exec = await db.scalar(
        select(func.count()).select_from(AgentExecution)
        .where(AgentExecution.task_id.in_(task_ids))
    ) or 0

    success_exec = await db.scalar(
        select(func.count()).select_from(AgentExecution)
        .where(AgentExecution.task_id.in_(task_ids), AgentExecution.status == "completed")
    ) or 0

    failed_exec = await db.scalar(
        select(func.count()).select_from(AgentExecution)
        .where(AgentExecution.task_id.in_(task_ids), AgentExecution.status == "failed")
    ) or 0

    avg_dur = await db.scalar(
        select(func.avg(AgentExecution.duration_ms))
        .where(AgentExecution.task_id.in_(task_ids), AgentExecution.duration_ms > 0)
    ) or 0.0

    total_qa = await db.scalar(
        select(func.count()).select_from(QAReview)
        .where(QAReview.task_id.in_(task_ids))
    ) or 0

    qa_pass = await db.scalar(
        select(func.count()).select_from(QAReview)
        .where(QAReview.task_id.in_(task_ids), QAReview.approved == True)
    ) or 0

    total_issues = await db.scalar(
        select(func.count()).select_from(QAIssue)
        .where(QAIssue.task_id.in_(task_ids))
    ) or 0

    critical_issues = await db.scalar(
        select(func.count()).select_from(QAIssue)
        .where(QAIssue.task_id.in_(task_ids), QAIssue.severity == "critical")
    ) or 0

    total_decisions = await db.scalar(
        select(func.count()).select_from(DecisionLog)
        .where(DecisionLog.task_id.in_(task_ids))
    ) or 0

    total_versions = await db.scalar(
        select(func.count()).select_from(OutputVersion)
        .where(OutputVersion.task_id.in_(task_ids))
    ) or 0

    return {
        "total_executions": total_exec,
        "successful_executions": success_exec,
        "failed_executions": failed_exec,
        "avg_duration_ms": round(float(avg_dur), 1),
        "total_qa_reviews": total_qa,
        "qa_pass_rate": round(qa_pass / max(total_qa, 1), 3),
        "total_issues": total_issues,
        "critical_issues": critical_issues,
        "total_decisions": total_decisions,
        "total_versions": total_versions,
    }
