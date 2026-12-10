"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RiCloseLine, RiFlashlightLine, RiLoader4Line, RiInformationLine } from "react-icons/ri";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksApi, extractErrorMessage } from "@/lib/api";
import toast from "react-hot-toast";

const PRIORITIES = [
  { value: "low",      label: "Low",      color: "bg-emerald-500" },
  { value: "medium",   label: "Medium",   color: "bg-amber-500"   },
  { value: "high",     label: "High",     color: "bg-orange-500"  },
  { value: "critical", label: "Critical", color: "bg-red-500"     },
];

const EXAMPLES = [
  "Research the latest advancements in quantum computing",
  "Write a Python REST API with FastAPI and SQLAlchemy",
  "Analyze market trends for electric vehicles in 2024",
  "Create a comprehensive business plan for a SaaS startup",
  "Explain transformer architecture with code examples",
];

export function NewTaskModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle]       = useState("");
  const [desc, setDesc]         = useState("");
  const [priority, setPriority] = useState("medium");
  const qc = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => {
      toast.success("Task launched! Agents are working on it.");
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      onClose();
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 5) { toast.error("Title must be at least 5 characters."); return; }
    mutate({ title: title.trim(), description: desc.trim() || undefined, priority });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0,  scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ duration: 0.25, ease: [0.4,0,0.2,1] }}
          className="relative w-full sm:max-w-xl bg-[var(--surface-raised)] border border-[var(--border-default)]
            rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-default)]
            bg-gradient-to-r from-brand-600/5 to-transparent">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-900/30 border border-brand-200 dark:border-brand-500/30 flex items-center justify-center">
                <RiFlashlightLine size={18} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h2 className="text-base font-[700] text-[var(--text-primary)] leading-tight">New AI Task</h2>
                <p className="text-xs text-[var(--text-tertiary)] font-[400]">Agents will plan and execute autonomously</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)]
                hover:text-[var(--text-primary)] hover:bg-[var(--border-default)] transition-all"
            >
              <RiCloseLine size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Task Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Describe what you want the AI agents to accomplish…"
                rows={3}
                className="input-field resize-none"
                required
              />
              <p className="text-xs text-[var(--text-tertiary)] mt-1.5 flex items-center gap-1">
                <RiInformationLine size={11} />
                Be specific for better results — include context, format, or constraints
              </p>
            </div>

            {/* Additional context */}
            <div>
              <label className="block text-xs font-[600] text-[var(--text-secondary)] mb-1.5 uppercase tracking-wide">
                Additional Context <span className="text-[var(--text-tertiary)] normal-case font-[400]">(optional)</span>
              </label>
              <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Extra requirements, format preferences, or constraints…"
                rows={2}
                className="input-field resize-none"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-[600] text-[var(--text-secondary)] mb-2 uppercase tracking-wide">Priority</label>
              <div className="grid grid-cols-4 gap-2">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`py-2 rounded-xl text-xs font-[600] border-2 transition-all ${
                      priority === p.value
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300"
                        : "border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span className={`inline-block w-2 h-2 rounded-full ${p.color} mr-1.5`} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Examples */}
            <div>
              <p className="text-xs font-[600] text-[var(--text-tertiary)] mb-2 uppercase tracking-wide">Example tasks</p>
              <div className="space-y-1 max-h-28 overflow-y-auto no-scrollbar">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setTitle(ex)}
                    className="w-full text-left text-xs text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400
                      py-1.5 px-2.5 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-all truncate font-[400]"
                  >
                    → {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-[var(--border-default)]">
              <button type="button" onClick={onClose} className="flex-1 btn-secondary py-2.5">
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || title.trim().length < 5}
                className="flex-1 btn-primary py-2.5"
              >
                {isPending
                  ? <><RiLoader4Line size={15} className="animate-spin" /> Launching…</>
                  : <><RiFlashlightLine size={15} /> Launch Task</>
                }
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
