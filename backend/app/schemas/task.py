"""Pydantic schemas for task endpoints."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class CreateTaskRequest(BaseModel):
    title: str = Field(min_length=5, max_length=500)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: str = Field(default="medium", pattern=r"^(low|medium|high|critical)$")


class TaskStepResponse(BaseModel):
    id: str
    order: int
    name: str
    agent_type: str
    status: str
    output_data: Optional[dict]
    tokens_used: int
    execution_time_ms: Optional[int]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]

    model_config = {"from_attributes": True}


class TaskResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    status: str
    priority: str
    assigned_agents: list
    final_result: Optional[str]
    error_message: Optional[str]
    tokens_used: int
    execution_time_ms: Optional[int]
    cost_usd: float
    requires_approval: bool
    approved_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime]
    steps: list[TaskStepResponse] = []

    model_config = {"from_attributes": True}


class TaskListResponse(BaseModel):
    items: list[TaskResponse]
    total: int
    limit: int
    offset: int


class ExecutionLogResponse(BaseModel):
    id: str
    agent_type: Optional[str]
    level: str
    message: str
    log_metadata: Optional[dict] = None
    timestamp: datetime

    model_config = {"from_attributes": True}
