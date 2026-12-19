"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import {
  RiBarChartLine, RiArrowLeftLine, RiCheckboxCircleLine,
  RiCloseCircleLine, RiTimeLine, RiShieldCheckLine, RiLoader4Line,
} from "react-icons/ri";
import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { observabilityApi } from "@/lib/api";
import { ObservabilitySummary } from "@/types";

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
};

function StatCard({ label, value, sub, icon: Icon, color }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-4 sm:p-5 flex items-start gap-4"
    >
      <div className={`${color} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm`}>
        <Icon size={18} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-[var(--text-tertiary)] font-[500] uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-[800] text-[var(--text-primary)] mt-0.5 tracking-tight">{value}</p>
        {sub && <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function AgentPerformancePage() {
  const { data: summary, isLoading } = useQuery<ObservabilitySummary>({
    queryKey: ["observability-summary"],
    queryFn: observabilityApi.summary,
    refetchInterval: 30_000,
  });

  const L = isLoading;

  // Build chart data from summary (global — not per agent breakdown yet)
  const execChartData = [
    { name: "Successful", value: summary?.successful_executions ?? 0, color: "#10b981" },
    { name: "Failed",     value: summary?.failed_executions ?? 0,     color: "#ef4444" },
    { name: "Total",      value: summary?.total_executions ?? 0,       color: "#8b5cf6" },
  ];

  const qaChartData = [
    { name: "QA Pass",    value: Math.round((summary?.qa_pass_rate ?? 0) * (summary?.total_qa_reviews ?? 0)), color: "#10b981" },
    { name: "QA Fail",    value: (summary?.total_qa_reviews ?? 0) - Math.round((summary?.qa_pass_rate ?? 0) * (summary?.total_qa_reviews ?? 0)), color: "#ef4444" },
  ];

  const ChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-[var(--surface-raised)] border border-[var(--border-default)] rounded-xl p-3 shadow-lg text-xs">
        <p className="font-[700] text-[var(--text-primary)] mb-1">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.fill }} className="font-[600]">{p.name}: {p.value}</p>
        ))}
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter">
      <TopBar title="Agent Performance" subtitle="Execution metrics and QA performance trends" />

      <div className="flex items-center gap-3">
        <Link href="/dashboard/observability">
          <button className="btn-secondary text-xs px-3 py-2">
            <RiArrowLeftLine size={14} /> Back
          </button>
        </Link>
        <div>
          <h2 className="text-xl font-[800] text-[var(--text-primary)] tracking-tight">Agent Performance</h2>
          <p className="text-sm text-[var(--text-secondary)]">System-wide agent execution and quality metrics</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <RiLoader4Line size={28} className="animate-spin text-brand-500" />
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard
              label="Total Executions"
              value={L ? "—" : summary?.total_executions ?? 0}
              icon={RiBarChartLine} color="bg-brand-500"
              sub={`${summary?.successful_executions ?? 0} successful`}
            />
            <StatCard
              label="Failed Executions"
              value={L ? "—" : summary?.failed_executions ?? 0}
              icon={RiCloseCircleLine} color="bg-red-500"
              sub={`${summary?.total_executions ? ((summary.failed_executions / summary.total_executions) * 100).toFixed(0) : 0}% failure rate`}
            />
            <StatCard
              label="Avg Duration"
              value={L ? "—" : `${(summary?.avg_duration_ms ?? 0).toFixed(0)}ms`}
              icon={RiTimeLine} color="bg-blue-500"
              sub="Per agent execution"
            />
            <StatCard
              label="QA Pass Rate"
              value={L ? "—" : `${((summary?.qa_pass_rate ?? 0) * 100).toFixed(1)}%`}
              icon={RiShieldCheckLine} color="bg-emerald-500"
              sub={`${summary?.total_qa_reviews ?? 0} total reviews`}
            />
          </div>

          {/* Issue counts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-4">
              <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Total Issues Detected</p>
              <p className="text-3xl font-[900] text-[var(--text-primary)] tracking-tight">{summary?.total_issues ?? 0}</p>
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                {summary?.critical_issues ?? 0} critical
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Output Versions Tracked</p>
              <p className="text-3xl font-[900] text-[var(--text-primary)] tracking-tight">{summary?.total_versions ?? 0}</p>
              <p className="text-xs text-[var(--text-tertiary)] mt-1">{summary?.total_decisions ?? 0} decisions logged</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card p-5">
              <p className="text-sm font-[700] text-[var(--text-primary)] mb-1">Execution Summary</p>
              <p className="text-xs text-[var(--text-tertiary)] mb-4">Total vs successful vs failed</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={execChartData} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" radius={[6,6,0,0]}>
                    {execChartData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-card p-5">
              <p className="text-sm font-[700] text-[var(--text-primary)] mb-1">QA Review Outcomes</p>
              <p className="text-xs text-[var(--text-tertiary)] mb-4">Passed vs failed QA reviews</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={qaChartData} margin={{ left: -20, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="value" radius={[6,6,0,0]}>
                    {qaChartData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Data note */}
          <div className="glass-card p-3 border-l-4 border-blue-500">
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>Data source:</strong> All metrics shown here are computed from actual stored execution records.
              Per-agent breakdown requires tasks to be run after the observability module was enabled.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
