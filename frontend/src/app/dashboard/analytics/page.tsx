"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { analyticsApi, agentsApi } from "@/lib/api";
import { TopBar } from "@/components/layout/TopBar";
import { TaskTrendChart } from "@/components/charts/TaskTrendChart";
import { AgentUsageChart } from "@/components/charts/AgentUsageChart";
import { AgentMetrics } from "@/types";
import {
  RiLineChartLine, RiCheckboxCircleLine, RiCoinLine,
  RiTimeLine, RiRobot2Line, RiFlashlightLine,
} from "react-icons/ri";

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
};

const KPI_CONFIG = (stats: any) => [
  { label: "Total Tasks",   value: stats?.total_tasks ?? "—",                               icon: RiFlashlightLine,     iconBg: "bg-brand-500"   },
  { label: "Success Rate",  value: `${((stats?.success_rate ?? 0) * 100).toFixed(1)}%`,     icon: RiCheckboxCircleLine, iconBg: "bg-emerald-500" },
  { label: "Total Tokens",  value: (stats?.total_tokens_used ?? 0).toLocaleString(),         icon: RiCoinLine,           iconBg: "bg-amber-500"   },
  { label: "Total Cost",    value: `$${(stats?.total_cost_usd ?? 0).toFixed(4)}`,            icon: RiLineChartLine,      iconBg: "bg-blue-500"    },
  { label: "Avg Duration",  value: `${((stats?.avg_execution_time_ms ?? 0) / 1000).toFixed(1)}s`, icon: RiTimeLine,    iconBg: "bg-pink-500"    },
  { label: "Active Agents", value: "7",                                                      icon: RiRobot2Line,         iconBg: "bg-cyan-500"    },
];

export default function AnalyticsPage() {
  const { data: stats } = useQuery({ queryKey: ["dashboard-stats"], queryFn: analyticsApi.dashboard });
  const { data: metrics = [] } = useQuery<AgentMetrics[]>({ queryKey: ["agent-metrics"], queryFn: agentsApi.metrics });

  const agentPerfData = metrics.map(m => ({
    name: m.agent_type.replace("_", " "),
    agent_type: m.agent_type,
    tasks: m.tasks_handled,
    success: Math.round(m.success_rate * 100),
  }));

  const ChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-[var(--surface-raised)] border border-[var(--border-default)] rounded-xl p-3 shadow-lg text-xs">
        <p className="font-[700] text-[var(--text-primary)] mb-1.5 capitalize">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }} className="font-[500]">
            {p.name}: <span className="font-[700]">{p.value}</span>
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter">
      <TopBar title="Analytics" subtitle="Performance metrics and system insights" />

      {/* Page header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">Analytics</h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">System-wide performance overview</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {KPI_CONFIG(stats).map(({ label, value, icon: Ic, iconBg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-4 flex flex-col items-center text-center group hover:shadow-md transition-all"
          >
            <div className={`${iconBg} w-10 h-10 rounded-xl flex items-center justify-center mb-3 shadow-sm`}>
              <Ic size={18} className="text-white" />
            </div>
            <p className="text-xl font-[800] text-[var(--text-primary)] tracking-tight leading-none">{value}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1.5 font-[500]">{label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass-card p-5">
          <div className="mb-5">
            <h3 className="text-sm font-[700] text-[var(--text-primary)]">Task Completion Trends</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Last 14 days performance</p>
          </div>
          <TaskTrendChart />
        </div>
        <div className="glass-card p-5">
          <div className="mb-5">
            <h3 className="text-sm font-[700] text-[var(--text-primary)]">Agent Usage</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Distribution by type</p>
          </div>
          <AgentUsageChart />
        </div>
      </div>

      {/* Agent performance breakdown */}
      {agentPerfData.length > 0 ? (
        <div className="glass-card p-5">
          <div className="mb-6">
            <h3 className="text-sm font-[700] text-[var(--text-primary)]">Agent Performance</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Tasks handled and success rate per agent</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-4">Tasks Handled</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={agentPerfData} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="tasks" radius={[6,6,0,0]} name="Tasks">
                    {agentPerfData.map(e => <Cell key={e.agent_type} fill={AGENT_COLORS[e.agent_type] ?? "#6b7280"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-4">Success Rate (%)</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={agentPerfData} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 10 }} tickLine={false} axisLine={false} domain={[0,100]} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="success" radius={[6,6,0,0]} name="Success %" >
                    {agentPerfData.map(e => <Cell key={e.agent_type} fill={AGENT_COLORS[e.agent_type] ?? "#6b7280"} fillOpacity={0.8} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Metrics table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-xs min-w-[520px]">
              <thead>
                <tr className="border-b border-[var(--border-default)]">
                  {["Agent","Tasks","Success","Failed","Tokens (K)","Cost $","Avg ms"].map(h => (
                    <th key={h} className={`py-2.5 px-3 text-[10px] font-[700] text-[var(--text-tertiary)] uppercase tracking-wide ${h === "Agent" ? "text-left" : "text-right"}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {metrics.map((m: AgentMetrics) => (
                  <tr key={m.agent_type} className="border-b border-[var(--border-default)] hover:bg-[var(--border-default)] transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm" style={{ background: AGENT_COLORS[m.agent_type] ?? "#6b7280" }} />
                        <span className="font-[600] text-[var(--text-primary)] capitalize">{m.agent_type.replace("_", " ")}</span>
                      </div>
                    </td>
                    <td className="text-right py-3 px-3 font-[600] text-[var(--text-primary)]">{m.tasks_handled}</td>
                    <td className="text-right py-3 px-3 font-[700] text-emerald-600 dark:text-emerald-400">{m.tasks_succeeded}</td>
                    <td className="text-right py-3 px-3 font-[700] text-red-600 dark:text-red-400">{m.tasks_failed}</td>
                    <td className="text-right py-3 px-3 text-[var(--text-secondary)] font-[500]">{(m.total_tokens / 1000).toFixed(1)}</td>
                    <td className="text-right py-3 px-3 text-[var(--text-secondary)] font-[500]">${m.total_cost_usd.toFixed(4)}</td>
                    <td className="text-right py-3 px-3 text-[var(--text-secondary)] font-[500]">{m.avg_execution_ms.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--border-default)] flex items-center justify-center mx-auto mb-4">
            <RiLineChartLine size={28} className="text-[var(--text-tertiary)]" />
          </div>
          <p className="text-base font-[700] text-[var(--text-primary)] mb-1">No metrics yet</p>
          <p className="text-sm text-[var(--text-secondary)]">Run tasks to populate agent performance data</p>
        </div>
      )}
    </div>
  );
}
