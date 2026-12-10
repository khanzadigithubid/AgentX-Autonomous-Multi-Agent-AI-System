"use client";

import { motion } from "framer-motion";
import { Agent, AgentMetrics } from "@/types";
import {
  RiFocus3Line, RiSearchEyeLine, RiClipboardLine, RiCodeSSlashLine,
  RiBarChartLine, RiEditLine, RiShieldCheckLine, RiRobotLine,
} from "react-icons/ri";

const AGENT_META: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  manager:       { icon: RiFocus3Line,      color: "#8b5cf6", bg: "rgba(139,92,246,0.12)"  },
  research:      { icon: RiSearchEyeLine,   color: "#3b82f6", bg: "rgba(59,130,246,0.12)"  },
  planning:      { icon: RiClipboardLine,   color: "#10b981", bg: "rgba(16,185,129,0.12)"  },
  coding:        { icon: RiCodeSSlashLine,  color: "#f59e0b", bg: "rgba(245,158,11,0.12)"  },
  data_analysis: { icon: RiBarChartLine,    color: "#ec4899", bg: "rgba(236,72,153,0.12)"  },
  content:       { icon: RiEditLine,        color: "#06b6d4", bg: "rgba(6,182,212,0.12)"   },
  qa:            { icon: RiShieldCheckLine, color: "#84cc16", bg: "rgba(132,204,22,0.12)"  },
};

export function AgentCard({ agent, metrics }: { agent: Agent; metrics?: AgentMetrics }) {
  const meta  = AGENT_META[agent.agent_type] ?? { icon: RiRobotLine, color: "#6b7280", bg: "rgba(107,114,128,0.12)" };
  const Icon  = meta.icon;

  return (
    <motion.div whileHover={{ y: -3 }} className="agent-card relative overflow-hidden">
      {/* Color glow */}
      <div
        className="absolute -top-6 -right-6 w-32 h-32 rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{ background: meta.color }}
      />

      {/* Header */}
      <div className="flex items-start justify-between mb-4 relative">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
            style={{ background: meta.bg, border: `1px solid ${meta.color}30` }}
          >
            <Icon size={20} style={{ color: meta.color }} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-[700] text-[var(--text-primary)] leading-tight truncate">
              {agent.display_name}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] capitalize mt-0.5 font-[400]">
              {agent.agent_type.replace("_", " ")} agent
            </p>
          </div>
        </div>

        {agent.is_active ? (
          <span className="flex items-center gap-1.5 text-xs font-[600] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/25 px-2 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/30 flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-[500] text-[var(--text-tertiary)] bg-[var(--border-default)] px-2 py-1 rounded-full flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-tertiary)]" />
            Inactive
          </span>
        )}
      </div>

      {/* Description */}
      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mb-4 leading-relaxed font-[400]">
        {agent.description}
      </p>

      {/* Config */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="rounded-lg p-2.5 bg-[var(--surface-base)] border border-[var(--border-default)]">
          <p className="text-[10px] font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-0.5">Model</p>
          <p className="text-xs font-[600] text-[var(--text-primary)] truncate">{agent.model.split("/").pop()}</p>
        </div>
        <div className="rounded-lg p-2.5 bg-[var(--surface-base)] border border-[var(--border-default)]">
          <p className="text-[10px] font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-0.5">Temp</p>
          <p className="text-xs font-[600] text-[var(--text-primary)]">{agent.temperature}</p>
        </div>
      </div>

      {/* Metrics */}
      {metrics && (
        <div className="border-t border-[var(--border-default)] pt-3 grid grid-cols-3 gap-2">
          {[
            { label: "Tasks",   value: metrics.tasks_handled,                       color: "text-[var(--text-primary)]" },
            { label: "Success", value: `${(metrics.success_rate * 100).toFixed(0)}%`, color: "text-emerald-600 dark:text-emerald-400" },
            { label: "Quality", value: metrics.avg_quality_score.toFixed(1),         color: "text-brand-600 dark:text-brand-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="text-center">
              <p className={`text-base font-[800] ${color} leading-tight`}>{value}</p>
              <p className="text-[10px] text-[var(--text-tertiary)] font-[500] mt-0.5 uppercase tracking-wide">{label}</p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
