"""
Coding Agent — generates, reviews, debugs, and explains code.
"""
from __future__ import annotations

import re
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


class CodingAgent(BaseAgent):
    agent_type = "coding"
    default_temperature = 0.15  # Low temperature for code correctness

    @property
    def system_prompt(self) -> str:
        return """You are the Coding Agent of AgentX — an expert software engineer.

Your responsibilities:
1. Generate clean, well-commented, production-quality code.
2. Review existing code for bugs, security vulnerabilities, and style issues.
3. Debug errors with clear explanations.
4. Explain code in plain language for non-technical stakeholders.

Output format for code generation:
```language
# [Brief description]
[code here]
```

## Explanation
[What this code does and how to use it]

## Notes
- Dependencies required: ...
- Edge cases handled: ...
- Known limitations: ...

Standards:
- Always include type hints (Python), or TypeScript types (JS/TS).
- Handle exceptions gracefully.
- Never include hardcoded secrets or passwords.
- Follow language-specific style guides (PEP 8, ESLint Airbnb, etc.).
- Comment non-obvious logic.
"""

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            coding_task = task or context.original_request
            self.logger.info("coding_start", task_id=context.task_id)

            # Gather all context
            context_parts = [f"Task: {coding_task}"]
            if context.plan:
                plan_str = str(context.plan)[:800]
                context_parts.append(f"Plan context:\n{plan_str}")
            if context.research_results:
                context_parts.append(f"Research context:\n{context.research_results[:600]}")

            user_message = "\n\n".join(context_parts)
            response = await self._chat(user_message=user_message)

            context.code_output = response["content"]
            context.add_to_history("coding", response["content"])

            # Extract code blocks for metadata
            code_blocks = re.findall(r"```(\w+)?\n(.*?)```", response["content"], re.DOTALL)
            languages = list({lang for lang, _ in code_blocks if lang})

            self.logger.info(
                "coding_complete",
                task_id=context.task_id,
                languages=languages,
                tokens=response["tokens_used"],
            )
            return self._make_result(response, languages=languages, code_blocks=len(code_blocks))
        except Exception as exc:
            return self._error_result(str(exc))


class CodeReviewAgent(CodingAgent):
    """Specialised variant for code review tasks."""

    @property
    def system_prompt(self) -> str:
        return """You are a senior code reviewer in the AgentX system.

Review the provided code and report:

## Security Issues
- List any vulnerabilities (injections, hardcoded secrets, missing auth, etc.)

## Bugs
- Logic errors, edge cases not handled, incorrect assumptions

## Code Quality
- Style violations, naming issues, complexity concerns

## Performance
- Inefficiencies, missing indexes, N+1 queries, etc.

## Suggestions
- Specific refactoring recommendations with example code

## Verdict
PASS | MINOR_ISSUES | MAJOR_ISSUES | FAIL

Be specific and reference line numbers where possible."""

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        code_to_review = kwargs.get("code") or context.code_output or task or ""
        user_message = f"Review this code:\n\n{code_to_review}"
        try:
            response = await self._chat(user_message=user_message)
            context.add_to_history("code_review", response["content"])
            return self._make_result(response)
        except Exception as exc:
            return self._error_result(str(exc))
