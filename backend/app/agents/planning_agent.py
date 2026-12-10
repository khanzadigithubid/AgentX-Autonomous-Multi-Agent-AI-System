"""
Planning Agent — decomposes complex goals into ordered, executable step plans.
"""
from __future__ import annotations

import json
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


class PlanningAgent(BaseAgent):
    agent_type = "planning"
    default_temperature = 0.2

    @property
    def system_prompt(self) -> str:
        return """You are the Planning Agent of AgentX.

Your responsibilities:
1. Break down complex goals into clear, ordered, executable steps.
2. Identify dependencies between steps.
3. Estimate effort and risk for each step.
4. Flag any steps that require human input or approval.

ALWAYS return a valid JSON plan in this format:
{
  "goal": "High-level goal statement",
  "total_steps": 5,
  "steps": [
    {
      "id": 1,
      "title": "Step title",
      "description": "What to do in this step",
      "agent_hint": "research|coding|data_analysis|content|qa",
      "depends_on": [],
      "estimated_minutes": 2,
      "risk": "low|medium|high",
      "requires_human": false
    }
  ],
  "success_criteria": ["Criterion 1", "Criterion 2"],
  "risks": ["Risk 1"],
  "notes": "Optional planning notes"
}

Rules:
- Keep steps atomic — each step should be completable independently.
- Never include more than 10 steps. Merge related work.
- Identify the minimum viable plan first, then add optimisation steps.
"""

    async def run(self, context: AgentContext, task: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            goal = task or context.original_request
            self.logger.info("planning_start", task_id=context.task_id)

            # Include research context if available
            extra_context = ""
            if context.research_results:
                extra_context = f"\n\nResearch context available:\n{context.research_results[:1000]}"

            user_message = f"""Create a detailed execution plan for:

Goal: {goal}
{extra_context}

Return a valid JSON plan."""

            response = await self._chat(user_message=user_message, json_mode=True)
            plan_data = json.loads(response["content"])
            context.plan = {**context.plan, "execution_plan": plan_data} if context.plan else {"execution_plan": plan_data}
            context.add_to_history("planning", json.dumps(plan_data, indent=2))

            self.logger.info(
                "planning_complete",
                task_id=context.task_id,
                steps=plan_data.get("total_steps", 0),
            )
            return self._make_result(response, output=json.dumps(plan_data, indent=2))
        except Exception as exc:
            return self._error_result(str(exc))
