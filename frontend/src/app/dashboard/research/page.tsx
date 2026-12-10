"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RiSearchLine, RiLoader4Line, RiExternalLinkLine,
  RiLightbulbLine, RiSparklingLine,
} from "react-icons/ri";
import { tasksApi, extractErrorMessage } from "@/lib/api";
import { TopBar } from "@/components/layout/TopBar";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";

const TEMPLATES = [
  "Latest breakthroughs in large language models 2024",
  "How do autonomous AI agents work?",
  "Compare transformer vs mamba architecture",
  "Best practices for RAG systems",
  "Future of multi-agent AI systems",
];

export default function ResearchPage() {
  const [query, setQuery]     = useState("");
  const [result, setResult]   = useState<string | null>(null);
  const [taskId, setTaskId]   = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const qc = useQueryClient();

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    setProgress(0);

    try {
      const task = await tasksApi.create({
        title: query.trim(),
        description: "Research-focused task. Prioritize the Research Agent and use web search.",
        priority: "high",
      });
      setTaskId(task.id);
      toast.success("Research started!");
      qc.invalidateQueries({ queryKey: ["tasks"] });

      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        setProgress(Math.min(90, attempts * 2));
        try {
          const updated = await tasksApi.get(task.id);
          if (updated.status === "completed" && updated.final_result) {
            setResult(updated.final_result);
            setProgress(100);
            clearInterval(poll);
            setLoading(false);
          } else if (updated.status === "failed") {
            setResult(`**Error:** ${updated.error_message ?? "Unknown error"}`);
            clearInterval(poll);
            setLoading(false);
          } else if (attempts > 60) {
            clearInterval(poll);
            setLoading(false);
            toast.error("Timed out. Try again.");
          }
        } catch {
          clearInterval(poll);
          setLoading(false);
        }
      }, 3000);
    } catch (err) {
      toast.error(extractErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 page-enter max-w-5xl mx-auto">
      <TopBar title="Research Workspace" subtitle="AI-powered web research with real-time results" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-[800] text-[var(--text-primary)] tracking-tight">
            Research
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Ask anything — agents search the web and synthesize a detailed report
          </p>
        </div>
        {result && (
          <span className="inline-flex items-center gap-1.5 text-xs font-[600] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
            <RiSparklingLine size={13} /> Research complete
          </span>
        )}
      </div>

      {/* Search box */}
      <div className="glass-card p-5 sm:p-6">
        <label className="block text-xs font-[600] text-[var(--text-secondary)] mb-2 uppercase tracking-wide">
          Research Query
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <RiSearchLine size={16} className="absolute left-3.5 top-3.5 text-[var(--text-tertiary)]" />
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSearch(); }}}
              placeholder="Enter a research topic or question…"
              rows={2}
              className="input-field pl-10 resize-none"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="btn-primary sm:self-start flex-shrink-0 py-3 px-6"
          >
            {loading
              ? <><RiLoader4Line size={16} className="animate-spin" /> Researching…</>
              : <><RiSearchLine size={16} /> Research</>
            }
          </button>
        </div>

        {/* Progress bar */}
        {loading && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-[var(--text-tertiary)] font-[500]">Analyzing and searching…</span>
              <span className="text-xs font-[600] text-brand-600 dark:text-brand-400">{progress}%</span>
            </div>
            <div className="h-1.5 bg-[var(--border-default)] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full"
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}

        {/* Quick templates */}
        <div className="mt-4 pt-4 border-t border-[var(--border-default)]">
          <div className="flex items-center gap-2 mb-2.5">
            <RiLightbulbLine size={13} className="text-[var(--text-tertiary)]" />
            <span className="text-xs font-[600] text-[var(--text-tertiary)] uppercase tracking-wide">Quick templates</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button
                key={t}
                onClick={() => setQuery(t)}
                className="text-xs text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400
                  bg-[var(--surface-base)] hover:bg-brand-50 dark:hover:bg-brand-900/20
                  border border-[var(--border-default)] hover:border-brand-300 dark:hover:border-brand-500/40
                  px-3 py-1.5 rounded-lg transition-all font-[500]"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 flex items-center gap-5"
        >
          <div className="relative w-12 h-12 flex-shrink-0">
            <div className="absolute inset-0 rounded-full border-2 border-brand-500/30 border-t-brand-500 animate-spin" />
            <div className="absolute inset-2 rounded-full border border-brand-400/20 border-t-brand-400 animate-spin" style={{ animationDelay: "150ms", animationDirection: "reverse" }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <RiSearchLine size={14} className="text-brand-500" />
            </div>
          </div>
          <div>
            <p className="text-sm font-[700] text-[var(--text-primary)]">Research Agent is working…</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 font-[400]">
              Searching the web, analyzing sources, and synthesizing findings
            </p>
          </div>
        </motion.div>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="glass-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-[var(--border-default)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-900/30 border border-brand-200 dark:border-brand-500/30 flex items-center justify-center">
                  <RiSparklingLine size={15} className="text-brand-600 dark:text-brand-400" />
                </div>
                <div>
                  <p className="text-sm font-[700] text-[var(--text-primary)]">Research Report</p>
                  <p className="text-xs text-[var(--text-tertiary)] font-[400]">Generated by AI agents</p>
                </div>
              </div>
              {taskId && (
                <a
                  href={`/dashboard/tasks/${taskId}`}
                  className="flex items-center gap-1.5 text-xs font-[600] text-brand-600 dark:text-brand-400 hover:underline"
                >
                  View task <RiExternalLinkLine size={12} />
                </a>
              )}
            </div>
            <div className="prose-agentx">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
