"""
Manager Agent — entry point of every workflow.
Analyses the user request, decides which agents are needed,
and returns a structured execution plan.
"""
from __future__ import annotations

import json
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)

AGENT_REGISTRY = {
    "research": "Searches and summarises information from the web and documents.",
    "planning": "Breaks complex goals into ordered, executable steps.",
    "coding": "Writes, reviews, debugs, and explains code.",
    "data_analysis": "Analyses datasets and generates statistical insights.",
    "content": "Creates reports, articles, documentation, and professional content.",
    "qa": "Verifies outputs, checks correctness, and validates results.",
}


class ManagerAgent(BaseAgent):
    agent_type = "manager"

    @property
    def system_prompt(self) -> str:
        agents_desc = "\n".join(
            f"- {name}: {desc}" for name, desc in AGENT_REGISTRY.items()
        )
        return f"""You are the Manager Agent of AgentX, an autonomous multi-agent AI platform.

Your responsibilities:
1. Understand what the user wants to accomplish.
2. Decide which specialized agents are needed and in what order.
3. Assign a clear sub-task to each selected agent.
4. Return a structured JSON execution plan.

Available agents:
{agents_desc}

ALWAYS respond with a valid JSON object in this exact format:
{{
  "task_summary": "One-sentence summary of the user's request",
  "complexity": "simple|moderate|complex",
  "requires_approval": false,
  "agents": [
    {{
      "agent": "research|planning|coding|data_analysis|content|qa",
      "task": "Specific instruction for this agent",
      "depends_on": []
    }}
  ],
  "estimated_steps": 3
}}

Rules:
- Always include a "qa" agent at the end for quality verification.
- For coding tasks, include "planning" before "coding".
- For research tasks, always start with "research".
- Keep the agent list minimal — only include agents that are truly needed.
- Set requires_approval=true only for destructive or sensitive actions.
"""

    async def run(self, context: AgentContext, **kwargs) -> AgentResult:
        try:
            self.logger.info("manager_start", task_id=context.task_id)
            response = await self._chat(
                user_message=context.original_request,
                json_mode=True,
            )
            plan = json.loads(response["content"])
            context.plan = plan
            self.logger.info(
                "manager_plan_created",
                task_id=context.task_id,
                agents=[a["agent"] for a in plan.get("agents", [])],
            )
            return self._make_result(response, output=json.dumps(plan, indent=2))
        except Exception as exc:
            return self._error_result(str(exc))
