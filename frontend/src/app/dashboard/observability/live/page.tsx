"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { formatDistanceToNow, format } from "date-fns";
import {
  RiEyeLine, RiTimeLine, RiRobot2Line, RiArrowRightLine,
  RiCheckboxCircleLine, RiCloseCircleLine, RiLoader4Line,
  RiCoinLine, RiArrowLeftLine,
} from "react-icons/ri";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { tasksApi, observabilityApi } from "@/lib/api";
import { Task, AgentExecution, AgentHandoff, WorkflowTrace } from "@/types";
import { clsx } from "clsx";

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
};

const STATUS_STYLES: Record<string, string> = {
  completed: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/25",
  failed:    "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/25",
  running:   "text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/25",
  skipped:   "text-slate-500 bg-slate-100 dark:bg-slate-800/50",
};

function ExecutionTimeline({ executions, handoffs }: {
  executions: AgentExecution[];
  handoffs: AgentHandoff[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const sel = executions.find(e => e.id === selected);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Timeline */}
      <div className="lg:col-span-2 space-y-2">
        {executions.map((exec, i) => {
          const color = AGENT_COLORS[exec.agent_type] ?? "#6b7280";
          const isActive = selected === exec.id;
          return (
            <motion.div
              key={exec.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setSelected(isActive ? null : exec.id)}
              className={clsx(
                "glass-card p-4 cursor-pointer transition-all border-l-[3px]",
                isActive ? "shadow-md border-brand-500" : "hover:shadow-sm"
              )}
              style={{ borderLeftColor: isActive ? undefined : color }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-[700] text-white flex-shrink-0"
                    style={{ background: color }}
                  >
                    {exec.execution_order}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-[600] text-[var(--text-primary)] capitalize">
                      {exec.agent_type.replace("_", " ")} Agent
                    </p>
                    <p className="text-xs text-[var(--text-tertiary)] truncate">
                      {exec.output_summary || exec.input_summary || "No summary"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={clsx("text-[10px] font-[700] px-2 py-1 rounded-full uppercase tracking-wide", STATUS_STYLES[exec.status] ?? STATUS_STYLES.skipped)}>
                    {exec.status}
                  </span>
                  <span className="text-xs text-[var(--text-tertiary)]">{exec.duration_ms}ms</span>
                </div>
              </div>

              {/* Handoff arrow */}
              {i < executions.length - 1 && (
                <div className="flex items-center gap-1 mt-2 ml-11 text-xs text-[var(--text-tertiary)]">
                  <RiArrowRightLine size={12} />
                  <span>Handoff to {executions[i+1]?.agent_type.replace("_"," ")}</span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Detail panel */}
      <div className="glass-card p-4">
        {sel ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 pb-3 border-b border-[var(--border-default)]">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-[700]"
                style={{ background: AGENT_COLORS[sel.agent_type] ?? "#6b7280" }}>
                {sel.execution_order}
              </div>
              <div>
                <p className="text-sm font-[700] text-[var(--text-primary)] capitalize">
                  {sel.agent_type.replace("_", " ")} Agent
                </p>
                <p className="text-xs text-[var(--text-tertiary)]">Execution detail</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: "Status",   value: sel.status },
                { label: "Duration", value: `${sel.duration_ms}ms` },
                { label: "Tokens",   value: sel.tokens_used },
                { label: "Model",    value: sel.model_used?.split("/").pop() ?? "—" },
              ].map(({ label, value }) => (
                <div key={label} className="bg-[var(--surface-base)] rounded-lg p-2 border border-[var(--border-default)]">
                  <p className="text-[var(--text-tertiary)] font-[500]">{label}</p>
                  <p className="font-[700] text-[var(--text-primary)] capitalize">{String(value)}</p>
                </div>
              ))}
            </div>

            {sel.input_summary && (
              <div>
                <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Input</p>
                <p className="text-xs text-[var(--text-secondary)] bg-[var(--surface-base)] p-2 rounded-lg border border-[var(--border-default)]">{sel.input_summary}</p>
              </div>
            )}

            {sel.output_summary && (
              <div>
                <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Output Summary</p>
                <p className="text-xs text-[var(--text-secondary)] bg-[var(--surface-base)] p-2 rounded-lg border border-[var(--border-default)]">{sel.output_summary}</p>
              </div>
            )}

            {sel.error_message && (
              <div className="bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-500/30 rounded-lg p-2">
                <p className="text-xs font-[600] text-red-700 dark:text-red-400 mb-1">Error</p>
                <p className="text-xs text-red-600 dark:text-red-300">{sel.error_message}</p>
              </div>
            )}

            <p className="text-[10px] text-[var(--text-tertiary)]">
              Started: {sel.started_at ? format(new Date(sel.started_at), "HH:mm:ss") : "—"}
              {sel.completed_at && ` · Ended: ${format(new Date(sel.completed_at), "HH:mm:ss")}`}
            </p>
          </div>
        ) : (
          <div className="text-center py-8 text-[var(--text-tertiary)]">
            <RiRobot2Line size={28} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Click an agent to inspect its execution</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LiveExecutionPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const { data: tasksData } = useQuery({
    queryKey: ["tasks-obs"],
    queryFn: () => tasksApi.list({ limit: 20 }),
    refetchInterval: 8_000,
  });
  const tasks: Task[] = tasksData?.items ?? [];

  const { data: executions = [], isLoading: loadingExec } = useQuery<AgentExecution[]>({
    queryKey: ["obs-executions", selectedTaskId],
    queryFn: () => observabilityApi.executions(selectedTaskId!),
    enabled: !!selectedTaskId,
    refetchInterval: 5_000,
  });

  const { data: handoffs = [] } = useQuery<AgentHandoff[]>({
    queryKey: ["obs-handoffs", selectedTaskId],
    queryFn: () => observabilityApi.handoffs(selectedTaskId!),
    enabled: !!selectedTaskId,
  });

  const { data: trace } = useQuery<WorkflowTrace>({
    queryKey: ["obs-trace", selectedTaskId],
    queryFn: () => observabilityApi.trace(selectedTaskId!),
    enabled: !!selectedTaskId,
    refetchInterval: 5_000,
  });

  const selectedTask = tasks.find(t => t.id === selectedTaskId);

  return (
    <div className="p-4 sm:p-6 space-y-5 page-enter">
      <TopBar title="Live Execution" subtitle="Real-time agent activity and task progress" />

      <div className="flex items-center gap-3">
        <Link href="/dashboard/observability">
          <button className="btn-secondary text-xs px-3 py-2">
            <RiArrowLeftLine size={14} /> Back
          </button>
        </Link>
        <div>
          <h2 className="text-xl font-[800] text-[var(--text-primary)] tracking-tight">Live Execution</h2>
          <p className="text-sm text-[var(--text-secondary)]">Select a task to inspect its agent execution timeline</p>
        </div>
      </div>

      {/* Task selector */}
      <div className="glass-card p-4">
        <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-3">Select Task</p>
        <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
          {tasks.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] text-center py-4">No tasks yet.</p>
          ) : tasks.map(task => (
            <button
              key={task.id}
              onClick={() => setSelectedTaskId(task.id)}
              className={clsx(
                "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-all",
                selectedTaskId === task.id
                  ? "bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-500/30"
                  : "hover:bg-[var(--border-default)]"
              )}
            >
              <span className="text-sm font-[500] text-[var(--text-primary)] truncate">{task.title}</span>
              <span className={clsx(
                "text-[10px] font-[700] px-2 py-0.5 rounded-full uppercase flex-shrink-0",
                task.status === "completed" ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30" :
                task.status === "failed" ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30" :
                "text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30"
              )}>{task.status}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Workflow trace summary */}
      {trace && selectedTask && (
        <div className="glass-card p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">Status</p>
              <p className="text-sm font-[700] text-[var(--text-primary)] capitalize">{trace.workflow_status}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">Agents</p>
              <p className="text-sm font-[700] text-[var(--text-primary)]">{trace.successful_agents}/{trace.total_agents} OK</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">Duration</p>
              <p className="text-sm font-[700] text-[var(--text-primary)]">{(trace.total_duration_ms/1000).toFixed(1)}s</p>
            </div>
            {trace.qa_verdict && (
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">QA Verdict</p>
                <p className={clsx(
                  "text-sm font-[700]",
                  trace.qa_verdict === "PASS" ? "text-emerald-600 dark:text-emerald-400" :
                  trace.qa_verdict === "FAIL" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"
                )}>{trace.qa_verdict}</p>
              </div>
            )}
            {trace.qa_issues_count > 0 && (
              <div>
                <p className="text-xs text-[var(--text-tertiary)]">QA Issues</p>
                <p className="text-sm font-[700] text-amber-600 dark:text-amber-400">{trace.qa_issues_count}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Execution timeline */}
      {selectedTaskId ? (
        loadingExec ? (
          <div className="flex items-center justify-center py-16">
            <RiLoader4Line size={28} className="animate-spin text-brand-500" />
          </div>
        ) : executions.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <RiRobot2Line size={28} className="text-[var(--text-tertiary)] mx-auto mb-2 opacity-40" />
            <p className="text-sm text-[var(--text-secondary)]">No execution data recorded for this task.</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">Observability records are created when tasks run after this feature was enabled.</p>
          </div>
        ) : (
          <ExecutionTimeline executions={executions} handoffs={handoffs} />
        )
      ) : (
        <div className="glass-card p-10 text-center">
          <RiEyeLine size={28} className="text-[var(--text-tertiary)] mx-auto mb-2 opacity-40" />
          <p className="text-sm text-[var(--text-secondary)]">Select a task above to view its execution timeline</p>
        </div>
      )}
    </div>
  );
}
