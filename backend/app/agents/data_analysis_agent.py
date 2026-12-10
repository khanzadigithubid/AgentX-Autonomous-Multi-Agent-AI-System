"""
Data Analysis Agent — analyses datasets, computes statistics, generates insights.
"""
from __future__ import annotations

import json
from typing import Optional

from app.agents.base import AgentContext, AgentResult, BaseAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


class DataAnalysisAgent(BaseAgent):
    agent_type = "data_analysis"
    default_temperature = 0.1

    @property
    def system_prompt(self) -> str:
        return """You are the Data Analysis Agent of AgentX.

Your responsibilities:
1. Analyse structured or unstructured data provided in the task.
2. Compute descriptive statistics (mean, median, std, distribution).
3. Identify trends, patterns, outliers, and correlations.
4. Generate actionable business insights.
5. Suggest visualisations appropriate for the findings.
6. Produce Python analysis code using pandas/matplotlib when useful.

Output format:
## Dataset Overview
[Describe the data: rows, columns, types, missing values]

## Statistical Summary
[Key statistics]

## Key Insights
1. Insight 1 (backed by numbers)
2. Insight 2

## Trends & Patterns
[Describe notable patterns]

## Anomalies / Outliers
[Describe any unusual observations]

## Recommended Visualisations
- Chart type → what it shows

## Python Analysis Code
```python
# Replicable analysis code
```

## Conclusions
[2–3 sentence business-level conclusion]

Always support claims with specific numbers. Never speculate beyond the data."""

    async def run(self, context: AgentContext, task: Optional[str] = None, data: Optional[str] = None, **kwargs) -> AgentResult:
        try:
            analysis_task = task or context.original_request
            self.logger.info("data_analysis_start", task_id=context.task_id)

            context_parts = [f"Analysis task: {analysis_task}"]
            if data:
                context_parts.append(f"Dataset:\n{data[:3000]}")
            if context.research_results:
                context_parts.append(f"Background research:\n{context.research_results[:500]}")

            user_message = "\n\n".join(context_parts)
            response = await self._chat(user_message=user_message)

            context.data_insights = response["content"]
            context.add_to_history("data_analysis", response["content"])

            self.logger.info(
                "data_analysis_complete",
                task_id=context.task_id,
                tokens=response["tokens_used"],
            )
            return self._make_result(response)
        except Exception as exc:
            return self._error_result(str(exc))
