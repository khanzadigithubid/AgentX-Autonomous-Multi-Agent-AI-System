"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  RiEyeLine, RiTimeLine, RiShieldCheckLine, RiBarChartLine,
  RiArrowRightLine, RiCheckboxCircleLine, RiCloseCircleLine,
  RiAlertLine, RiGitBranchLine,
} from "react-icons/ri";
import { TopBar } from "@/components/layout/TopBar";
import { observabilityApi } from "@/lib/api";
import { ObservabilitySummary } from "@/types";

const SECTIONS = [
  {
    href: "/dashboard/observability/live",
    icon: RiEyeLine,
    color: "bg-brand-500",
    title: "Live Execution",
    description: "Real-time agent activity, task progress, and communication timeline",
    stat: "active_now",
  },
  {
    href: "/dashboard/observability/decisions",
    icon: RiGitBranchLine,
    color: "bg-blue-500",
    title: "Decision History",
    description: "Complete audit trail of every agent decision and output version",
    stat: "decisions",
  },
  {
    href: "/dashboard/observability/qa",
    icon: RiShieldCheckLine,
    color: "bg-emerald-500",
    title: "QA Reports",
    description: "Verification status, detected issues, and correction history",
    stat: "qa",
  },
  {
    href: "/dashboard/observability/performance",
    icon: RiBarChartLine,
    color: "bg-amber-500",
    title: "Agent Performance",
    description: "Execution metrics, success rates, and QA rejection trends",
    stat: "perf",
  },
];

function StatCard({ label, value, icon: Icon, color, sub }: any) {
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

export default function ObservabilityCenterPage() {
  const { data: summary, isLoading } = useQuery<ObservabilitySummary>({
    queryKey: ["observability-summary"],
    queryFn: observabilityApi.summary,
    refetchInterval: 20_000,
  });

  const L = isLoading;

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter">
      <TopBar
        title="Agent Observability Center"
        subtitle="Transparency, traceability, and quality assurance for every AI agent"
      />

      <div>
        <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">
          Observability Center
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Understand what every agent did, why it changed an output, and how QA verified the result.
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard label="Total Executions"  value={L ? "—" : summary?.total_executions ?? 0}            icon={RiEyeLine}             color="bg-brand-500"   sub={`${summary?.successful_executions ?? 0} successful`} />
        <StatCard label="Failed Executions" value={L ? "—" : summary?.failed_executions ?? 0}            icon={RiCloseCircleLine}     color="bg-red-500"     sub="Needs attention" />
        <StatCard label="QA Pass Rate"       value={L ? "—" : `${((summary?.qa_pass_rate ?? 0)*100).toFixed(0)}%`} icon={RiShieldCheckLine} color="bg-emerald-500" sub={`${summary?.total_qa_reviews ?? 0} reviews`} />
        <StatCard label="Total Issues"       value={L ? "—" : summary?.total_issues ?? 0}                icon={RiAlertLine}           color="bg-amber-500"   sub={`${summary?.critical_issues ?? 0} critical`} />
        <StatCard label="Decisions Logged"   value={L ? "—" : summary?.total_decisions ?? 0}             icon={RiGitBranchLine}       color="bg-blue-500"    sub={`${summary?.total_versions ?? 0} versions`} />
      </div>

      {/* Section cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SECTIONS.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div
              key={s.href}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Link href={s.href}>
                <div className="glass-card p-5 sm:p-6 hover:shadow-md transition-all cursor-pointer group">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`${s.color} w-12 h-12 rounded-xl flex items-center justify-center shadow-md`}>
                      <Icon size={22} className="text-white" />
                    </div>
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-tertiary)] group-hover:text-brand-500">
                      <RiArrowRightLine size={18} />
                    </span>
                  </div>
                  <h3 className="text-base font-[700] text-[var(--text-primary)] mb-1">{s.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] font-[400] leading-relaxed">{s.description}</p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Info banner */}
      <div className="glass-card p-4 border-l-4 border-brand-500">
        <p className="text-xs font-[600] text-[var(--text-primary)] mb-1">About Observability Data</p>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          All data shown here is recorded from actual agent executions. Decision reasons are logged
          from real agent outputs — not generated post-hoc. QA verdicts reflect the actual QA Agent
          assessment and do not guarantee factual correctness.
        </p>
      </div>
    </div>
  );
}
