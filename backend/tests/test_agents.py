"""
Unit tests for all 7 specialized agents.
Tests use mocked LLM responses so no real API calls are made.
"""
import json
import pytest
from unittest.mock import AsyncMock, patch, MagicMock

from app.agents.base import AgentContext
from app.agents.manager_agent import ManagerAgent
from app.agents.research_agent import ResearchAgent
from app.agents.planning_agent import PlanningAgent
from app.agents.coding_agent import CodingAgent
from app.agents.data_analysis_agent import DataAnalysisAgent
from app.agents.content_agent import ContentAgent
from app.agents.qa_agent import QAAgent


def make_context(request: str = "Test request") -> AgentContext:
    return AgentContext(task_id="test-123", user_id="user-456", original_request=request)


MOCK_RESPONSE = {
    "content": "Mock response content",
    "tokens_used": 100,
    "prompt_tokens": 50,
    "completion_tokens": 50,
    "model": "openai/gpt-4o",
    "latency_ms": 500,
    "finish_reason": "stop",
}

MOCK_PLAN = {
    "task_summary": "Test task",
    "complexity": "simple",
    "requires_approval": False,
    "agents": [
        {"agent": "research", "task": "Research the topic", "depends_on": []},
        {"agent": "qa", "task": "Verify results", "depends_on": ["research"]},
    ],
    "estimated_steps": 2,
}

MOCK_QA_RESPONSE = {
    "verdict": "PASS",
    "quality_score": 0.9,
    "completeness_score": 0.85,
    "accuracy_score": 0.92,
    "issues": [],
    "strengths": ["Comprehensive", "Well-structured"],
    "summary": "Output meets quality standards.",
    "approved": True,
}

MOCK_PLAN_RESPONSE = {
    "goal": "Test goal",
    "total_steps": 2,
    "steps": [
        {
            "id": 1, "title": "Step 1", "description": "Do something",
            "agent_hint": "research", "depends_on": [], "estimated_minutes": 2,
            "risk": "low", "requires_human": False,
        }
    ],
    "success_criteria": ["Criterion 1"],
    "risks": [],
    "notes": "",
}


@pytest.mark.asyncio
async def test_manager_agent_creates_plan():
    agent = ManagerAgent()
    ctx = make_context("Research AI agents and write a report")

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = {**MOCK_RESPONSE, "content": json.dumps(MOCK_PLAN)}
        result = await agent.run(ctx)

    assert result.success
    plan = json.loads(result.output)
    assert "agents" in plan
    assert isinstance(plan["agents"], list)
    assert len(plan["agents"]) >= 1
    assert ctx.plan is not None


@pytest.mark.asyncio
async def test_research_agent_runs_without_tavily():
    agent = ResearchAgent()
    ctx = make_context("What is LangGraph?")

    with patch.object(agent, "_web_search", new_callable=AsyncMock) as mock_ws, \
         patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_ws.return_value = []
        mock_chat.return_value = MOCK_RESPONSE
        result = await agent.run(ctx)

    assert result.success
    assert result.output == "Mock response content"
    assert ctx.research_results == "Mock response content"


@pytest.mark.asyncio
async def test_research_agent_uses_web_results():
    agent = ResearchAgent()
    ctx = make_context("Latest AI news")

    mock_results = [
        {"title": "AI Breakthrough", "url": "https://example.com", "content": "OpenAI released..."},
    ]

    with patch.object(agent, "_web_search", new_callable=AsyncMock) as mock_ws, \
         patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_ws.return_value = mock_results
        mock_chat.return_value = MOCK_RESPONSE
        result = await agent.run(ctx)

    assert result.success
    assert result.metadata.get("sources_found") == 1
    assert result.metadata.get("web_search_used") is True


@pytest.mark.asyncio
async def test_planning_agent_creates_structured_plan():
    agent = PlanningAgent()
    ctx = make_context("Build a web application")

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = {**MOCK_RESPONSE, "content": json.dumps(MOCK_PLAN_RESPONSE)}
        result = await agent.run(ctx)

    assert result.success
    plan_data = json.loads(result.output)
    assert "steps" in plan_data
    assert "goal" in plan_data


@pytest.mark.asyncio
async def test_coding_agent_generates_code():
    agent = CodingAgent()
    ctx = make_context("Write a Python function to sort a list")

    mock_code_response = {
        **MOCK_RESPONSE,
        "content": "```python\ndef sort_list(lst):\n    return sorted(lst)\n```\n\n## Explanation\nSorts a list.",
    }

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = mock_code_response
        result = await agent.run(ctx)

    assert result.success
    assert "python" in result.output
    assert result.metadata.get("code_blocks", 0) >= 1


@pytest.mark.asyncio
async def test_data_analysis_agent():
    agent = DataAnalysisAgent()
    ctx = make_context("Analyze sales data")

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = MOCK_RESPONSE
        result = await agent.run(ctx, data="col1,col2\n1,2\n3,4\n5,6")

    assert result.success
    assert ctx.data_insights == "Mock response content"


@pytest.mark.asyncio
async def test_content_agent_synthesises_context():
    agent = ContentAgent()
    ctx = make_context("Write a report on AI")
    ctx.research_results = "AI is advancing rapidly..."
    ctx.data_insights = "75% improvement in accuracy..."

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = {**MOCK_RESPONSE, "content": "# AI Report\n\nAI is advancing..."}
        result = await agent.run(ctx)

    assert result.success
    assert ctx.content_output is not None
    assert result.metadata.get("word_count", 0) > 0


@pytest.mark.asyncio
async def test_qa_agent_produces_verdict():
    agent = QAAgent()
    ctx = make_context("Research and report on AI")
    ctx.research_results = "AI research findings..."
    ctx.content_output = "Final report content..."

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = {**MOCK_RESPONSE, "content": json.dumps(MOCK_QA_RESPONSE)}
        result = await agent.run(ctx)

    assert result.success
    assessment = json.loads(result.output)
    assert "verdict" in assessment
    assert "quality_score" in assessment
    assert assessment["verdict"] in ["PASS", "PASS_WITH_WARNINGS", "FAIL"]
    assert result.metadata.get("approved") is True


@pytest.mark.asyncio
async def test_qa_agent_handles_llm_error():
    agent = QAAgent()
    ctx = make_context("Test task")

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.side_effect = Exception("LLM API error")
        result = await agent.run(ctx)

    assert not result.success
    assert result.error is not None


@pytest.mark.asyncio
async def test_manager_agent_handles_invalid_json():
    agent = ManagerAgent()
    ctx = make_context("Test")

    with patch.object(agent.llm, "chat", new_callable=AsyncMock) as mock_chat:
        mock_chat.return_value = {**MOCK_RESPONSE, "content": "not valid json"}
        result = await agent.run(ctx)

    assert not result.success


@pytest.mark.asyncio
async def test_agent_context_history_tracking():
    ctx = make_context("Test request")
    ctx.add_to_history("research", "Research findings")
    ctx.add_to_history("coding", "Code output")

    assert len(ctx.history) == 2
    assert ctx.history[0]["agent"] == "research"
    assert ctx.history[1]["agent"] == "coding"


def test_agent_context_summary():
    ctx = make_context("Build a web app")
    ctx.research_results = "React is popular for web development."
    ctx.code_output = "```python\nprint('hello')\n```"

    summary = ctx.to_summary()
    assert "Build a web app" in summary
    assert "React is popular" in summary
