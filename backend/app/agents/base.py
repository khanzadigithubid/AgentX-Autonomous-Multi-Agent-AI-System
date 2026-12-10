"""
Abstract base class for all AgentX agents.
Every specialized agent inherits from BaseAgent and implements `run()`.
"""
from __future__ import annotations

import time
import uuid
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Optional

from app.agents.llm_client import LLMClient
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)


@dataclass
class AgentContext:
    """Shared context passed between agents in a workflow."""
    task_id: str
    user_id: str
    original_request: str
    plan: Optional[dict] = None
    research_results: Optional[str] = None
    code_output: Optional[str] = None
    data_insights: Optional[str] = None
    content_output: Optional[str] = None
    qa_feedback: Optional[str] = None
    history: list[dict] = field(default_factory=list)
    metadata: dict = field(default_factory=dict)

    def add_to_history(self, agent: str, result: str) -> None:
        self.history.append({"agent": agent, "result": result})

    def to_summary(self) -> str:
        parts = [f"Task: {self.original_request}"]
        if self.research_results:
            parts.append(f"Research: {self.research_results[:500]}...")
        if self.plan:
            parts.append(f"Plan: {self.plan}")
        if self.code_output:
            parts.append(f"Code: {self.code_output[:300]}...")
        if self.data_insights:
            parts.append(f"Data Analysis: {self.data_insights[:300]}...")
        return "\n\n".join(parts)


@dataclass
class AgentResult:
    """Standardized result returned by every agent."""
    agent_type: str
    success: bool
    output: str
    tokens_used: int = 0
    latency_ms: int = 0
    metadata: dict = field(default_factory=dict)
    error: Optional[str] = None


class BaseAgent(ABC):
    """
    All agents share:
    - An LLM client
    - A system prompt
    - Structured logging
    - Token / latency tracking
    """

    agent_type: str = "base"
    default_temperature: float = 0.3
    default_max_tokens: int = 4096

    def __init__(self, model: Optional[str] = None):
        self.model = model or settings.DEFAULT_MODEL
        self.llm = LLMClient(model=self.model)
        self.logger = get_logger(f"agent.{self.agent_type}")

    @property
    @abstractmethod
    def system_prompt(self) -> str:
        """The agent's role definition injected as the system message."""
        ...

    @abstractmethod
    async def run(self, context: AgentContext, **kwargs) -> AgentResult:
        """Execute this agent's specific task given shared context."""
        ...

    async def _chat(
        self,
        user_message: str,
        extra_messages: Optional[list[dict]] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        json_mode: bool = False,
    ) -> dict:
        messages = [{"role": "system", "content": self.system_prompt}]
        if extra_messages:
            messages.extend(extra_messages)
        messages.append({"role": "user", "content": user_message})

        return await self.llm.chat(
            messages=messages,
            temperature=temperature or self.default_temperature,
            max_tokens=max_tokens or self.default_max_tokens,
            json_mode=json_mode,
        )

    def _make_result(self, response: dict, output: Optional[str] = None, **meta) -> AgentResult:
        return AgentResult(
            agent_type=self.agent_type,
            success=True,
            output=output or response["content"],
            tokens_used=response.get("tokens_used", 0),
            latency_ms=response.get("latency_ms", 0),
            metadata={"model": response.get("model"), **meta},
        )

    def _error_result(self, error: str) -> AgentResult:
        self.logger.error("agent_error", agent=self.agent_type, error=error)
        return AgentResult(
            agent_type=self.agent_type,
            success=False,
            output="",
            error=error,
        )
