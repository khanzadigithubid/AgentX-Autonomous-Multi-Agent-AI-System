"""Agent configuration and metrics routes."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import datetime, timezone

from app.api.deps import get_current_user, require_admin
from app.db.base import get_db
from app.db.models.agent import AgentConfig, AgentMetrics, AgentType
from app.db.models.user import User
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/agents", tags=["Agents"])

AGENT_DEFAULTS = [
    {"agent_type": "manager",       "display_name": "Manager Agent",       "description": "Understands requests and orchestrates agents.", "avatar_color": "#8b5cf6"},
    {"agent_type": "research",      "display_name": "Research Agent",      "description": "Searches and synthesises information.",          "avatar_color": "#3b82f6"},
    {"agent_type": "planning",      "display_name": "Planning Agent",      "description": "Breaks complex goals into executable steps.",    "avatar_color": "#10b981"},
    {"agent_type": "coding",        "display_name": "Coding Agent",        "description": "Generates, reviews, and debugs code.",          "avatar_color": "#f59e0b"},
    {"agent_type": "data_analysis", "display_name": "Data Analysis Agent", "description": "Analyses data and generates insights.",         "avatar_color": "#ec4899"},
    {"agent_type": "content",       "display_name": "Content Agent",       "description": "Creates reports and professional content.",     "avatar_color": "#06b6d4"},
    {"agent_type": "qa",            "display_name": "QA Agent",            "description": "Verifies outputs and validates results.",       "avatar_color": "#84cc16"},
]


class AgentConfigResponse(BaseModel):
    agent_type: str
    display_name: str
    description: Optional[str]
    model: str
    temperature: float
    max_tokens: int
    is_active: bool
    avatar_color: str
    enabled_tools: list

    model_config = {"from_attributes": True}


class AgentUpdateRequest(BaseModel):
    model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None
    is_active: Optional[bool] = None
    enabled_tools: Optional[list] = None


class AgentMetricsResponse(BaseModel):
    agent_type: str
    tasks_handled: int
    tasks_succeeded: int
    tasks_failed: int
    total_tokens: int
    total_cost_usd: float
    avg_execution_ms: float
    avg_quality_score: float
    success_rate: float

    model_config = {"from_attributes": True}


@router.get("/", response_model=list[AgentConfigResponse])
async def list_agents(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all agent configs, seeding defaults if none exist."""
    result = await db.execute(select(AgentConfig))
    configs = list(result.scalars().all())

    if not configs:
        from app.core.config import settings
        for d in AGENT_DEFAULTS:
            cfg = AgentConfig(
                agent_type=d["agent_type"],
                display_name=d["display_name"],
                description=d["description"],
                model=settings.DEFAULT_MODEL,
                avatar_color=d["avatar_color"],
                enabled_tools=[],
            )
            db.add(cfg)
        await db.flush()
        result = await db.execute(select(AgentConfig))
        configs = list(result.scalars().all())

    return configs


@router.get("/{agent_type}", response_model=AgentConfigResponse)
async def get_agent(
    agent_type: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(AgentConfig).where(AgentConfig.agent_type == agent_type)
    )
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Agent config not found.")
    return config


@router.patch("/{agent_type}", response_model=AgentConfigResponse)
async def update_agent(
    agent_type: str,
    body: AgentUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    result = await db.execute(
        select(AgentConfig).where(AgentConfig.agent_type == agent_type)
    )
    config = result.scalar_one_or_none()
    if not config:
        raise HTTPException(status_code=404, detail="Agent config not found.")

    for field, val in body.model_dump(exclude_none=True).items():
        setattr(config, field, val)
    config.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return config


@router.get("/metrics/summary", response_model=list[AgentMetricsResponse])
async def agent_metrics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(AgentMetrics).order_by(desc(AgentMetrics.date)).limit(50)
    )
    metrics = list(result.scalars().all())
    # Aggregate by agent_type
    agg: dict[str, dict] = {}
    for m in metrics:
        key = m.agent_type.value if hasattr(m.agent_type, "value") else m.agent_type
        if key not in agg:
            agg[key] = {
                "agent_type": key,
                "tasks_handled": 0,
                "tasks_succeeded": 0,
                "tasks_failed": 0,
                "total_tokens": 0,
                "total_cost_usd": 0.0,
                "avg_execution_ms": 0.0,
                "avg_quality_score": 0.0,
                "count": 0,
            }
        agg[key]["tasks_handled"] += m.tasks_handled
        agg[key]["tasks_succeeded"] += m.tasks_succeeded
        agg[key]["tasks_failed"] += m.tasks_failed
        agg[key]["total_tokens"] += m.total_tokens
        agg[key]["total_cost_usd"] += m.total_cost_usd
        agg[key]["avg_execution_ms"] += m.avg_execution_ms
        agg[key]["avg_quality_score"] += m.avg_quality_score
        agg[key]["count"] += 1

    out = []
    for key, v in agg.items():
        c = max(v["count"], 1)
        v["avg_execution_ms"] /= c
        v["avg_quality_score"] /= c
        v["success_rate"] = v["tasks_succeeded"] / max(v["tasks_handled"], 1)
        del v["count"]
        out.append(v)

    return out
