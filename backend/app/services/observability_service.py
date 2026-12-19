"""
Observability Service — creates and updates AgentExecution, DecisionLog,
OutputVersion, QAReview, QAIssue, and WorkflowTrace records.

All methods are async and work with the existing SQLAlchemy session.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.observability import (
    AgentExecution,
    AgentHandoff,
    DecisionLog,
    OutputVersion,
    QAIssue,
    QAReview,
    WorkflowTrace,
)
from app.core.logging import get_logger

logger = get_logger(__name__)


# ── Helpers ────────────────────────────────────────────────────────────────────

def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _truncate(text: Optional[str], limit: int = 2000) -> Optional[str]:
    if text and len(text) > limit:
        return text[:limit] + "…[truncated]"
    return text


# ── AgentExecution ─────────────────────────────────────────────────────────────

async def start_agent_execution(
    db: AsyncSession,
    task_id: str,
    agent_type: str,
    execution_order: int,
    input_summary: Optional[str] = None,
    model_used: Optional[str] = None,
) -> AgentExecution:
    """Call at the START of an agent run. Returns persisted record."""
    ae = AgentExecution(
        task_id=task_id,
        agent_type=agent_type,
        execution_order=execution_order,
        input_summary=_truncate(input_summary, 500),
        status="running",
        model_used=model_used,
        started_at=_now(),
    )
    db.add(ae)
    await db.flush()
    logger.debug("agent_exec_started", task_id=task_id, agent=agent_type, exec_id=ae.id)
    return ae


async def complete_agent_execution(
    db: AsyncSession,
    execution: AgentExecution,
    output: str,
    tokens_used: int = 0,
    duration_ms: int = 0,
    tools_used: Optional[list] = None,
    metadata: Optional[dict] = None,
) -> AgentExecution:
    """Call at the END of a successful agent run."""
    execution.status = "completed"
    execution.full_output = _truncate(output, 4000)
    execution.output_summary = _truncate(output, 300)
    execution.tokens_used = tokens_used
    execution.duration_ms = duration_ms
    execution.completed_at = _now()
    execution.tools_used = tools_used or []
    execution.exec_metadata = metadata or {}
    await db.flush()
    logger.debug("agent_exec_completed", exec_id=execution.id, tokens=tokens_used)
    return execution


async def fail_agent_execution(
    db: AsyncSession,
    execution: AgentExecution,
    error: str,
    duration_ms: int = 0,
) -> AgentExecution:
    """Call when an agent run fails."""
    execution.status = "failed"
    execution.error_message = _truncate(error, 500)
    execution.duration_ms = duration_ms
    execution.completed_at = _now()
    await db.flush()
    logger.debug("agent_exec_failed", exec_id=execution.id, error=error[:100])
    return execution


# ── OutputVersion ──────────────────────────────────────────────────────────────

async def create_output_version(
    db: AsyncSession,
    task_id: str,
    agent_type: str,
    content: str,
    agent_execution_id: Optional[str] = None,
    change_summary: Optional[str] = None,
    change_reason: Optional[str] = None,
    is_final: bool = False,
) -> OutputVersion:
    """Create an immutable snapshot of an agent output."""
    # Find latest version number for this agent/task
    result = await db.execute(
        select(OutputVersion)
        .where(
            OutputVersion.task_id == task_id,
            OutputVersion.agent_type == agent_type,
        )
        .order_by(OutputVersion.version_number.desc())
        .limit(1)
    )
    prev = result.scalar_one_or_none()
    version_number = (prev.version_number + 1) if prev else 1
    previous_id = prev.id if prev else None

    ov = OutputVersion(
        task_id=task_id,
        agent_type=agent_type,
        agent_execution_id=agent_execution_id,
        version_number=version_number,
        content=content,
        content_hash=_sha256(content),
        change_summary=change_summary,
        change_reason=change_reason,
        is_final=is_final,
        previous_version_id=previous_id,
    )
    db.add(ov)
    await db.flush()
    logger.debug("output_version_created", task_id=task_id, agent=agent_type, version=version_number)
    return ov


# ── DecisionLog ────────────────────────────────────────────────────────────────

async def log_decision(
    db: AsyncSession,
    task_id: str,
    agent_type: str,
    decision_type: str,
    description: str,
    agent_execution_id: Optional[str] = None,
    reasoning: Optional[str] = None,
    previous_version_id: Optional[str] = None,
    new_version_id: Optional[str] = None,
    metadata: Optional[dict] = None,
) -> DecisionLog:
    """Record a decision event in the audit trail."""
    dl = DecisionLog(
        task_id=task_id,
        agent_execution_id=agent_execution_id,
        agent_type=agent_type,
        decision_type=decision_type,
        description=description,
        reasoning=_truncate(reasoning, 500),
        previous_version_id=previous_version_id,
        new_version_id=new_version_id,
        decision_metadata=metadata or {},
    )
    db.add(dl)
    await db.flush()
    return dl


# ── AgentHandoff ───────────────────────────────────────────────────────────────

async def record_handoff(
    db: AsyncSession,
    task_id: str,
    from_agent: str,
    to_agent: str,
    from_execution_id: Optional[str] = None,
    handoff_type: str = "sequential",
    context_passed: Optional[dict] = None,
    instructions: Optional[str] = None,
) -> AgentHandoff:
    ah = AgentHandoff(
        task_id=task_id,
        from_agent=from_agent,
        to_agent=to_agent,
        from_execution_id=from_execution_id,
        handoff_type=handoff_type,
        context_passed=context_passed or {},
        instructions=_truncate(instructions, 300),
        handoff_at=_now(),
    )
    db.add(ah)
    await db.flush()
    return ah


# ── QAReview ───────────────────────────────────────────────────────────────────

async def create_qa_review(
    db: AsyncSession,
    task_id: str,
    qa_assessment: dict,
    target_execution_id: Optional[str] = None,
    qa_execution_id: Optional[str] = None,
    review_round: int = 1,
) -> QAReview:
    """Persist a QA review from the QA Agent's JSON assessment."""
    verdict = qa_assessment.get("verdict", "PASS")
    issues_data = qa_assessment.get("issues", [])

    correction_needed = verdict == "FAIL" or any(
        i.get("severity") == "critical" for i in issues_data
    )
    correction_agent = None
    if correction_needed and issues_data:
        # Target the most critical issue's category
        for issue in issues_data:
            if issue.get("severity") == "critical":
                correction_agent = _infer_responsible_agent(issue.get("category", ""))
                break

    review = QAReview(
        task_id=task_id,
        qa_execution_id=qa_execution_id,
        target_execution_id=target_execution_id,
        verdict=verdict,
        quality_score=qa_assessment.get("quality_score", 0.0),
        completeness_score=qa_assessment.get("completeness_score", 0.0),
        accuracy_score=qa_assessment.get("accuracy_score", 0.0),
        summary=_truncate(qa_assessment.get("summary", ""), 500),
        strengths=qa_assessment.get("strengths", []),
        approved=qa_assessment.get("approved", True),
        correction_requested=correction_needed,
        correction_target_agent=correction_agent,
        correction_instructions=_build_correction_instructions(issues_data),
        review_round=review_round,
    )
    db.add(review)
    await db.flush()

    # Persist individual issues
    for issue_data in issues_data:
        issue = QAIssue(
            qa_review_id=review.id,
            task_id=task_id,
            severity=issue_data.get("severity", "minor"),
            category=issue_data.get("category", "general"),
            description=_truncate(issue_data.get("description", ""), 500),
            suggestion=_truncate(issue_data.get("suggestion", ""), 300),
            affected_agent=_infer_responsible_agent(issue_data.get("category", "")),
        )
        db.add(issue)

    await db.flush()
    logger.info(
        "qa_review_created",
        task_id=task_id,
        verdict=verdict,
        issues=len(issues_data),
        correction=correction_needed,
    )
    return review


def _infer_responsible_agent(category: str) -> Optional[str]:
    mapping = {
        "code": "coding",
        "accuracy": "research",
        "completeness": "content",
        "logic": "planning",
        "style": "content",
        "relevance": "content",
        "security": "qa",
    }
    return mapping.get(category.lower())


def _build_correction_instructions(issues: list[dict]) -> Optional[str]:
    critical = [i for i in issues if i.get("severity") == "critical"]
    major = [i for i in issues if i.get("severity") == "major"]
    to_fix = critical + major
    if not to_fix:
        return None
    lines = ["Please address the following issues:"]
    for i, issue in enumerate(to_fix[:5], 1):
        lines.append(f"{i}. [{issue.get('severity','').upper()}] {issue.get('description','')}")
        if issue.get("suggestion"):
            lines.append(f"   Fix: {issue.get('suggestion')}")
    return "\n".join(lines)


# ── WorkflowTrace ──────────────────────────────────────────────────────────────

async def get_or_create_workflow_trace(
    db: AsyncSession,
    task_id: str,
) -> WorkflowTrace:
    result = await db.execute(
        select(WorkflowTrace).where(WorkflowTrace.task_id == task_id)
    )
    trace = result.scalar_one_or_none()
    if not trace:
        trace = WorkflowTrace(task_id=task_id, started_at=_now())
        db.add(trace)
        await db.flush()
    return trace


async def update_workflow_trace(
    db: AsyncSession,
    task_id: str,
    agent_type: str,
    execution_id: str,
    status: str,
    duration_ms: int = 0,
    tokens: int = 0,
) -> WorkflowTrace:
    trace = await get_or_create_workflow_trace(db, task_id)
    sequence = list(trace.agent_sequence or [])
    sequence.append({
        "agent": agent_type,
        "execution_id": execution_id,
        "status": status,
        "duration_ms": duration_ms,
        "tokens": tokens,
        "timestamp": _now().isoformat(),
    })
    trace.agent_sequence = sequence
    trace.total_agents = len(sequence)
    trace.successful_agents = sum(1 for s in sequence if s["status"] == "completed")
    trace.failed_agents = sum(1 for s in sequence if s["status"] == "failed")
    trace.total_tokens = sum(s.get("tokens", 0) for s in sequence)
    await db.flush()
    return trace


async def finalize_workflow_trace(
    db: AsyncSession,
    task_id: str,
    workflow_status: str,
    total_duration_ms: int = 0,
    qa_verdict: Optional[str] = None,
    qa_score: Optional[float] = None,
) -> WorkflowTrace:
    trace = await get_or_create_workflow_trace(db, task_id)

    # Count QA issues
    issues_result = await db.execute(
        select(QAIssue).where(QAIssue.task_id == task_id)
    )
    all_issues = list(issues_result.scalars().all())

    reviews_result = await db.execute(
        select(QAReview).where(QAReview.task_id == task_id, QAReview.correction_requested == True)
    )
    corrections = list(reviews_result.scalars().all())

    trace.workflow_status = workflow_status
    trace.total_duration_ms = total_duration_ms
    trace.qa_verdict = qa_verdict
    trace.qa_score = qa_score
    trace.qa_issues_count = len(all_issues)
    trace.qa_corrections_count = len(corrections)
    trace.completed_at = _now()
    await db.flush()
    return trace
