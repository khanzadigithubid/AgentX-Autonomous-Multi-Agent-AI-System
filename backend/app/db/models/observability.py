"""
Observability models — Agent Execution tracking, Decision Audit Trail,
QA Reviews, and Workflow Tracing.
Compatible with SQLite (dev) and PostgreSQL (production).
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, DateTime, Float, ForeignKey,
    Integer, JSON, String, Text, Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


# ── AgentExecution ─────────────────────────────────────────────────────────────

class AgentExecution(Base):
    """
    One record per agent invocation inside a task workflow.
    Captures input, output, timing, and status.
    """
    __tablename__ = "agent_executions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    agent_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    execution_order: Mapped[int] = mapped_column(Integer, default=0)

    # Input / Output
    input_summary: Mapped[str] = mapped_column(Text, nullable=True)
    output_summary: Mapped[str] = mapped_column(Text, nullable=True)
    full_output: Mapped[str] = mapped_column(Text, nullable=True)

    # Status & timing
    status: Mapped[str] = mapped_column(String(20), default="running")  # running|completed|failed|skipped
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)

    # Resource usage
    tokens_used: Mapped[int] = mapped_column(Integer, default=0)
    model_used: Mapped[str] = mapped_column(String(100), nullable=True)

    # Tools & errors
    tools_used: Mapped[list] = mapped_column(JSON, default=list)
    error_message: Mapped[str] = mapped_column(Text, nullable=True)
    warnings: Mapped[list] = mapped_column(JSON, default=list)

    # Extra metadata
    exec_metadata: Mapped[dict] = mapped_column(JSON, default=dict)

    # Relationships
    handoffs_sent: Mapped[list["AgentHandoff"]] = relationship(
        "AgentHandoff",
        foreign_keys="AgentHandoff.from_execution_id",
        back_populates="from_execution",
        cascade="all, delete-orphan",
    )
    handoffs_received: Mapped[list["AgentHandoff"]] = relationship(
        "AgentHandoff",
        foreign_keys="AgentHandoff.to_execution_id",
        back_populates="to_execution",
    )
    decision_logs: Mapped[list["DecisionLog"]] = relationship(
        "DecisionLog", back_populates="agent_execution", cascade="all, delete-orphan"
    )
    output_versions: Mapped[list["OutputVersion"]] = relationship(
        "OutputVersion", back_populates="agent_execution", cascade="all, delete-orphan"
    )
    qa_reviews: Mapped[list["QAReview"]] = relationship(
        "QAReview",
        foreign_keys="QAReview.target_execution_id",
        back_populates="target_execution",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_agent_exec_task_agent", "task_id", "agent_type"),
    )


# ── AgentHandoff ───────────────────────────────────────────────────────────────

class AgentHandoff(Base):
    """
    Records agent-to-agent communication / task handoff events.
    """
    __tablename__ = "agent_handoffs"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    from_agent: Mapped[str] = mapped_column(String(50), nullable=False)
    to_agent: Mapped[str] = mapped_column(String(50), nullable=False)
    from_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="CASCADE"),
        nullable=True
    )
    to_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="SET NULL"),
        nullable=True
    )

    handoff_type: Mapped[str] = mapped_column(String(30), default="sequential")
    # sequential | correction_request | approval_request | escalation

    context_passed: Mapped[dict] = mapped_column(JSON, default=dict)
    instructions: Mapped[str] = mapped_column(Text, nullable=True)
    handoff_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    from_execution: Mapped["AgentExecution"] = relationship(
        "AgentExecution",
        foreign_keys=[from_execution_id],
        back_populates="handoffs_sent",
    )
    to_execution: Mapped["AgentExecution"] = relationship(
        "AgentExecution",
        foreign_keys=[to_execution_id],
        back_populates="handoffs_received",
    )


# ── DecisionLog ────────────────────────────────────────────────────────────────

class DecisionLog(Base):
    """
    Records every decision / transformation an agent makes.
    Supports full audit trail — what changed, why, and who did it.
    """
    __tablename__ = "decision_logs"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    agent_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="CASCADE"),
        nullable=True
    )
    agent_type: Mapped[str] = mapped_column(String(50), nullable=False)

    # What was decided
    decision_type: Mapped[str] = mapped_column(String(50), nullable=False)
    # plan_created | output_generated | output_modified | correction_applied
    # qa_flagged | qa_approved | qa_rejected | handoff_initiated

    description: Mapped[str] = mapped_column(Text, nullable=False)
    reasoning: Mapped[str] = mapped_column(Text, nullable=True)

    # Version tracking
    previous_version_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("output_versions.id", ondelete="SET NULL"),
        nullable=True
    )
    new_version_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("output_versions.id", ondelete="SET NULL"),
        nullable=True
    )

    decision_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )

    agent_execution: Mapped["AgentExecution"] = relationship(
        "AgentExecution", back_populates="decision_logs"
    )


# ── OutputVersion ──────────────────────────────────────────────────────────────

class OutputVersion(Base):
    """
    Immutable snapshot of an agent's output at a point in time.
    Enables diff / comparison between versions.
    """
    __tablename__ = "output_versions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    agent_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="CASCADE"),
        nullable=True
    )
    agent_type: Mapped[str] = mapped_column(String(50), nullable=False)

    version_number: Mapped[int] = mapped_column(Integer, default=1)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=True)  # SHA-256

    change_summary: Mapped[str] = mapped_column(Text, nullable=True)
    change_reason: Mapped[str] = mapped_column(Text, nullable=True)
    is_final: Mapped[bool] = mapped_column(Boolean, default=False)

    # Link to previous version
    previous_version_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("output_versions.id", ondelete="SET NULL"),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )

    agent_execution: Mapped["AgentExecution"] = relationship(
        "AgentExecution", back_populates="output_versions"
    )

    __table_args__ = (
        Index("ix_output_version_task_agent", "task_id", "agent_type"),
    )


# ── QAReview ───────────────────────────────────────────────────────────────────

class QAReview(Base):
    """
    QA Agent review record — one per QA check on an agent execution.
    """
    __tablename__ = "qa_reviews"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    qa_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="CASCADE"),
        nullable=True
    )
    # The execution being reviewed
    target_execution_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("agent_executions.id", ondelete="CASCADE"),
        nullable=True
    )

    verdict: Mapped[str] = mapped_column(String(30), nullable=False)
    # PASS | PASS_WITH_WARNINGS | FAIL

    quality_score: Mapped[float] = mapped_column(Float, default=0.0)
    completeness_score: Mapped[float] = mapped_column(Float, default=0.0)
    accuracy_score: Mapped[float] = mapped_column(Float, default=0.0)

    summary: Mapped[str] = mapped_column(Text, nullable=True)
    strengths: Mapped[list] = mapped_column(JSON, default=list)
    approved: Mapped[bool] = mapped_column(Boolean, default=True)

    # Correction tracking
    correction_requested: Mapped[bool] = mapped_column(Boolean, default=False)
    correction_target_agent: Mapped[str] = mapped_column(String(50), nullable=True)
    correction_instructions: Mapped[str] = mapped_column(Text, nullable=True)
    correction_applied: Mapped[bool] = mapped_column(Boolean, default=False)
    review_round: Mapped[int] = mapped_column(Integer, default=1)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )

    target_execution: Mapped["AgentExecution"] = relationship(
        "AgentExecution",
        foreign_keys=[target_execution_id],
        back_populates="qa_reviews",
    )
    issues: Mapped[list["QAIssue"]] = relationship(
        "QAIssue", back_populates="qa_review", cascade="all, delete-orphan"
    )


# ── QAIssue ────────────────────────────────────────────────────────────────────

class QAIssue(Base):
    """
    Individual issue detected by QA Agent during a review.
    """
    __tablename__ = "qa_issues"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    qa_review_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("qa_reviews.id", ondelete="CASCADE"),
        nullable=False, index=True
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False
    )

    severity: Mapped[str] = mapped_column(String(20), nullable=False)
    # critical | major | minor | info

    category: Mapped[str] = mapped_column(String(50), nullable=False)
    # accuracy | completeness | code | logic | style | security | relevance

    description: Mapped[str] = mapped_column(Text, nullable=False)
    suggestion: Mapped[str] = mapped_column(Text, nullable=True)
    affected_agent: Mapped[str] = mapped_column(String(50), nullable=True)
    resolved: Mapped[bool] = mapped_column(Boolean, default=False)
    resolution_note: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    qa_review: Mapped["QAReview"] = relationship("QAReview", back_populates="issues")


# ── WorkflowTrace ──────────────────────────────────────────────────────────────

class WorkflowTrace(Base):
    """
    High-level trace of an entire workflow run —
    sequence of agents, timing, and overall result.
    """
    __tablename__ = "workflow_traces"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    task_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tasks.id", ondelete="CASCADE"),
        nullable=False, unique=True, index=True
    )

    # Sequence of agent executions in order
    agent_sequence: Mapped[list] = mapped_column(JSON, default=list)
    # [{"agent": "manager", "execution_id": "...", "status": "completed", "duration_ms": 1200}]

    total_agents: Mapped[int] = mapped_column(Integer, default=0)
    successful_agents: Mapped[int] = mapped_column(Integer, default=0)
    failed_agents: Mapped[int] = mapped_column(Integer, default=0)

    workflow_status: Mapped[str] = mapped_column(String(30), default="running")
    total_duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    total_tokens: Mapped[int] = mapped_column(Integer, default=0)

    # QA summary
    qa_verdict: Mapped[str] = mapped_column(String(30), nullable=True)
    qa_score: Mapped[float] = mapped_column(Float, nullable=True)
    qa_issues_count: Mapped[int] = mapped_column(Integer, default=0)
    qa_corrections_count: Mapped[int] = mapped_column(Integer, default=0)

    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    trace_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
