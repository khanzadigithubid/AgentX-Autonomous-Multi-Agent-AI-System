"""
Unified LLM client via OpenRouter.
Wraps the OpenAI-compatible API so every agent uses the same interface.
"""
from __future__ import annotations

import time
from typing import AsyncGenerator, Optional

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)


def get_llm_client() -> AsyncOpenAI:
    return AsyncOpenAI(
        api_key=settings.OPENROUTER_API_KEY,
        base_url=settings.OPENROUTER_BASE_URL,
        default_headers={
            "HTTP-Referer": "https://agentx.ai",
            "X-Title": "AgentX Multi-Agent System",
        },
    )


class LLMClient:
    """Thin async wrapper around OpenRouter with token tracking."""

    def __init__(self, model: Optional[str] = None):
        self.model = model or settings.DEFAULT_MODEL
        self._client = get_llm_client()

    async def chat(
        self,
        messages: list[dict],
        temperature: float = 0.3,
        max_tokens: int = 4096,
        json_mode: bool = False,
    ) -> dict:
        """Return dict with keys: content, tokens_used, model, latency_ms."""
        start = time.time()
        kwargs: dict = dict(
            model=self.model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
        )
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        response = await self._client.chat.completions.create(**kwargs)
        latency_ms = int((time.time() - start) * 1000)

        choice = response.choices[0]
        usage = response.usage

        logger.debug(
            "llm_response",
            model=self.model,
            tokens=usage.total_tokens if usage else 0,
            latency_ms=latency_ms,
        )

        return {
            "content": choice.message.content,
            "tokens_used": usage.total_tokens if usage else 0,
            "prompt_tokens": usage.prompt_tokens if usage else 0,
            "completion_tokens": usage.completion_tokens if usage else 0,
            "model": response.model,
            "latency_ms": latency_ms,
            "finish_reason": choice.finish_reason,
        }

    async def stream(
        self,
        messages: list[dict],
        temperature: float = 0.3,
        max_tokens: int = 4096,
    ) -> AsyncGenerator[str, None]:
        """Yield content chunks for streaming responses."""
        stream = await self._client.chat.completions.create(
            model=self.model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                yield delta.content

    async def embed(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for a list of texts."""
        response = await self._client.embeddings.create(
            model=settings.EMBEDDING_MODEL,
            input=texts,
        )
        return [item.embedding for item in response.data]
