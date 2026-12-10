"""Analytics routes — dashboard metrics and reports."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select

from app.api.deps import get_current_user
from app.db.base import get_db
from app.db.models.task import Task, ExecutionLog
from app.db.models.memory import Document
from app.db.models.user import User
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/analytics", tags=["Analytics"])


class DashboardStats(BaseModel):
    total_tasks: int
    completed_tasks: int
    failed_tasks: int
    running_tasks: int
    total_tokens_used: int
    total_cost_usd: float
    avg_execution_time_ms: float
    documents_uploaded: int
    success_rate: float
    tasks_today: int


class TaskTrend(BaseModel):
    date: str
    completed: int
    failed: int
    tokens: int


class AgentUsageStat(BaseModel):
    agent_type: str
    usage_count: int
    percentage: float


@router.get("/dashboard", response_model=DashboardStats)
async def dashboard_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    uid = str(current_user.id)

    total = await db.scalar(select(func.count()).select_from(Task).where(Task.owner_id == uid)) or 0
    completed = await db.scalar(select(func.count()).select_from(Task).where(Task.owner_id == uid, Task.status == "completed")) or 0
    failed = await db.scalar(select(func.count()).select_from(Task).where(Task.owner_id == uid, Task.status == "failed")) or 0
    running = await db.scalar(select(func.count()).select_from(Task).where(Task.owner_id == uid, Task.status == "running")) or 0

    tokens_result = await db.scalar(select(func.sum(Task.tokens_used)).where(Task.owner_id == uid)) or 0
    cost_result = await db.scalar(select(func.sum(Task.cost_usd)).where(Task.owner_id == uid)) or 0.0
    avg_time = await db.scalar(select(func.avg(Task.execution_time_ms)).where(Task.owner_id == uid, Task.execution_time_ms.isnot(None))) or 0.0

    docs = await db.scalar(select(func.count()).select_from(Document).where(Document.user_id == uid)) or 0

    today = datetime.now(timezone.utc).date()
    tasks_today = await db.scalar(
        select(func.count()).select_from(Task).where(
            Task.owner_id == uid,
            func.date(Task.created_at) == today,
        )
    ) or 0

    success_rate = completed / max(total, 1)

    return DashboardStats(
        total_tasks=total,
        completed_tasks=completed,
        failed_tasks=failed,
        running_tasks=running,
        total_tokens_used=tokens_result,
        total_cost_usd=float(cost_result),
        avg_execution_time_ms=float(avg_time),
        documents_uploaded=docs,
        success_rate=round(success_rate, 3),
        tasks_today=tasks_today,
    )


@router.get("/trends", response_model=list[TaskTrend])
async def task_trends(
    days: int = 14,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Daily task completion trend for the last N days."""
    start = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(
            func.date(Task.created_at).label("date"),
            func.count().filter(Task.status == "completed").label("completed"),
            func.count().filter(Task.status == "failed").label("failed"),
            func.sum(Task.tokens_used).label("tokens"),
        )
        .where(Task.owner_id == str(current_user.id), Task.created_at >= start)
        .group_by(func.date(Task.created_at))
        .order_by(func.date(Task.created_at))
    )
    rows = result.all()
    return [
        TaskTrend(
            date=str(r.date),
            completed=r.completed or 0,
            failed=r.failed or 0,
            tokens=r.tokens or 0,
        )
        for r in rows
    ]


@router.get("/agent-usage", response_model=list[AgentUsageStat])
async def agent_usage(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """How many times each agent type has been used across all tasks."""
    result = await db.execute(
        select(Task.assigned_agents).where(Task.owner_id == str(current_user.id))
    )
    rows = result.scalars().all()

    counts: dict[str, int] = {}
    total = 0
    for agents_list in rows:
        if agents_list:
            for a in agents_list:
                counts[a] = counts.get(a, 0) + 1
                total += 1

    return [
        AgentUsageStat(
            agent_type=k,
            usage_count=v,
            percentage=round(v / max(total, 1) * 100, 1),
        )
        for k, v in sorted(counts.items(), key=lambda x: x[1], reverse=True)
    ]
