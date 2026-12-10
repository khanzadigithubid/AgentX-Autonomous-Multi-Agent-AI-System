"""Task management routes — CRUD + execution."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.db.base import get_db
from app.db.models.task import ExecutionLog, Task
from app.db.models.user import User
from app.schemas.task import (
    CreateTaskRequest,
    ExecutionLogResponse,
    TaskListResponse,
    TaskResponse,
)
from app.services.task_service import TaskService

router = APIRouter(prefix="/tasks", tags=["Tasks"])


async def _load_task_with_steps(db: AsyncSession, task_id: str, owner_id: str) -> Task | None:
    """Load a task with steps eagerly to avoid lazy-load greenlet errors."""
    result = await db.execute(
        select(Task)
        .options(selectinload(Task.steps))
        .where(Task.id == task_id, Task.owner_id == owner_id)
    )
    return result.scalar_one_or_none()


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_and_run_task(
    body: CreateTaskRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    svc = TaskService(db)
    task = await svc.create_task(
        owner_id=str(current_user.id),
        title=body.title,
        description=body.description,
        priority=body.priority,
    )
    task_id = str(task.id)
    background_tasks.add_task(_run_task_bg, task_id)
    # Reload with steps (empty at this point) to satisfy response model
    fresh = await _load_task_with_steps(db, task_id, str(current_user.id))
    return fresh


async def _run_task_bg(task_id: str):
    from app.db.base import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(select(Task).where(Task.id == task_id))
            task = result.scalar_one_or_none()
            if task:
                svc = TaskService(db)
                await svc.run_task(task)
                await db.commit()
        except Exception:
            await db.rollback()


@router.get("/", response_model=TaskListResponse)
async def list_tasks(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = (
        select(Task)
        .options(selectinload(Task.steps))
        .where(Task.owner_id == str(current_user.id))
    )
    if status_filter:
        q = q.where(Task.status == status_filter)
    q = q.order_by(Task.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(q)
    tasks = list(result.scalars().all())

    count_q = select(func.count()).select_from(Task).where(Task.owner_id == str(current_user.id))
    if status_filter:
        count_q = count_q.where(Task.status == status_filter)
    total = await db.scalar(count_q) or 0

    return TaskListResponse(items=tasks, total=total, limit=limit, offset=offset)


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = await _load_task_with_steps(db, task_id, str(current_user.id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return task


@router.post("/{task_id}/approve", response_model=TaskResponse)
async def approve_task(
    task_id: str,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = await _load_task_with_steps(db, task_id, str(current_user.id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    if task.status != "awaiting_approval":
        raise HTTPException(status_code=400, detail="Task is not awaiting approval.")
    task.status = "running"
    await db.flush()
    background_tasks.add_task(_approve_task_bg, task_id, str(current_user.id))
    return task


async def _approve_task_bg(task_id: str, approver_id: str):
    from app.db.base import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(select(Task).where(Task.id == task_id))
            task = result.scalar_one_or_none()
            if task:
                svc = TaskService(db)
                await svc.approve_task(task, approver_id)
                await db.commit()
        except Exception:
            await db.rollback()


@router.post("/{task_id}/cancel", response_model=TaskResponse)
async def cancel_task(
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = await _load_task_with_steps(db, task_id, str(current_user.id))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.status = "cancelled"
    await db.flush()
    return task


@router.get("/{task_id}/logs", response_model=list[ExecutionLogResponse])
async def get_task_logs(
    task_id: str,
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify ownership
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.owner_id == str(current_user.id))
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Task not found.")
    logs_result = await db.execute(
        select(ExecutionLog)
        .where(ExecutionLog.task_id == task_id)
        .order_by(ExecutionLog.timestamp.asc())
        .limit(limit)
    )
    return list(logs_result.scalars().all())
