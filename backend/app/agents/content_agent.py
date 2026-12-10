"""
Content Agent — produces reports, documentation, articles, and professional written content.
"""
from __future__ import annotations

from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


class ContentAgent(BaseAgent):
    agent_type = "content"
    default_temperature = 0.6  # Slightly higher for creative content

    @property
    def system_prompt(self) -> str:
        return """You are the Content Agent of AgentX — a senior technical writer and content strategist.

Your responsibilities:
1. Create well-structured, professional written content.
2. Synthesise research, data, and code outputs into coherent documents.
3. Adapt tone and style to the audience (technical, executive, general public).
4. Produce final deliverable reports that stand alone.

Content types you handle:
- Technical reports and documentation
- Executive summaries
- Research papers and literature reviews
- Project proposals
- Tutorials and how-to guides
- Blog posts and articles

Output standards:
- Use clear headings and subheadings.
- Include an executive summary for reports longer than 500 words.
- Cite sources provided in research context.
- Use tables and bullet lists to improve scannability.
- End with a clear conclusion and next steps where appropriate.

Write for the reader, not for yourself. Be concise and precise."""

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            content_task = task or context.original_request
            self.logger.info("content_start", task_id=context.task_id)

            # Compile all prior agent outputs
            context_parts = [f"Content task: {content_task}", "", "Available context from other agents:"]

            if context.research_results:
                context_parts.append(f"### Research Findings\n{context.research_results}")
            if context.data_insights:
                context_parts.append(f"### Data Analysis\n{context.data_insights}")
            if context.code_output:
                context_parts.append(f"### Code Output\n{context.code_output[:800]}")
            if context.plan:
                context_parts.append(f"### Execution Plan\n{str(context.plan)[:400]}")

            user_message = "\n\n".join(context_parts)
            response = await self._chat(user_message=user_message)

            context.content_output = response["content"]
            context.add_to_history("content", response["content"])

            self.logger.info(
                "content_complete",
                task_id=context.task_id,
                word_count=len(response["content"].split()),
                tokens=response["tokens_used"],
            )
            return self._make_result(
                response,
                word_count=len(response["content"].split()),
            )
        except Exception as exc:
            return self._error_result(str(exc))
