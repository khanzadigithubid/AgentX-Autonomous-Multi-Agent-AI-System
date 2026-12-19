"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { clsx } from "clsx";
import {
  RiGitBranchLine, RiArrowLeftLine, RiTimeLine,
  RiInformationLine, RiLoader4Line, RiFileCopyLine,
} from "react-icons/ri";
import Link from "next/link";
import toast from "react-hot-toast";
import { TopBar } from "@/components/layout/TopBar";
import { tasksApi, observabilityApi } from "@/lib/api";
import { Task, DecisionLog, OutputVersion } from "@/types";

const AGENT_COLORS: Record<string, string> = {
  manager: "#8b5cf6", research: "#3b82f6", planning: "#10b981",
  coding: "#f59e0b", data_analysis: "#ec4899", content: "#06b6d4", qa: "#84cc16",
  system: "#6b7280",
};

const DECISION_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  plan_created:        { label: "Plan Created",      color: "text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20" },
  output_generated:    { label: "Output Generated",  color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20" },
  output_modified:     { label: "Output Modified",   color: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20" },
  correction_applied:  { label: "Correction Applied",color: "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20" },
  qa_flagged:          { label: "QA Flagged",        color: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20" },
  qa_approved:         { label: "QA Approved",       color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" },
  qa_rejected:         { label: "QA Rejected",       color: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20" },
  handoff_initiated:   { label: "Handoff",           color: "text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/20" },
  approval_granted:    { label: "Approved",          color: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" },
};

function VersionCompare({ versionId }: { versionId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["obs-version-compare", versionId],
    queryFn: () => observabilityApi.compareVersions(versionId),
  });

  if (isLoading) return <RiLoader4Line size={14} className="animate-spin text-brand-500" />;
  if (!data) return null;

  return (
    <div className="mt-3 space-y-3">
      <div className="bg-[var(--surface-base)] rounded-xl p-3 border border-[var(--border-default)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-[600] text-emerald-600 dark:text-emerald-400">Version {data.current.version} (Current)</span>
          <button
            onClick={() => { navigator.clipboard.writeText(data.current.content); toast.success("Copied"); }}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
          >
            <RiFileCopyLine size={12} />
          </button>
        </div>
        <p className="text-xs text-[var(--text-secondary)] font-mono whitespace-pre-wrap max-h-24 overflow-y-auto">
          {data.current.content.slice(0, 400)}{data.current.content.length > 400 ? "…" : ""}
        </p>
      </div>
      {data.previous && (
        <div className="bg-[var(--surface-base)] rounded-xl p-3 border border-[var(--border-default)] opacity-70">
          <span className="text-xs font-[600] text-[var(--text-tertiary)]">Version {data.previous.version} (Previous)</span>
          <p className="text-xs text-[var(--text-secondary)] font-mono whitespace-pre-wrap mt-1 max-h-24 overflow-y-auto">
            {data.previous.content.slice(0, 400)}{data.previous.content.length > 400 ? "…" : ""}
          </p>
        </div>
      )}
    </div>
  );
}

export default function DecisionHistoryPage() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [agentFilter, setAgentFilter] = useState("all");

  const { data: tasksData } = useQuery({
    queryKey: ["tasks-obs"],
    queryFn: () => tasksApi.list({ limit: 20 }),
  });
  const tasks: Task[] = tasksData?.items ?? [];

  const { data: decisions = [], isLoading } = useQuery<DecisionLog[]>({
    queryKey: ["obs-decisions", selectedTaskId, agentFilter],
    queryFn: () => observabilityApi.decisions(
      selectedTaskId!,
      agentFilter !== "all" ? { agent_type: agentFilter } : undefined
    ),
    enabled: !!selectedTaskId,
  });

  const { data: versions = [] } = useQuery<OutputVersion[]>({
    queryKey: ["obs-versions", selectedTaskId],
    queryFn: () => observabilityApi.versions(selectedTaskId!),
    enabled: !!selectedTaskId,
  });

  const agents = ["all", ...Array.from(new Set(decisions.map(d => d.agent_type)))];

  return (
    <div className="p-4 sm:p-6 space-y-5 page-enter">
      <TopBar title="Decision History" subtitle="Complete audit trail of every agent decision" />

      <div className="flex items-center gap-3">
        <Link href="/dashboard/observability">
          <button className="btn-secondary text-xs px-3 py-2">
            <RiArrowLeftLine size={14} /> Back
          </button>
        </Link>
        <div>
          <h2 className="text-xl font-[800] text-[var(--text-primary)] tracking-tight">Decision History</h2>
          <p className="text-sm text-[var(--text-secondary)]">Audit trail — what each agent decided and why</p>
        </div>
      </div>

      {/* Task + filter row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <select
          value={selectedTaskId ?? ""}
          onChange={e => setSelectedTaskId(e.target.value || null)}
          className="input-field flex-1 sm:max-w-xs"
        >
          <option value="">Select a task…</option>
          {tasks.map(t => (
            <option key={t.id} value={t.id}>{t.title.slice(0, 60)}</option>
          ))}
        </select>

        {selectedTaskId && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {agents.map(a => (
              <button
                key={a}
                onClick={() => setAgentFilter(a)}
                className={clsx(
                  "px-2.5 py-1.5 rounded-lg text-xs font-[600] capitalize whitespace-nowrap transition-all",
                  agentFilter === a
                    ? "bg-brand-600 text-white"
                    : "bg-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
                style={agentFilter === a ? undefined : { borderLeft: `3px solid ${AGENT_COLORS[a] ?? "#6b7280"}` }}
              >
                {a.replace("_"," ")}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Output versions summary */}
      {versions.length > 0 && (
        <div className="glass-card p-4">
          <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-3">
            Output Versions ({versions.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {versions.map(v => (
              <span
                key={v.id}
                className="text-xs px-2.5 py-1 rounded-lg font-[500]"
                style={{ background: `${AGENT_COLORS[v.agent_type] ?? "#6b7280"}15`, color: AGENT_COLORS[v.agent_type] ?? "#6b7280", border: `1px solid ${AGENT_COLORS[v.agent_type] ?? "#6b7280"}30` }}
              >
                {v.agent_type} v{v.version_number}{v.is_final ? " (final)" : ""}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Decision log */}
      {!selectedTaskId ? (
        <div className="glass-card p-10 text-center">
          <RiGitBranchLine size={28} className="text-[var(--text-tertiary)] mx-auto mb-2 opacity-40" />
          <p className="text-sm text-[var(--text-secondary)]">Select a task to view its decision audit trail</p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-16">
          <RiLoader4Line size={28} className="animate-spin text-brand-500" />
        </div>
      ) : decisions.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <p className="text-sm text-[var(--text-secondary)]">No decisions recorded for this task.</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Decisions are logged for tasks run after observability was enabled.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {decisions.map((d, i) => {
            const typeConfig = DECISION_TYPE_LABELS[d.decision_type] ?? { label: d.decision_type, color: "text-[var(--text-secondary)] bg-[var(--border-default)]" };
            const isExpanded = expandedId === d.id;
            return (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="glass-card p-4 cursor-pointer hover:shadow-sm transition-all"
                onClick={() => setExpandedId(isExpanded ? null : d.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                      style={{ background: AGENT_COLORS[d.agent_type] ?? "#6b7280" }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-xs font-[700] capitalize"
                          style={{ color: AGENT_COLORS[d.agent_type] ?? "#6b7280" }}
                        >
                          {d.agent_type.replace("_"," ")}
                        </span>
                        <span className={clsx("text-[10px] font-[700] px-2 py-0.5 rounded-full uppercase tracking-wide", typeConfig.color)}>
                          {typeConfig.label}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--text-primary)] mt-1 font-[500]">{d.description}</p>
                    </div>
                  </div>
                  <span className="text-xs text-[var(--text-tertiary)] flex-shrink-0 font-mono">
                    {format(new Date(d.created_at), "HH:mm:ss")}
                  </span>
                </div>

                {isExpanded && (
                  <div className="mt-3 pl-5 space-y-2">
                    {d.reasoning && (
                      <div className="bg-[var(--surface-base)] rounded-xl p-3 border border-[var(--border-default)]">
                        <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Reasoning</p>
                        <p className="text-xs text-[var(--text-secondary)]">{d.reasoning}</p>
                      </div>
                    )}
                    {d.new_version_id && (
                      <div>
                        <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Output Version</p>
                        <VersionCompare versionId={d.new_version_id} />
                      </div>
                    )}
                    {Object.keys(d.decision_metadata).length > 0 && (
                      <div className="bg-[var(--surface-base)] rounded-xl p-3 border border-[var(--border-default)]">
                        <p className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide mb-1">Metadata</p>
                        <pre className="text-[10px] text-[var(--text-tertiary)] font-mono overflow-x-auto">
                          {JSON.stringify(d.decision_metadata, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
