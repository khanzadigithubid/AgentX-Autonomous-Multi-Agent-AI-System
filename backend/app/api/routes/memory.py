"""
Memory API — CRUD for agent long-term memory entries.
"""
from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.base import get_db
from app.db.models.memory import MemoryEntry
from app.db.models.user import User

router = APIRouter(prefix="/memory", tags=["Memory"])


# ── Schemas ────────────────────────────────────────────────────────────────────

class MemoryEntryResponse(BaseModel):
    id: str
    agent_type: Optional[str]
    memory_type: str
    content: str
    importance: float
    tags: list
    access_count: int
    created_at: str
    task_id: Optional[str] = None

    model_config = {"from_attributes": True}


class CreateMemoryRequest(BaseModel):
    content: str
    memory_type: str = "semantic"
    agent_type: Optional[str] = None
    importance: float = 0.5
    tags: list = []
    task_id: Optional[str] = None


# ── Routes ─────────────────────────────────────────────────────────────────────

@router.get("/", response_model=List[MemoryEntryResponse])
async def list_memories(
    memory_type: Optional[str] = Query(None),
    agent_type: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return memory entries for the current user, newest first."""
    q = select(MemoryEntry).where(MemoryEntry.user_id == current_user.id)
    if memory_type:
        q = q.where(MemoryEntry.memory_type == memory_type)
    if agent_type:
        q = q.where(MemoryEntry.agent_type == agent_type)
    q = q.order_by(MemoryEntry.created_at.desc()).limit(limit).offset(offset)
    rows = (await db.execute(q)).scalars().all()
    return [
        MemoryEntryResponse(
            id=m.id,
            agent_type=m.agent_type,
            memory_type=m.memory_type,
            content=m.content,
            importance=m.importance,
            tags=m.tags or [],
            access_count=m.access_count,
            created_at=m.created_at.isoformat(),
            task_id=m.task_id,
        )
        for m in rows
    ]


@router.post("/", response_model=MemoryEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_memory(
    body: CreateMemoryRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Manually store a memory entry."""
    entry = MemoryEntry(
        user_id=current_user.id,
        content=body.content,
        memory_type=body.memory_type,
        agent_type=body.agent_type,
        importance=body.importance,
        tags=body.tags,
        task_id=body.task_id,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return MemoryEntryResponse(
        id=entry.id,
        agent_type=entry.agent_type,
        memory_type=entry.memory_type,
        content=entry.content,
        importance=entry.importance,
        tags=entry.tags or [],
        access_count=entry.access_count,
        created_at=entry.created_at.isoformat(),
        task_id=entry.task_id,
    )


@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_memory(
    memory_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a memory entry owned by the current user."""
    result = await db.execute(
        select(MemoryEntry).where(
            MemoryEntry.id == memory_id,
            MemoryEntry.user_id == current_user.id,
        )
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="Memory entry not found.")
    await db.delete(entry)
    await db.commit()


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
async def clear_all_memories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete all memory entries for the current user."""
    await db.execute(
        delete(MemoryEntry).where(MemoryEntry.user_id == current_user.id)
    )
    await db.commit()
