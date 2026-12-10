"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { clsx } from "clsx";
import { RiFilterLine, RiRefreshLine, RiAlertLine, RiInformationLine, RiCloseCircleLine, RiBugLine } from "react-icons/ri";
import { api } from "@/lib/api";
import { TopBar } from "@/components/layout/TopBar";
import { ExecutionLog } from "@/types";

const LEVEL_CONFIG: Record<string, { icon: React.ElementType; classes: string }> = {
  info:  { icon: RiInformationLine, classes: "text-blue-400"   },
  warn:  { icon: RiAlertLine,       classes: "text-yellow-400" },
  error: { icon: RiCloseCircleLine, classes: "text-red-400"    },
  debug: { icon: RiBugLine,         classes: "text-gray-500"   },
};

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
};

export default function LogsPage() {
  const [levelFilter, setLevelFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks-for-logs"],
    queryFn: () => api.get("/tasks/?limit=5").then((r) => r.data.items),
    refetchInterval: 10_000,
  });

  const { data: logs = [], refetch } = useQuery<ExecutionLog[]>({
    queryKey: ["all-logs", tasks.map((t: any) => t.id)],
    queryFn: async () => {
      if (!tasks.length) return [];
      const all: ExecutionLog[] = [];
      for (const task of tasks.slice(0, 3)) {
        const r = await api.get(`/tasks/${task.id}/logs?limit=50`).then((r) => r.data);
        all.push(...r.map((l: ExecutionLog) => ({ ...l, _task_title: task.title })));
      }
      return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    },
    enabled: tasks.length > 0,
    refetchInterval: 8_000,
  });

  const agents = ["all", ...Array.from(new Set(logs.map((l) => l.agent_type).filter(Boolean)))];

  const filtered = logs.filter((l) => {
    if (levelFilter !== "all" && l.level !== levelFilter) return false;
    if (agentFilter !== "all" && l.agent_type !== agentFilter) return false;
    return true;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <TopBar title="Execution Logs" subtitle="Real-time agent activity and system events" />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap no-scrollbar">
          <RiFilterLine size={14} className="text-gray-500 flex-shrink-0" />
          {["all", "info", "warn", "error", "debug"].map((l) => (
            <button
              key={l}
              onClick={() => setLevelFilter(l)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all capitalize whitespace-nowrap flex-shrink-0 ${
                levelFilter === l ? "bg-brand-600 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-gray-300 outline-none flex-1 sm:flex-none"
          >
            {agents.map((a) => (
              <option key={a ?? "none"} value={a ?? "all"} className="bg-[#1a1a2e]">
                {(a ?? "system").replace("_", " ")}
              </option>
            ))}
          </select>
          <button
            onClick={() => refetch()}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all flex-shrink-0"
          >
            <RiRefreshLine size={14} />
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-3 border-b border-white/5 flex items-center justify-between">
          <span className="text-xs text-gray-500">{filtered.length} events</span>
          <span className="text-xs text-gray-500">Auto-refresh every 8s</span>
        </div>
        <div className="max-h-[60vh] overflow-y-auto font-mono">
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-500 text-sm">No log entries match your filters.</div>
          ) : (
            filtered.map((log) => {
              const cfg = LEVEL_CONFIG[log.level] ?? LEVEL_CONFIG.info;
              const Ic = cfg.icon;
              return (
                <div
                  key={log.id}
                  className="flex items-start gap-2 sm:gap-3 px-3 sm:px-4 py-2 border-b border-white/3 hover:bg-white/3 transition-colors text-xs"
                >
                  <Ic size={12} className={clsx("flex-shrink-0 mt-0.5", cfg.classes)} />
                  <span className="text-gray-600 flex-shrink-0 w-14 sm:w-16">
                    {format(new Date(log.timestamp), "HH:mm:ss")}
                  </span>
                  {log.agent_type && (
                    <span
                      className="flex-shrink-0 w-16 sm:w-20 capitalize font-medium hidden sm:block"
                      style={{ color: AGENT_COLORS[log.agent_type] ?? "#9ca3af" }}
                    >
                      [{log.agent_type.replace("_", " ")}]
                    </span>
                  )}
                  <span className="text-gray-300 flex-1 break-all">{log.message}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
