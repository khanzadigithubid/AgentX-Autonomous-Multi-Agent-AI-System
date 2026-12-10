"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  RiArrowLeftLine, RiCheckboxCircleLine, RiCloseCircleLine,
  RiLoader4Line, RiTimeLine, RiCoinLine, RiRobot2Line,
  RiThumbUpLine, RiFileCopyLine,
} from "react-icons/ri";
import { tasksApi } from "@/lib/api";
import { Task, TaskStep, ExecutionLog } from "@/types";
import { formatDistanceToNow, format } from "date-fns";
import { clsx } from "clsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { useState } from "react";

const STEP_STATUS_COLORS: Record<string, string> = {
  pending:   "bg-gray-700 text-gray-300",
  running:   "bg-brand-900/40 text-brand-400",
  completed: "bg-emerald-900/40 text-emerald-400",
  failed:    "bg-red-900/40 text-red-400",
  skipped:   "bg-gray-800 text-gray-500",
};

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
};

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();
  const qc      = useQueryClient();
  const [activeTab, setActiveTab] = useState<"result" | "steps" | "logs">("result");

  const { data: task, isLoading } = useQuery<Task>({
    queryKey: ["task", id],
    queryFn: () => tasksApi.get(id),
    refetchInterval: (query) => {
      const t = query.state.data as Task | undefined;
      return t && ["running", "planning", "pending"].includes(t.status) ? 3000 : false;
    },
  });

  const { data: logs = [] } = useQuery<ExecutionLog[]>({
    queryKey: ["task-logs", id],
    queryFn: () => tasksApi.logs(id),
    enabled: activeTab === "logs",
    refetchInterval: 5000,
  });

  const approveMutation = useMutation({
    mutationFn: () => tasksApi.approve(id),
    onSuccess: () => {
      toast.success("Task approved and running.");
      qc.invalidateQueries({ queryKey: ["task", id] });
    },
  });

  const copyResult = () => {
    if (task?.final_result) {
      navigator.clipboard.writeText(task.final_result);
      toast.success("Copied to clipboard.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RiLoader4Line size={32} className="animate-spin text-brand-400" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-6 text-center text-gray-400">
        <p>Task not found.</p>
        <button onClick={() => router.back()} className="btn-secondary mt-4 mx-auto text-xs">Go back</button>
      </div>
    );
  }

  const isRunning = ["running", "planning", "pending"].includes(task.status);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all flex-shrink-0 mt-0.5"
        >
          <RiArrowLeftLine size={16} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-white leading-tight">{task.title}</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Created {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
          </p>
        </div>
        {task.status === "awaiting_approval" && (
          <button
            onClick={() => approveMutation.mutate()}
            disabled={approveMutation.isPending}
            className="btn-primary text-xs flex-shrink-0"
          >
            <RiThumbUpLine size={14} />
            Approve
          </button>
        )}
      </div>

      {/* Meta cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Status",   value: task.status.replace("_", " "),                                       icon: isRunning ? RiLoader4Line : task.status === "completed" ? RiCheckboxCircleLine : RiCloseCircleLine },
          { label: "Tokens",   value: task.tokens_used.toLocaleString(),                                   icon: RiCoinLine  },
          { label: "Duration", value: task.execution_time_ms ? `${(task.execution_time_ms/1000).toFixed(1)}s` : "—", icon: RiTimeLine },
          { label: "Agents",   value: task.assigned_agents?.length ?? 0,                                   icon: RiRobot2Line },
        ].map(({ label, value, icon: Ic }) => (
          <div key={label} className="glass-card p-3 flex items-center gap-2 sm:gap-3">
            <Ic size={16} className="text-brand-400 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-sm font-semibold text-white capitalize truncate">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Running indicator */}
      {isRunning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border-brand-500/30 flex items-center gap-3"
        >
          <RiLoader4Line size={18} className="animate-spin text-brand-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-white">Agents are working…</p>
            <p className="text-xs text-gray-400">The workflow is executing. This page auto-refreshes.</p>
          </div>
        </motion.div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-white/5 rounded-lg w-fit">
        {(["result", "steps", "logs"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              "px-3 sm:px-4 py-1.5 rounded-md text-xs font-medium transition-all capitalize",
              activeTab === tab ? "bg-brand-600 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <motion.div key={activeTab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
        {activeTab === "result" && (
          <div className="glass-card p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Final Result</h3>
              {task.final_result && (
                <button onClick={copyResult} className="btn-secondary text-xs">
                  <RiFileCopyLine size={12} /> Copy
                </button>
              )}
            </div>
            {task.final_result ? (
              <div className="prose-agentx">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.final_result}</ReactMarkdown>
              </div>
            ) : task.error_message ? (
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4 text-sm text-red-300">
                <strong>Error:</strong> {task.error_message}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Result will appear here once the task completes.</p>
            )}
          </div>
        )}

        {activeTab === "steps" && (
          <div className="space-y-3">
            {task.steps?.length ? task.steps.map((step: TaskStep) => (
              <div key={step.id} className="glass-card p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                      style={{ background: AGENT_COLORS[step.agent_type] ?? "#6b7280" }}
                    >
                      {step.order}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{step.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{step.agent_type.replace("_", " ")} Agent</p>
                    </div>
                  </div>
                  <span className={clsx("status-badge text-xs", STEP_STATUS_COLORS[step.status])}>
                    {step.status}
                  </span>
                </div>
                {step.output_data?.output && (
                  <div className="mt-3 pl-10 text-xs text-gray-400 line-clamp-3">
                    {step.output_data.output.slice(0, 300)}…
                  </div>
                )}
              </div>
            )) : (
              <p className="text-gray-500 text-sm text-center py-8">No steps recorded yet.</p>
            )}
          </div>
        )}

        {activeTab === "logs" && (
          <div className="glass-card p-3 sm:p-4 font-mono text-xs space-y-1 max-h-96 overflow-y-auto">
            {logs.length ? logs.map((log) => (
              <div key={log.id} className="flex gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
                <span className="text-gray-600 flex-shrink-0 w-14 sm:w-16">
                  {format(new Date(log.timestamp), "HH:mm:ss")}
                </span>
                {log.agent_type && (
                  <span
                    className="flex-shrink-0 capitalize font-medium hidden sm:block"
                    style={{ color: AGENT_COLORS[log.agent_type] ?? "#9ca3af" }}
                  >
                    [{log.agent_type}]
                  </span>
                )}
                <span className="text-gray-300 flex-1 break-all">{log.message}</span>
              </div>
            )) : (
              <p className="text-gray-500 text-center py-6">No logs available.</p>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
