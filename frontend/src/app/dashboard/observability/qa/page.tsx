"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { clsx } from "clsx";
import {
  RiShieldCheckLine, RiArrowLeftLine, RiLoader4Line,
  RiCheckboxCircleLine, RiCloseCircleLine, RiAlertLine,
  RiInformationLine,
} from "react-icons/ri";
import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { tasksApi, observabilityApi } from "@/lib/api";
import { Task, QAReview, QAIssue } from "@/types";

const VERDICT_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  PASS:                { icon: RiCheckboxCircleLine, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20", label: "Pass" },
  PASS_WITH_WARNINGS:  { icon: RiAlertLine,          color: "text-amber-600 dark:text-amber-400",    bg: "bg-amber-50 dark:bg-amber-900/20",    label: "Pass with Warnings" },
  FAIL:                { icon: RiCloseCircleLine,    color: "text-red-600 dark:text-red-400",        bg: "bg-red-50 dark:bg-red-900/20",        label: "Fail" },
};

const SEVERITY_CONFIG: Record<string, { color: string; bg: string }> = {
  critical: { color: "text-red-700 dark:text-red-400",    bg: "bg-red-50 dark:bg-red-900/20" },
  major:    { color: "text-orange-700 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/20" },
  minor:    { color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20" },
  info:     { color: "text-blue-700 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-900/20" },
};

function ScoreBar({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[var(--text-tertiary)] font-[500]">{label}</span>
        <span className="font-[700] text-[var(--text-primary)]">{(value * 100).toFixed(0)}%</span>
      </div>
      <div className="h-1.5 bg-[var(--border-default)] rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  );
}

export default function QAReportsPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState("all");

  const { data: tasksData } = useQuery({
    queryKey: ["tasks-obs"],
    queryFn: () => tasksApi.list({ limit: 20 }),
  });
  const tasks: Task[] = tasksData?.items ?? [];

  const { data: reviews = [], isLoading: loadingReviews } = useQuery<QAReview[]>({
    queryKey: ["obs-qa-reviews", selectedTaskId],
    queryFn: () => observabilityApi.qaReviews(selectedTaskId!),
    enabled: !!selectedTaskId,
  });

  const { data: issues = [], isLoading: loadingIssues } = useQuery<QAIssue[]>({
    queryKey: ["obs-qa-issues", selectedTaskId, severityFilter],
    queryFn: () => observabilityApi.qaIssues(
      selectedTaskId!,
      severityFilter !== "all" ? { severity: severityFilter } : undefined
    ),
    enabled: !!selectedTaskId,
  });

  const latestReview = reviews[reviews.length - 1];

  return (
    <div className="p-4 sm:p-6 space-y-5 page-enter">
      <TopBar title="QA Reports" subtitle="Verification status, detected issues, and correction history" />

      <div className="flex items-center gap-3">
        <Link href="/dashboard/observability">
          <button className="btn-secondary text-xs px-3 py-2">
            <RiArrowLeftLine size={14} /> Back
          </button>
        </Link>
        <div>
          <h2 className="text-xl font-[800] text-[var(--text-primary)] tracking-tight">QA Reports</h2>
          <p className="text-sm text-[var(--text-secondary)]">Quality assurance verification for each task</p>
        </div>
      </div>

      {/* Task selector */}
      <select
        value={selectedTaskId ?? ""}
        onChange={e => setSelectedTaskId(e.target.value || null)}
        className="input-field max-w-sm"
      >
        <option value="">Select a task…</option>
        {tasks.map(t => (
          <option key={t.id} value={t.id}>{t.title.slice(0, 60)}</option>
        ))}
      </select>

      {!selectedTaskId ? (
        <div className="glass-card p-10 text-center">
          <RiShieldCheckLine size={28} className="text-[var(--text-tertiary)] mx-auto mb-2 opacity-40" />
          <p className="text-sm text-[var(--text-secondary)]">Select a task to view its QA report</p>
        </div>
      ) : loadingReviews ? (
        <div className="flex items-center justify-center py-16">
          <RiLoader4Line size={28} className="animate-spin text-brand-500" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">No QA reviews recorded for this task.</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">QA reviews are recorded after observability was enabled.</p>
        </div>
      ) : (
        <>
          {/* Latest review summary */}
          {latestReview && (() => {
            const cfg = VERDICT_CONFIG[latestReview.verdict] ?? VERDICT_CONFIG.PASS;
            const VIcon = cfg.icon;
            return (
              <div className={clsx("glass-card p-5 border-l-4", latestReview.verdict === "PASS" ? "border-emerald-500" : latestReview.verdict === "FAIL" ? "border-red-500" : "border-amber-500")}>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={clsx("w-11 h-11 rounded-xl flex items-center justify-center", cfg.bg)}>
                      <VIcon size={22} className={cfg.color} />
                    </div>
                    <div>
                      <p className="text-base font-[800] text-[var(--text-primary)]">QA Verdict: {cfg.label}</p>
                      <p className="text-xs text-[var(--text-tertiary)]">Round {latestReview.review_round} · {format(new Date(latestReview.created_at), "MMM d, HH:mm")}</p>
                    </div>
                  </div>
                  <span className={clsx("text-xs font-[700] px-3 py-1.5 rounded-full", latestReview.approved ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20")}>
                    {latestReview.approved ? "Approved" : "Rejected"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  <ScoreBar value={latestReview.quality_score}      label="Overall Quality"   color="bg-brand-500" />
                  <ScoreBar value={latestReview.completeness_score} label="Completeness"      color="bg-blue-500" />
                  <ScoreBar value={latestReview.accuracy_score}     label="Accuracy"          color="bg-emerald-500" />
                </div>

                {latestReview.summary && (
                  <p className="text-sm text-[var(--text-secondary)] bg-[var(--surface-base)] p-3 rounded-xl border border-[var(--border-default)]">
                    {latestReview.summary}
                  </p>
                )}

                {latestReview.strengths?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-2">Strengths</p>
                    <div className="flex flex-wrap gap-1.5">
                      {latestReview.strengths.map((s, i) => (
                        <span key={i} className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/15 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-500/20">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {latestReview.correction_requested && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-500/30">
                    <p className="text-xs font-[700] text-amber-700 dark:text-amber-400 mb-1">Correction Requested</p>
                    <p className="text-xs text-amber-600 dark:text-amber-300">
                      Target: <strong>{latestReview.correction_target_agent}</strong>
                    </p>
                    {latestReview.correction_instructions && (
                      <p className="text-xs text-amber-600 dark:text-amber-300 mt-1 whitespace-pre-wrap">{latestReview.correction_instructions}</p>
                    )}
                    <p className="text-[10px] text-amber-500 mt-1">
                      {latestReview.correction_applied ? "Correction was applied" : "Correction not yet applied"}
                    </p>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Issues */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div>
                <p className="text-sm font-[700] text-[var(--text-primary)]">Detected Issues ({issues.length})</p>
                <p className="text-xs text-[var(--text-tertiary)]">Issues identified during QA verification</p>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {["all", "critical", "major", "minor", "info"].map(s => (
                  <button
                    key={s}
                    onClick={() => setSeverityFilter(s)}
                    className={clsx(
                      "px-2.5 py-1 rounded-lg text-xs font-[600] capitalize whitespace-nowrap transition-all",
                      severityFilter === s
                        ? "bg-brand-600 text-white"
                        : "bg-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {issues.length === 0 ? (
              <p className="text-sm text-center text-[var(--text-tertiary)] py-6">
                {severityFilter === "all" ? "No issues detected." : `No ${severityFilter} issues.`}
              </p>
            ) : (
              <div className="space-y-2">
                {issues.map(issue => {
                  const sev = SEVERITY_CONFIG[issue.severity] ?? SEVERITY_CONFIG.info;
                  return (
                    <div key={issue.id} className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-base)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className={clsx("text-[10px] font-[700] px-2 py-0.5 rounded-full uppercase tracking-wide flex-shrink-0 mt-0.5", sev.color, sev.bg)}>
                            {issue.severity}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-[600] text-[var(--text-primary)]">{issue.description}</p>
                            {issue.suggestion && (
                              <p className="text-xs text-[var(--text-secondary)] mt-1">Fix: {issue.suggestion}</p>
                            )}
                            {issue.affected_agent && (
                              <p className="text-[10px] text-[var(--text-tertiary)] mt-1 capitalize">
                                Affected: {issue.affected_agent.replace("_"," ")} agent
                              </p>
                            )}
                          </div>
                        </div>
                        <span className={clsx("text-[10px] font-[600] px-2 py-0.5 rounded-full flex-shrink-0", issue.resolved ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" : "text-[var(--text-tertiary)] bg-[var(--border-default)]")}>
                          {issue.resolved ? "Resolved" : "Open"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Disclaimer */}
          <div className="glass-card p-3 border-l-4 border-amber-500">
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>Note:</strong> QA verdicts are generated by the AI QA Agent and reflect its assessment based on the available context.
              They do not guarantee factual correctness of the output. Human review is recommended for critical decisions.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
