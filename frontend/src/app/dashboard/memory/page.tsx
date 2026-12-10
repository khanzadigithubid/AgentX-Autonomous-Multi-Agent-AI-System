"use client";

import { useQuery } from "@tanstack/react-query";
import { RiBrainLine, RiTimeLine, RiFlashlightLine } from "react-icons/ri";
import { api } from "@/lib/api";
import { TopBar } from "@/components/layout/TopBar";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

export default function MemoryPage() {
  const { data: memories = [], isLoading } = useQuery({
    queryKey: ["memories"],
    queryFn: () => api.get("/memory/").then((r) => r.data).catch(() => []),
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <TopBar title="Memory Management" subtitle="Long-term and short-term agent memory" />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Total Memories", value: memories.length,                                                             icon: RiBrainLine,      color: "text-brand-400"   },
          { label: "Semantic",       value: memories.filter((m: any) => m.memory_type === "semantic").length,            icon: RiFlashlightLine, color: "text-blue-400"    },
          { label: "Episodic",       value: memories.filter((m: any) => m.memory_type === "episodic").length,            icon: RiTimeLine,       color: "text-emerald-400" },
        ].map(({ label, value, icon: Ic, color }) => (
          <div key={label} className="glass-card p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
            <Ic size={18} className={`${color} flex-shrink-0`} />
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">{label}</p>
              <p className="text-lg font-bold text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Memory list */}
      <div className="glass-card p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Stored Memories</h3>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : memories.length === 0 ? (
          <div className="text-center py-12">
            <RiBrainLine size={28} className="text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No memories stored yet.</p>
            <p className="text-xs text-gray-600 mt-1">Memories are created as agents process tasks.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {memories.map((m: any, i: number) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className="bg-white/3 rounded-xl p-3 sm:p-4 border border-white/5"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap sm:flex-nowrap">
                  <p className="text-sm text-gray-200 flex-1 min-w-0">{m.content}</p>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      m.memory_type === "semantic" ? "bg-brand-900/40 text-brand-400" : "bg-emerald-900/40 text-emerald-400"
                    }`}>
                      {m.memory_type}
                    </span>
                    {m.importance !== undefined && (
                      <span className="text-xs text-gray-500">imp: {m.importance.toFixed(2)}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {m.agent_type && <span className="text-xs text-gray-500 capitalize">{m.agent_type}</span>}
                  {m.tags?.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {m.tags.map((tag: string) => (
                        <span key={tag} className="text-xs bg-white/5 text-gray-400 px-1.5 py-0.5 rounded">{tag}</span>
                      ))}
                    </div>
                  )}
                  <span className="text-xs text-gray-600 ml-auto">
                    {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
