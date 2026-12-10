"""
LangGraph workflow orchestrator.
Builds a stateful directed graph that routes tasks between agents dynamically.
"""
from __future__ import annotations

import json
from typing import Annotated, Any, TypedDict

from langgraph.graph import END, StateGraph
from langgraph.graph.message import add_messages

from app.agents.base import AgentContext
from app.agents.manager_agent import ManagerAgent
from app.agents.research_agent import ResearchAgent
from app.agents.planning_agent import PlanningAgent
from app.agents.coding_agent import CodingAgent
from app.agents.data_analysis_agent import DataAnalysisAgent
from app.agents.content_agent import ContentAgent
from app.agents.qa_agent import QAAgent
from app.core.logging import get_logger

logger = get_logger(__name__)


# ── Graph State ────────────────────────────────────────────────────────────────

class WorkflowState(TypedDict):
    task_id: str
    user_id: str
    request: str
    context: dict          # Serialised AgentContext
    pending_agents: list   # Agents still to run
    completed_agents: list
    results: dict          # agent_type -> output string
    total_tokens: int
    total_latency_ms: int
    status: str            # running | awaiting_approval | completed | failed
    error: str | None
    final_output: str | None
    qa_approved: bool


# ── Agent node factory ─────────────────────────────────────────────────────────

AGENT_MAP = {
    "research": ResearchAgent,
    "planning": PlanningAgent,
    "coding": CodingAgent,
    "data_analysis": DataAnalysisAgent,
    "content": ContentAgent,
    "qa": QAAgent,
}


def _restore_context(state: WorkflowState) -> AgentContext:
    ctx_data = state["context"]
    ctx = AgentContext(
        task_id=state["task_id"],
        user_id=state["user_id"],
        original_request=state["request"],
    )
    ctx.plan = ctx_data.get("plan")
    ctx.research_results = ctx_data.get("research_results")
    ctx.code_output = ctx_data.get("code_output")
    ctx.data_insights = ctx_data.get("data_insights")
    ctx.content_output = ctx_data.get("content_output")
    ctx.qa_feedback = ctx_data.get("qa_feedback")
    ctx.history = ctx_data.get("history", [])
    return ctx


def _serialise_context(ctx: AgentContext) -> dict:
    return {
        "plan": ctx.plan,
        "research_results": ctx.research_results,
        "code_output": ctx.code_output,
        "data_insights": ctx.data_insights,
        "content_output": ctx.content_output,
        "qa_feedback": ctx.qa_feedback,
        "history": ctx.history,
    }


# ── Node: Manager ──────────────────────────────────────────────────────────────

async def manager_node(state: WorkflowState) -> WorkflowState:
    logger.info("workflow_manager_node", task_id=state["task_id"])
    agent = ManagerAgent()
    ctx = AgentContext(
        task_id=state["task_id"],
        user_id=state["user_id"],
        original_request=state["request"],
    )
    result = await agent.run(ctx)

    if not result.success:
        return {**state, "status": "failed", "error": result.error}

    plan = json.loads(result.output)
    agent_sequence = [a["agent"] for a in plan.get("agents", [])]

    # Inject task hints per agent from the plan
    agent_tasks = {a["agent"]: a["task"] for a in plan.get("agents", [])}
    ctx.metadata["agent_tasks"] = agent_tasks

    requires_approval = plan.get("requires_approval", False)
    new_status = "awaiting_approval" if requires_approval else "running"

    return {
        **state,
        "pending_agents": agent_sequence,
        "completed_agents": [],
        "results": {"manager": result.output},
        "context": _serialise_context(ctx),
        "total_tokens": state["total_tokens"] + result.tokens_used,
        "total_latency_ms": state["total_latency_ms"] + result.latency_ms,
        "status": new_status,
        "qa_approved": False,
    }


# ── Node: Generic agent executor ───────────────────────────────────────────────

async def execute_next_agent(state: WorkflowState) -> WorkflowState:
    pending = state["pending_agents"]
    if not pending:
        return {**state, "status": "completed"}

    agent_type = pending[0]
    logger.info("workflow_agent_node", agent=agent_type, task_id=state["task_id"])

    AgentClass = AGENT_MAP.get(agent_type)
    if not AgentClass:
        logger.warning("unknown_agent", agent_type=agent_type)
        return {
            **state,
            "pending_agents": pending[1:],
            "completed_agents": state["completed_agents"] + [agent_type],
        }

    agent = AgentClass()
    ctx = _restore_context(state)

    # Pass the specific task assigned by the manager
    agent_tasks = ctx.metadata.get("agent_tasks", {}) if ctx.metadata else {}
    task_hint = agent_tasks.get(agent_type)

    result = await agent.run(ctx, task=task_hint)

    new_results = {**state["results"], agent_type: result.output}
    new_ctx = _serialise_context(ctx)

    # Check QA verdict
    qa_approved = state.get("qa_approved", False)
    if agent_type == "qa" and result.success:
        try:
            qa_data = json.loads(result.output)
            qa_approved = qa_data.get("approved", True)
        except Exception:
            qa_approved = True

    new_pending = pending[1:]
    new_status = "running" if new_pending else "completed"

    if not result.success:
        new_status = "failed"

    return {
        **state,
        "pending_agents": new_pending,
        "completed_agents": state["completed_agents"] + [agent_type],
        "results": new_results,
        "context": new_ctx,
        "total_tokens": state["total_tokens"] + result.tokens_used,
        "total_latency_ms": state["total_latency_ms"] + result.latency_ms,
        "status": new_status,
        "qa_approved": qa_approved,
        "error": result.error if not result.success else state.get("error"),
    }


# ── Node: Compile final output ─────────────────────────────────────────────────

async def compile_output_node(state: WorkflowState) -> WorkflowState:
    ctx = _restore_context(state)
    parts = []

    if ctx.content_output:
        parts.append(ctx.content_output)
    if ctx.code_output and not ctx.content_output:
        parts.append(ctx.code_output)
    if ctx.data_insights and not ctx.content_output:
        parts.append(ctx.data_insights)
    if ctx.research_results and not parts:
        parts.append(ctx.research_results)

    if not parts:
        # Fallback: concatenate all results
        for agent_type, output in state["results"].items():
            if agent_type not in ("manager", "qa") and output:
                parts.append(f"## {agent_type.replace('_', ' ').title()}\n\n{output}")

    final_output = "\n\n---\n\n".join(parts)

    # Append QA summary
    if ctx.qa_feedback:
        try:
            qa = json.loads(ctx.qa_feedback)
            verdict = qa.get("verdict", "")
            score = qa.get("quality_score", 0)
            summary = qa.get("summary", "")
            final_output += f"\n\n---\n\n*Quality Assessment: **{verdict}** (score: {score:.1%}) — {summary}*"
        except Exception:
            pass

    return {**state, "final_output": final_output, "status": "completed"}


# ── Routing ────────────────────────────────────────────────────────────────────

def route_after_manager(state: WorkflowState) -> str:
    if state["status"] == "failed":
        return "end"
    if state["status"] == "awaiting_approval":
        return "end"  # Pause; resume externally after approval
    return "execute_agent"


def route_after_agent(state: WorkflowState) -> str:
    if state["status"] == "failed":
        return "end"
    if state["pending_agents"]:
        return "execute_agent"
    return "compile_output"


# ── Build graph ────────────────────────────────────────────────────────────────

def build_workflow() -> StateGraph:
    workflow = StateGraph(WorkflowState)

    workflow.add_node("manager", manager_node)
    workflow.add_node("execute_agent", execute_next_agent)
    workflow.add_node("compile_output", compile_output_node)

    workflow.set_entry_point("manager")

    workflow.add_conditional_edges(
        "manager",
        route_after_manager,
        {"execute_agent": "execute_agent", "end": END},
    )
    workflow.add_conditional_edges(
        "execute_agent",
        route_after_agent,
        {"execute_agent": "execute_agent", "compile_output": "compile_output", "end": END},
    )
    workflow.add_edge("compile_output", END)

    return workflow.compile()


# Singleton compiled graph
workflow_app = build_workflow()


async def run_workflow(
    task_id: str,
    user_id: str,
    request: str,
) -> WorkflowState:
    """Entry point: run the full multi-agent workflow for a task."""
    initial_state: WorkflowState = {
        "task_id": task_id,
        "user_id": user_id,
        "request": request,
        "context": {},
        "pending_agents": [],
        "completed_agents": [],
        "results": {},
        "total_tokens": 0,
        "total_latency_ms": 0,
        "status": "running",
        "error": None,
        "final_output": None,
        "qa_approved": False,
    }
    final_state = await workflow_app.ainvoke(initial_state)
    return final_state
