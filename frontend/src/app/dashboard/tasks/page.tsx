"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  RiAddLine, RiSearchLine, RiRefreshLine, RiListCheck2,
  RiFilterLine, RiFlashlightLine,
} from "react-icons/ri";
import { tasksApi } from "@/lib/api";
import { Task } from "@/types";
import { TopBar } from "@/components/layout/TopBar";
import { NewTaskModal } from "@/components/tasks/NewTaskModal";
import { TaskCard } from "@/components/tasks/TaskCard";

const STATUS_FILTERS = [
  { value: "all",               label: "All",        color: "" },
  { value: "pending",           label: "Pending",    color: "text-slate-500"   },
  { value: "running",           label: "Running",    color: "text-brand-500"   },
  { value: "completed",         label: "Completed",  color: "text-emerald-500" },
  { value: "failed",            label: "Failed",     color: "text-red-500"     },
  { value: "awaiting_approval", label: "Approval",   color: "text-amber-500"   },
];

function TaskSkeleton() {
  return (
    <div className="glass-card p-4 border-l-[3px] border-l-[var(--border-default)] animate-pulse">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[var(--border-default)] flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-[var(--border-default)] rounded w-3/4" />
          <div className="h-3 bg-[var(--border-default)] rounded w-1/2" />
          <div className="flex gap-3">
            <div className="h-3 bg-[var(--border-default)] rounded w-20" />
            <div className="h-3 bg-[var(--border-default)] rounded w-16" />
          </div>
        </div>
        <div className="h-5 w-20 bg-[var(--border-default)] rounded-full" />
      </div>
    </div>
  );
}

export default function TasksPage() {
  const [showNew, setShowNew]           = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch]             = useState("");
  const [page, setPage]                 = useState(0);
  const LIMIT = 20;

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["tasks", statusFilter, page],
    queryFn: () => tasksApi.list({
      limit: LIMIT,
      offset: page * LIMIT,
      status: statusFilter === "all" ? undefined : statusFilter,
    }),
    refetchInterval: 8_000,
  });

  const tasks: Task[] = data?.items ?? [];
  const total: number = data?.total ?? 0;
  const filtered = search
    ? tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()))
    : tasks;

  const activeFilter = STATUS_FILTERS.find(f => f.value === statusFilter);

  return (
    <div className="p-4 sm:p-6 space-y-5 page-enter">
      <TopBar title="Tasks" subtitle="Create, monitor and manage AI task executions" />

      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">Tasks</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {total > 0 ? `${total} total tasks` : "No tasks yet"}
            {isFetching && !isLoading && (
              <span className="ml-2 text-xs text-brand-500 font-[500]">● Live</span>
            )}
          </p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary self-start sm:self-auto">
          <RiFlashlightLine size={15} />
          New Task
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Status filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 no-scrollbar
          bg-[var(--surface-raised)] border border-[var(--border-default)] rounded-xl p-1 w-fit">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => { setStatusFilter(f.value); setPage(0); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-[600] transition-all capitalize whitespace-nowrap flex-shrink-0 ${
                statusFilter === f.value
                  ? "bg-brand-600 text-white shadow-sm shadow-brand-900/30"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-default)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Search + Refresh */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="flex items-center gap-2 h-9 px-3 rounded-xl
            bg-[var(--surface-raised)] border border-[var(--border-default)]
            focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15
            transition-all shadow-sm flex-1 sm:flex-none">
            <RiSearchLine size={14} className="text-[var(--text-tertiary)] flex-shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-tertiary)] outline-none w-full sm:w-32"
            />
          </div>
          <button
            onClick={() => refetch()}
            title="Refresh"
            className="w-9 h-9 rounded-xl flex items-center justify-center
              bg-[var(--surface-raised)] border border-[var(--border-default)]
              text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400
              hover:border-brand-300 dark:hover:border-brand-500/30
              transition-all shadow-sm"
          >
            <RiRefreshLine size={15} className={isFetching ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Results info */}
      <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
        <RiFilterLine size={12} />
        <span>
          {filtered.length} of {total} tasks
          {search && ` matching "${search}"`}
          {statusFilter !== "all" && ` · ${activeFilter?.label}`}
        </span>
      </div>

      {/* Task list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <TaskSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[var(--border-default)] flex items-center justify-center mx-auto mb-4">
            <RiListCheck2 size={28} className="text-[var(--text-tertiary)]" />
          </div>
          <p className="text-base font-[700] text-[var(--text-primary)] mb-1">
            {statusFilter !== "all" ? "No tasks found" : "No tasks yet"}
          </p>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            {statusFilter !== "all"
              ? "Try a different filter or create a new task"
              : "Create your first task and let AI agents handle it"
            }
          </p>
          <button onClick={() => setShowNew(true)} className="btn-primary mx-auto">
            <RiAddLine size={15} /> Create Task
          </button>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2.5">
          {filtered.map((task, i) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.3 }}
            >
              <TaskCard task={task} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Pagination */}
      {total > LIMIT && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
            className="btn-secondary text-xs disabled:opacity-40 px-4"
          >
            ← Previous
          </button>
          <span className="text-sm font-[600] text-[var(--text-secondary)]">
            {page + 1} / {Math.ceil(total / LIMIT)}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={(page + 1) * LIMIT >= total}
            className="btn-secondary text-xs disabled:opacity-40 px-4"
          >
            Next →
          </button>
        </div>
      )}

      {showNew && <NewTaskModal onClose={() => setShowNew(false)} />}
    </div>
  );
}
