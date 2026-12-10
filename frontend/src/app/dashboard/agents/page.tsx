"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { RiRobot2Line, RiCheckboxCircleLine, RiCloseCircleLine, RiPulseLine } from "react-icons/ri";
import { agentsApi } from "@/lib/api";
import { Agent } from "@/types";
import { TopBar } from "@/components/layout/TopBar";
import { AgentCard } from "@/components/agents/AgentCard";

export default function AgentsPage() {
  const { data: agents = [], isLoading } = useQuery<Agent[]>({
    queryKey: ["agents"],
    queryFn: agentsApi.list,
  });

  const { data: metrics = [] } = useQuery({
    queryKey: ["agent-metrics"],
    queryFn: agentsApi.metrics,
  });

  const metricsMap = Object.fromEntries(metrics.map((m: any) => [m.agent_type, m]));
  const activeCount = agents.filter((a) => a.is_active).length;

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter">
      <TopBar title="AI Agents" subtitle="Configure and monitor your specialized agent fleet" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">Agent Fleet</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {activeCount} active of {agents.length} agents deployed
          </p>
        </div>

        {/* Status summary */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-500/30">
            <RiCheckboxCircleLine size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-[600] text-emerald-700 dark:text-emerald-400">{activeCount} Active</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--border-default)] border border-[var(--border-default)]">
            <RiCloseCircleLine size={14} className="text-[var(--text-tertiary)]" />
            <span className="text-xs font-[600] text-[var(--text-secondary)]">{agents.length - activeCount} Inactive</span>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {!isLoading && agents.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Agents",  value: agents.length,  icon: RiRobot2Line,          color: "text-brand-600 dark:text-brand-400" },
            { label: "Active",        value: activeCount,    icon: RiCheckboxCircleLine,  color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Tasks Handled", value: metrics.reduce((a: number, m: any) => a + (m.tasks_handled ?? 0), 0), icon: RiPulseLine, color: "text-amber-600 dark:text-amber-400" },
          ].map(({ label, value, icon: Ic, color }) => (
            <div key={label} className="glass-card p-3 sm:p-4 flex items-center gap-3">
              <Ic size={18} className={`${color} flex-shrink-0`} />
              <div>
                <p className="text-xs text-[var(--text-tertiary)] font-[500]">{label}</p>
                <p className="text-lg font-[800] text-[var(--text-primary)] leading-tight">{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Agent grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-48 animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-[var(--border-default)]" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 bg-[var(--border-default)] rounded w-3/4" />
                  <div className="h-2.5 bg-[var(--border-default)] rounded w-1/2" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-2.5 bg-[var(--border-default)] rounded" />
                <div className="h-2.5 bg-[var(--border-default)] rounded w-5/6" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {agents.map((agent, i) => (
            <motion.div
              key={agent.agent_type}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.4, ease: [0.4,0,0.2,1] }}
            >
              <AgentCard agent={agent} metrics={metricsMap[agent.agent_type]} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
