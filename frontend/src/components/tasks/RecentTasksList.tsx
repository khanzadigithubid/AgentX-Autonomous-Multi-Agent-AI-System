"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, extractErrorMessage } from "@/lib/api";
import { Task } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { clsx } from "clsx";
import {
  RiCheckboxCircleLine, RiCloseCircleLine, RiLoader4Line,
  RiTimeLine, RiThumbUpLine, RiProhibitedLine,
  RiArrowRightLine, RiListCheck2,
} from "react-icons/ri";
import Link from "next/link";
import toast from "react-hot-toast";

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  pending:           { label: "Pending",   icon: RiTimeLine,           color: "text-slate-500",   bg: "bg-slate-100 dark:bg-slate-800/60"           },
  planning:          { label: "Planning",  icon: RiLoader4Line,        color: "text-blue-600",    bg: "bg-blue-50 dark:bg-blue-900/30"               },
  running:           { label: "Running",   icon: RiLoader4Line,        color: "text-brand-600",   bg: "bg-brand-50 dark:bg-brand-900/30"             },
  awaiting_approval: { label: "Approval",  icon: RiThumbUpLine,        color: "text-amber-600",   bg: "bg-amber-50 dark:bg-amber-900/30"             },
  completed:         { label: "Done",      icon: RiCheckboxCircleLine, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/30"         },
  failed:            { label: "Failed",    icon: RiCloseCircleLine,    color: "text-red-600",     bg: "bg-red-50 dark:bg-red-900/30"                 },
  cancelled:         { label: "Cancelled", icon: RiProhibitedLine,     color: "text-slate-400",   bg: "bg-slate-100/50 dark:bg-slate-800/30"         },
};

const PRIORITY_DOT: Record<string, string> = {
  low: "bg-emerald-400", medium: "bg-amber-400", high: "bg-orange-500", critical: "bg-red-500",
};

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl animate-pulse">
      <div className="w-2 h-2 rounded-full bg-[var(--border-default)] flex-shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3.5 bg-[var(--border-default)] rounded w-3/4" />
        <div className="h-3 bg-[var(--border-default)] rounded w-1/3" />
      </div>
      <div className="h-5 w-16 bg-[var(--border-default)] rounded-full" />
    </div>
  );
}

export function RecentTasksList() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list({ limit: 8 }),
    refetchInterval: 10_000,
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => tasksApi.approve(id),
    onSuccess: () => {
      toast.success("Task approved!");
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="space-y-1">
        {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
      </div>
    );
  }

  const tasks: Task[] = data?.items ?? [];

  if (!tasks.length) {
    return (
      <div className="text-center py-10">
        <div className="w-12 h-12 rounded-xl bg-[var(--border-default)] flex items-center justify-center mx-auto mb-3">
          <RiListCheck2 size={22} className="text-[var(--text-tertiary)]" />
        </div>
        <p className="text-sm font-[600] text-[var(--text-secondary)]">No tasks yet</p>
        <p className="text-xs text-[var(--text-tertiary)] mt-1">Create a task to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {tasks.map((task) => {
        const cfg      = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.pending;
        const Icon     = cfg.icon;
        const spinning = ["running", "planning"].includes(task.status);

        return (
          <div
            key={task.id}
            className="group flex items-center gap-3 p-2.5 sm:p-3 rounded-xl
              hover:bg-[var(--border-default)] transition-all cursor-default"
          >
            {/* Priority dot */}
            <span className={clsx("w-2 h-2 rounded-full flex-shrink-0 shadow-sm", PRIORITY_DOT[task.priority])} />

            {/* Info */}
            <div className="flex-1 min-w-0">
              <Link
                href={`/dashboard/tasks/${task.id}`}
                className="text-sm font-[600] text-[var(--text-primary)] hover:text-brand-600 dark:hover:text-brand-400 transition-colors line-clamp-1 leading-tight"
              >
                {task.title}
              </Link>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="text-xs text-[var(--text-tertiary)] font-[400]">
                  {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                </span>
                {task.tokens_used > 0 && (
                  <span className="text-xs text-[var(--text-tertiary)] hidden sm:inline font-[400]">
                    · {task.tokens_used.toLocaleString()} tokens
                  </span>
                )}
              </div>
            </div>

            {/* Approve button */}
            {task.status === "awaiting_approval" && (
              <button
                onClick={() => approveMutation.mutate(task.id)}
                disabled={approveMutation.isPending}
                className="text-xs px-2.5 py-1 rounded-lg font-[600]
                  bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400
                  border border-amber-200 dark:border-amber-500/30
                  hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-all flex-shrink-0"
              >
                Approve
              </button>
            )}

            {/* Status badge */}
            <span className={clsx(
              "inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-[600] flex-shrink-0",
              cfg.color, cfg.bg
            )}>
              <Icon size={11} className={spinning ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{cfg.label}</span>
            </span>

            {/* Arrow on hover */}
            <Link href={`/dashboard/tasks/${task.id}`}
              className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-[var(--text-tertiary)] hover:text-brand-500">
              <RiArrowRightLine size={15} />
            </Link>
          </div>
        );
      })}

      <div className="pt-2 mt-2 border-t border-[var(--border-default)]">
        <Link
          href="/dashboard/tasks"
          className="flex items-center justify-center gap-1.5 text-xs font-[600] text-brand-600 dark:text-brand-400
            hover:bg-brand-50 dark:hover:bg-brand-900/20 py-2 rounded-xl transition-all"
        >
          View all tasks <RiArrowRightLine size={13} />
        </Link>
      </div>
    </div>
  );
}
