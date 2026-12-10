"""
Quality Assurance Agent — verifies outputs, scores quality, and flags issues.
Always runs last in the pipeline.
"""
from __future__ import annotations

import json
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


class QAAgent(BaseAgent):
    agent_type = "qa"
    default_temperature = 0.1

    @property
    def system_prompt(self) -> str:
        return """You are the Quality Assurance Agent of AgentX.

You receive the outputs from all other agents and evaluate the final result.

Your responsibilities:
1. Check accuracy and correctness of information.
2. Verify that the original user request was fully addressed.
3. Identify missing information or incomplete steps.
4. Flag any factual errors, logical inconsistencies, or code bugs.
5. Score the output quality and provide actionable feedback.

ALWAYS return a valid JSON assessment:
{
  "verdict": "PASS|PASS_WITH_WARNINGS|FAIL",
  "quality_score": 0.0,
  "completeness_score": 0.0,
  "accuracy_score": 0.0,
  "issues": [
    {
      "severity": "critical|major|minor",
      "category": "accuracy|completeness|code|logic|style",
      "description": "What is wrong",
      "suggestion": "How to fix it"
    }
  ],
  "strengths": ["What was done well"],
  "summary": "2–3 sentence overall assessment",
  "approved": true
}

Scoring (0.0–1.0):
- quality_score: overall output quality
- completeness_score: how completely the request was addressed
- accuracy_score: factual/logical correctness

Set approved=false if verdict is FAIL or any critical issues exist.
"""

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            self.logger.info("qa_start", task_id=context.task_id)

            # Build a comprehensive review prompt
            review_parts = [
                f"Original User Request: {context.original_request}",
                "",
                "Agent Outputs to Review:",
            ]

            if context.research_results:
                review_parts.append(f"### Research Agent Output\n{context.research_results[:600]}")
            if context.plan:
                review_parts.append(f"### Planning Agent Output\n{str(context.plan)[:400]}")
            if context.code_output:
                review_parts.append(f"### Coding Agent Output\n{context.code_output[:600]}")
            if context.data_insights:
                review_parts.append(f"### Data Analysis Output\n{context.data_insights[:500]}")
            if context.content_output:
                review_parts.append(f"### Content Agent Output\n{context.content_output[:800]}")

            if len(review_parts) == 3:
                review_parts.append("No agent outputs found — assess whether the pipeline ran correctly.")

            user_message = "\n\n".join(review_parts)
            response = await self._chat(user_message=user_message, json_mode=True)
            assessment = json.loads(response["content"])

            context.qa_feedback = json.dumps(assessment, indent=2)
            context.add_to_history("qa", context.qa_feedback)

            self.logger.info(
                "qa_complete",
                task_id=context.task_id,
                verdict=assessment.get("verdict"),
                quality_score=assessment.get("quality_score"),
                approved=assessment.get("approved"),
            )
            return self._make_result(
                response,
                output=json.dumps(assessment, indent=2),
                verdict=assessment.get("verdict"),
                quality_score=assessment.get("quality_score"),
                approved=assessment.get("approved", True),
            )
        except Exception as exc:
            return self._error_result(str(exc))
