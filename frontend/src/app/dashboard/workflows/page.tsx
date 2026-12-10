"use client";

import { motion } from "framer-motion";
import {
  RiArrowRightLine,
  RiFlashlightLine,
  RiUserLine,
  RiFocus3Line,
  RiSearchEyeLine,
  RiClipboardLine,
  RiCodeSSlashLine,
  RiBarChartLine,
  RiEditLine,
  RiShieldCheckLine,
  RiShareForwardLine,
} from "react-icons/ri";
import { TopBar } from "@/components/layout/TopBar";

const WORKFLOW_NODES = [
  { id: "user",     label: "User Request",   color: "#6b7280", icon: RiUserLine         },
  { id: "manager",  label: "Manager Agent",  color: "#8b5cf6", icon: RiFocus3Line       },
  { id: "research", label: "Research Agent", color: "#3b82f6", icon: RiSearchEyeLine    },
  { id: "planning", label: "Planning Agent", color: "#10b981", icon: RiClipboardLine    },
  { id: "coding",   label: "Coding Agent",   color: "#f59e0b", icon: RiCodeSSlashLine   },
  { id: "data",     label: "Data Agent",     color: "#ec4899", icon: RiBarChartLine     },
  { id: "content",  label: "Content Agent",  color: "#06b6d4", icon: RiEditLine         },
  { id: "qa",       label: "QA Agent",       color: "#84cc16", icon: RiShieldCheckLine  },
  { id: "result",   label: "Final Result",   color: "#6b7280", icon: RiShareForwardLine },
];

const PIPELINES = [
  { name: "Research & Report", description: "Research a topic and generate a comprehensive report.",    agents: ["manager", "research", "content", "qa"],                             color: "#3b82f6" },
  { name: "Code Generation",   description: "Plan and generate production-ready code.",                 agents: ["manager", "planning", "coding", "qa"],                              color: "#f59e0b" },
  { name: "Data Analysis",     description: "Analyze a dataset and produce insights.",                  agents: ["manager", "research", "data_analysis", "content", "qa"],           color: "#ec4899" },
  { name: "Full Pipeline",     description: "Research → plan → code → analyze → report → verify.",     agents: ["manager", "research", "planning", "coding", "data_analysis", "content", "qa"], color: "#8b5cf6" },
];

const AGENT_META: Record<string, { color: string; icon: React.ElementType }> = {
  manager:       { color: "#8b5cf6", icon: RiFocus3Line      },
  research:      { color: "#3b82f6", icon: RiSearchEyeLine   },
  planning:      { color: "#10b981", icon: RiClipboardLine   },
  coding:        { color: "#f59e0b", icon: RiCodeSSlashLine  },
  data_analysis: { color: "#ec4899", icon: RiBarChartLine    },
  content:       { color: "#06b6d4", icon: RiEditLine        },
  qa:            { color: "#84cc16", icon: RiShieldCheckLine },
};

export default function WorkflowsPage() {
  return (
    <div className="p-4 sm:p-6 space-y-6 sm:space-y-8">
      <TopBar title="Workflow Builder" subtitle="Visual representation of multi-agent pipelines" />

      {/* Architecture diagram */}
      <div className="glass-card p-4 sm:p-6">
        <h2 className="text-base font-semibold text-white mb-6">System Architecture Flow</h2>
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center gap-2 justify-start sm:justify-center min-w-max mx-auto px-2">
            {WORKFLOW_NODES.map((node, i) => {
              const Icon = node.icon;
              return (
                <div key={node.id} className="flex items-center gap-2">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.08 }}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shadow-lg"
                      style={{ background: `${node.color}20`, border: `1px solid ${node.color}50` }}
                    >
                      <Icon size={22} style={{ color: node.color }} />
                    </div>
                    <span className="text-xs text-gray-400 text-center w-14 sm:w-16 leading-tight">
                      {node.label}
                    </span>
                  </motion.div>
                  {i < WORKFLOW_NODES.length - 1 && (
                    <RiArrowRightLine size={14} className="text-gray-600 flex-shrink-0 mb-4" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pipelines */}
      <div>
        <h2 className="text-base font-semibold text-white mb-4">Common Workflows</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PIPELINES.map((pipeline, i) => (
            <motion.div
              key={pipeline.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-4 sm:p-5 hover:border-brand-500/30 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-3 gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white">{pipeline.name}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{pipeline.description}</p>
                </div>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${pipeline.color}20` }}
                >
                  <RiFlashlightLine size={14} style={{ color: pipeline.color }} />
                </div>
              </div>

              {/* Agent chain */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {pipeline.agents.map((agent, j) => {
                  const meta = AGENT_META[agent] ?? { color: "#6b7280", icon: RiFlashlightLine };
                  const AgentIcon = meta.icon;
                  return (
                    <div key={agent} className="flex items-center gap-1">
                      <div
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                        style={{ background: `${meta.color}15`, color: meta.color, border: `1px solid ${meta.color}30` }}
                      >
                        <AgentIcon size={12} />
                        <span className="capitalize hidden sm:block">{agent.replace("_", " ")}</span>
                      </div>
                      {j < pipeline.agents.length - 1 && (
                        <RiArrowRightLine size={10} className="text-gray-600" />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-gray-500">{pipeline.agents.length} agents</span>
                <span className="text-xs text-brand-400 group-hover:underline">Use this pipeline →</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="glass-card p-4 sm:p-6">
        <h2 className="text-base font-semibold text-white mb-4">How the Orchestration Works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-400">
          {[
            { step: "1. Manager Analysis",    desc: "The Manager Agent receives your request, determines complexity, and creates a JSON execution plan specifying which agents to invoke and in what order." },
            { step: "2. LangGraph Execution", desc: "LangGraph builds a stateful directed graph. Each node corresponds to an agent. The graph routes execution conditionally based on task type and results." },
            { step: "3. QA Verification",     desc: "The QA Agent runs last, scoring each output on accuracy, completeness, and quality. It approves or flags issues before the final result is returned." },
          ].map(({ step, desc }) => (
            <div key={step} className="bg-white/3 rounded-xl p-4">
              <p className="text-brand-400 font-semibold mb-2 text-sm">{step}</p>
              <p className="leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
