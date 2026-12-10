"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import {
  RiCheckboxCircleLine, RiCloseCircleLine, RiLoader4Line, RiTimeLine,
  RiThumbUpLine, RiProhibitedLine, RiArrowRightSLine, RiCoinLine, RiRobot2Line,
} from "react-icons/ri";
import { clsx } from "clsx";
import { Task } from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, extractErrorMessage } from "@/lib/api";
import toast from "react-hot-toast";

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  pending:           { label: "Pending",        icon: RiTimeLine,           color: "text-slate-500",   bg: "bg-slate-100 dark:bg-slate-800/50"           },
  planning:          { label: "Planning",        icon: RiLoader4Line,        color: "text-blue-600",    bg: "bg-blue-50 dark:bg-blue-900/30"               },
  running:           { label: "Running",         icon: RiLoader4Line,        color: "text-brand-600",   bg: "bg-brand-50 dark:bg-brand-900/30"             },
  awaiting_approval: { label: "Approval",        icon: RiThumbUpLine,        color: "text-amber-600",   bg: "bg-amber-50 dark:bg-amber-900/30"             },
  completed:         { label: "Completed",       icon: RiCheckboxCircleLine, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30"         },
  failed:            { label: "Failed",          icon: RiCloseCircleLine,    color: "text-red-600",     bg: "bg-red-50 dark:bg-red-900/30"                 },
  cancelled:         { label: "Cancelled",       icon: RiProhibitedLine,     color: "text-slate-400",   bg: "bg-slate-100/50 dark:bg-slate-800/30"         },
};

const PRIORITY_CONFIG: Record<string, { dot: string; border: string }> = {
  low:      { dot: "bg-emerald-400", border: "border-l-emerald-400" },
  medium:   { dot: "bg-amber-400",   border: "border-l-amber-400"   },
  high:     { dot: "bg-orange-500",  border: "border-l-orange-500"  },
  critical: { dot: "bg-red-500",     border: "border-l-red-500"     },
};

export function TaskCard({ task }: { task: Task }) {
  const cfg      = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.pending;
  const pCfg     = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG.medium;
  const Icon     = cfg.icon;
  const spinning = ["running", "planning"].includes(task.status);
  const qc       = useQueryClient();

  const approveMutation = useMutation({
    mutationFn: () => tasksApi.approve(task.id),
    onSuccess: () => { toast.success("Task approved."); qc.invalidateQueries({ queryKey: ["tasks"] }); },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: () => tasksApi.cancel(task.id),
    onSuccess: () => { toast.success("Task cancelled."); qc.invalidateQueries({ queryKey: ["tasks"] }); },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  return (
    <div className={clsx(
      "glass-card p-4 border-l-[3px] group transition-all",
      pCfg.border
    )}>
      <div className="flex items-start gap-3">
        {/* Status icon */}
        <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5", cfg.bg)}>
          <Icon size={14} className={clsx(cfg.color, spinning && "animate-spin")} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <Link
              href={`/dashboard/tasks/${task.id}`}
              className="text-sm font-[600] text-[var(--text-primary)] hover:text-brand-600 dark:hover:text-brand-400 transition-colors line-clamp-2 flex-1 min-w-0"
            >
              {task.title}
            </Link>
            <span className={clsx("status-badge text-[10px] flex-shrink-0 font-[700]", cfg.color, cfg.bg)}>
              <Icon size={9} className={spinning ? "animate-spin" : ""} />
              {cfg.label}
            </span>
          </div>

          {task.description && (
            <p className="text-xs text-[var(--text-tertiary)] mt-1 line-clamp-1">{task.description}</p>
          )}

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
              <RiTimeLine size={11} />
              {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
            </span>
            {task.tokens_used > 0 && (
              <span className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                <RiCoinLine size={11} />
                {task.tokens_used.toLocaleString()} tokens
              </span>
            )}
            {task.assigned_agents?.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                <RiRobot2Line size={11} />
                {task.assigned_agents.length} agents
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          {task.status === "awaiting_approval" && (
            <button
              onClick={() => approveMutation.mutate()}
              disabled={approveMutation.isPending}
              className="text-xs px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-all font-[600]"
            >
              Approve
            </button>
          )}
          {["pending", "running", "planning"].includes(task.status) && (
            <button
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="text-xs px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-900/15 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-900/25 transition-all font-[600]"
            >
              Cancel
            </button>
          )}
          <Link
            href={`/dashboard/tasks/${task.id}`}
            className="w-7 h-7 rounded-lg bg-[var(--border-default)] hover:bg-brand-50 dark:hover:bg-brand-900/20 flex items-center justify-center text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400 transition-all"
          >
            <RiArrowRightSLine size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
