"use client";

import { useQuery } from "@tanstack/react-query";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { analyticsApi } from "@/lib/api";

const AGENT_COLORS: Record<string, string> = {
  manager:       "#8b5cf6",
  research:      "#3b82f6",
  planning:      "#10b981",
  coding:        "#f59e0b",
  data_analysis: "#ec4899",
  content:       "#06b6d4",
  qa:            "#84cc16",
};

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const { name, value } = payload[0];
  return (
    <div className="bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-xs">
      <p className="text-white font-medium">{name}</p>
      <p className="text-gray-400">{value} uses</p>
    </div>
  );
};

export function AgentUsageChart() {
  const { data: usage = [], isLoading } = useQuery({
    queryKey: ["agent-usage"],
    queryFn: analyticsApi.agentUsage,
    refetchInterval: 60_000,
  });

  if (isLoading) {
    return (
      <div className="h-48 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!usage.length) {
    return (
      <div className="h-48 flex items-center justify-center text-gray-500 text-sm">
        No agent data yet.
      </div>
    );
  }

  const data = usage.map((u: any) => ({
    name: u.agent_type.replace("_", " "),
    value: u.usage_count,
    color: AGENT_COLORS[u.agent_type] ?? "#6b7280",
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="45%"
          innerRadius={45}
          outerRadius={70}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry: any, i: number) => (
            <Cell key={i} fill={entry.color} stroke="transparent" />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => <span style={{ color: "#9ca3af", fontSize: 11 }}>{value}</span>}
          iconSize={8}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
