"""
Research Agent — web search + document retrieval + synthesis.
Uses Tavily for live web search and the RAG service for document context.
"""
from __future__ import annotations

import json
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)


class ResearchAgent(BaseAgent):
    agent_type = "research"
    default_temperature = 0.2

    @property
    def system_prompt(self) -> str:
        return """You are the Research Agent of AgentX.

Your responsibilities:
1. Analyse the research query carefully.
2. Synthesise web search results and document context into a coherent, well-structured summary.
3. Cite sources where available.
4. Identify knowledge gaps and flag them.
5. Return findings in clear, structured markdown.

Output format:
## Research Summary
[2–3 paragraph synthesis]

## Key Findings
- Finding 1
- Finding 2

## Sources
- [title](url)

## Knowledge Gaps
- Gap 1 (if any)

Be factual. If information is uncertain, say so. Never fabricate sources."""

    async def _web_search(self, query: str) -> list[dict]:
        """Call Tavily search API and return results list."""
        if not settings.TAVILY_API_KEY:
            return []
        try:
            from tavily import TavilyClient
            client = TavilyClient(api_key=settings.TAVILY_API_KEY)
            response = client.search(
                query=query,
                search_depth="advanced",
                max_results=5,
                include_answer=True,
            )
            return response.get("results", [])
        except Exception as e:
            self.logger.warning("tavily_error", error=str(e))
            return []

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            query = task or context.original_request
            self.logger.info("research_start", task_id=context.task_id, query=query[:100])

            # 1. Web search
            search_results = await self._web_search(query)
            search_context = ""
            if search_results:
                search_context = "## Web Search Results\n\n"
                for r in search_results:
                    search_context += f"### {r.get('title', 'Result')}\n"
                    search_context += f"URL: {r.get('url', '')}\n"
                    search_context += f"{r.get('content', '')}\n\n"
            else:
                search_context = "No live web search results available. Rely on training knowledge."

            # 2. Build prompt with context
            user_message = f"""Research Query: {query}

{search_context}

Please synthesise the above information into a comprehensive research summary."""

            response = await self._chat(user_message=user_message)
            context.research_results = response["content"]
            context.add_to_history("research", response["content"])

            self.logger.info(
                "research_complete",
                task_id=context.task_id,
                tokens=response["tokens_used"],
            )
            return self._make_result(
                response,
                sources_found=len(search_results),
                web_search_used=bool(search_results),
            )
        except Exception as exc:
            return self._error_result(str(exc))
