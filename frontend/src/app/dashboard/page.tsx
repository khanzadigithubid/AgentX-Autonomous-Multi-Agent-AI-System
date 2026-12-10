"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  RiCheckboxCircleLine, RiCloseCircleLine, RiFlashlightLine,
  RiFileTextLine, RiLineChartLine, RiTimeLine, RiCoinLine, RiPulseLine,
  RiArrowUpLine, RiArrowDownLine,
} from "react-icons/ri";
import { analyticsApi } from "@/lib/api";
import { TopBar } from "@/components/layout/TopBar";
import { TaskTrendChart } from "@/components/charts/TaskTrendChart";
import { AgentUsageChart } from "@/components/charts/AgentUsageChart";
import { RecentTasksList } from "@/components/tasks/RecentTasksList";
import { NewTaskModal } from "@/components/tasks/NewTaskModal";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";

const CARDS = (s: any, loading: boolean) => [
  {
    label: "Total Tasks",
    value: loading ? "—" : s?.total_tasks ?? 0,
    sub: `${s?.tasks_today ?? 0} today`,
    icon: RiPulseLine,
    iconBg: "bg-brand-500",
    trend: null,
  },
  {
    label: "Completed",
    value: loading ? "—" : s?.completed_tasks ?? 0,
    sub: `${((s?.success_rate ?? 0) * 100).toFixed(0)}% success rate`,
    icon: RiCheckboxCircleLine,
    iconBg: "bg-emerald-500",
    trend: "up",
  },
  {
    label: "Failed",
    value: loading ? "—" : s?.failed_tasks ?? 0,
    sub: "Needs attention",
    icon: RiCloseCircleLine,
    iconBg: "bg-red-500",
    trend: s?.failed_tasks > 0 ? "down" : null,
  },
  {
    label: "Tokens Used",
    value: loading ? "—" : (s?.total_tokens_used ?? 0).toLocaleString(),
    sub: `$${(s?.total_cost_usd ?? 0).toFixed(4)} cost`,
    icon: RiCoinLine,
    iconBg: "bg-amber-500",
    trend: null,
  },
  {
    label: "Avg Duration",
    value: loading ? "—" : `${((s?.avg_execution_time_ms ?? 0) / 1000).toFixed(1)}s`,
    sub: "Per task",
    icon: RiTimeLine,
    iconBg: "bg-blue-500",
    trend: null,
  },
  {
    label: "Documents",
    value: loading ? "—" : s?.documents_uploaded ?? 0,
    sub: "In RAG index",
    icon: RiFileTextLine,
    iconBg: "bg-cyan-500",
    trend: null,
  },
  {
    label: "Running",
    value: loading ? "—" : s?.running_tasks ?? 0,
    sub: "Active now",
    icon: RiLineChartLine,
    iconBg: "bg-violet-500",
    trend: null,
  },
  {
    label: "Success Rate",
    value: loading ? "—" : `${((s?.success_rate ?? 0) * 100).toFixed(1)}%`,
    sub: "Overall",
    icon: RiCheckboxCircleLine,
    iconBg: "bg-teal-500",
    trend: "up",
  },
];

function StatCard({ label, value, sub, icon: Icon, iconBg, trend, delay }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.4,0,0.2,1] }}
      className="glass-card p-4 sm:p-5 flex items-start gap-3 sm:gap-4 group hover:shadow-md transition-all"
    >
      <div className={`${iconBg} w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
        <Icon size={18} className="text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-[500] text-[var(--text-tertiary)] uppercase tracking-wide">{label}</p>
        <div className="flex items-baseline gap-2 mt-1">
          <p className="text-2xl font-[800] text-[var(--text-primary)] tracking-tight leading-none">{value}</p>
          {trend === "up" && <RiArrowUpLine size={14} className="text-emerald-500 flex-shrink-0" />}
          {trend === "down" && <RiArrowDownLine size={14} className="text-red-500 flex-shrink-0" />}
        </div>
        {sub && <p className="text-xs text-[var(--text-tertiary)] mt-1 font-[400]">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [showNewTask, setShowNewTask] = useState(false);
  const { user } = useAuthStore();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: analyticsApi.dashboard,
    refetchInterval: 15_000,
  });

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter">
      <TopBar
        title={`${greeting()}, ${user?.full_name ?? user?.username ?? "User"} 👋`}
        subtitle="Real-time agent performance and task metrics"
      />

      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">
            Dashboard
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Monitor your AI agents, tasks, and system performance
          </p>
        </div>
        <button onClick={() => setShowNewTask(true)} className="btn-primary self-start sm:self-auto">
          <RiFlashlightLine size={15} />
          Run New Task
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {CARDS(stats, isLoading).map((card, i) => (
          <StatCard key={card.label} {...card} delay={i * 0.04} />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass-card p-4 sm:p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-[700] text-[var(--text-primary)]">Task Completion Trends</h3>
              <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Last 14 days</p>
            </div>
            <span className="text-xs font-[500] text-[var(--text-tertiary)] bg-[var(--border-default)] px-2.5 py-1 rounded-lg">
              14 days
            </span>
          </div>
          <TaskTrendChart />
        </div>
        <div className="glass-card p-4 sm:p-5">
          <div className="mb-5">
            <h3 className="text-sm font-[700] text-[var(--text-primary)]">Agent Usage</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Distribution by type</p>
          </div>
          <AgentUsageChart />
        </div>
      </div>

      {/* Recent tasks */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-[700] text-[var(--text-primary)]">Recent Tasks</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Auto-refreshes every 10 seconds</p>
          </div>
        </div>
        <RecentTasksList />
      </div>

      {showNewTask && <NewTaskModal onClose={() => setShowNewTask(false)} />}
    </div>
  );
}
