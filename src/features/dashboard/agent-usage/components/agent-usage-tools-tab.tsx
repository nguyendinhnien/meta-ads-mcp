"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Loader2Icon } from "lucide-react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { extractErrorMessage } from "@/components/layout/pages/dashboard/utils/format-utils";

import { fetchAgentUsageTools } from "../hooks/use-api-agent-usage";
import type { AgentUsageTool } from "../types/agent-usage-types";

interface AgentUsageToolsTabProps {
  startDate: string;
  endDate: string;
}

const BAR_COLORS = [
  ["#6366f1", "#818cf8"],
  ["#8b5cf6", "#a78bfa"],
  ["#3b82f6", "#60a5fa"],
  ["#06b6d4", "#22d3ee"],
  ["#22c55e", "#4ade80"],
  ["#f59e0b", "#fbbf24"],
  ["#ef4444", "#f87171"],
  ["#ec4899", "#f472b6"],
];

export function AgentUsageToolsTab({ startDate, endDate }: AgentUsageToolsTabProps) {
  const [tools, setTools] = useState<AgentUsageTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadTools = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchAgentUsageTools(startDate, endDate);
      setTools(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, "Failed to load tools"));
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadTools();
  }, [loadTools]);

  const totalSessions = useMemo(() => tools.reduce((sum, t) => sum + t.session_count, 0), [tools]);

  if (isLoading) {
    return (
      <div className="border-border/50 bg-card/50 flex h-64 items-center justify-center rounded-xl border">
        <Loader2Icon className="text-muted-foreground size-5 animate-spin" />
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="border-border/50 bg-card/50 text-muted-foreground flex h-64 items-center justify-center rounded-xl border text-sm">
        No tool usage data for the selected period
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Left: Horizontal Bar Chart */}
      <div className="border-border/50 from-card to-card/80 rounded-xl border bg-linear-to-br p-5">
        <div className="mb-4">
          <h3 className="text-foreground text-sm font-semibold">Tool Usage Distribution</h3>
          <p className="text-muted-foreground text-xs">Sessions using each tool</p>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tools} layout="vertical" margin={{ left: 8, right: 40 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="tool_name"
                tick={{ fontSize: 12, fill: "#e4e4e7" }}
                axisLine={false}
                tickLine={false}
                width={120}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number) => [value, "Sessions"]}
              />
              <Bar dataKey="session_count" radius={[0, 6, 6, 0]} barSize={24}>
                {tools.map((_, index) => (
                  <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length][0]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Right: Donut + Table */}
      <div className="border-border/50 from-card to-card/80 rounded-xl border bg-linear-to-br p-5">
        <div className="mb-4">
          <h3 className="text-foreground text-sm font-semibold">Tool Breakdown</h3>
          <p className="text-muted-foreground text-xs">Ranked by session count</p>
        </div>

        {/* Donut Chart */}
        <div className="relative mx-auto mb-6 h-44 w-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={tools}
                dataKey="session_count"
                nameKey="tool_name"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                strokeWidth={2}
                stroke="#09090b"
              >
                {tools.map((_, index) => (
                  <Cell key={index} fill={BAR_COLORS[index % BAR_COLORS.length][0]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-foreground text-2xl font-bold">{tools.length}</span>
            <span className="text-muted-foreground text-[10px]">tools used</span>
          </div>
        </div>

        {/* Ranked Table */}
        <div className="space-y-0">
          <div className="border-border/30 text-muted-foreground grid grid-cols-[32px_1fr_64px_64px] gap-2 border-b px-2 pb-2 text-[11px] font-semibold tracking-wider uppercase">
            <span>#</span>
            <span>Tool</span>
            <span className="text-right">Sessions</span>
            <span className="text-right">Share</span>
          </div>
          {tools.map((tool, index) => (
            <div
              key={tool.tool_name}
              className="border-border/20 hover:bg-muted/20 grid grid-cols-[32px_1fr_64px_64px] items-center gap-2 border-b px-2 py-2.5 text-sm transition-colors"
            >
              <span className="text-muted-foreground text-xs font-semibold">{index + 1}</span>
              <div className="flex items-center gap-2">
                <div
                  className="flex size-6 shrink-0 items-center justify-center rounded text-xs font-semibold"
                  style={{
                    backgroundColor: `${BAR_COLORS[index % BAR_COLORS.length][0]}20`,
                    color: BAR_COLORS[index % BAR_COLORS.length][1],
                  }}
                >
                  {tool.tool_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-foreground/90 truncate font-medium">{tool.tool_name}</span>
              </div>
              <span className="text-muted-foreground text-right tabular-nums">{tool.session_count}</span>
              <span className="text-muted-foreground/60 text-right text-xs tabular-nums">
                {totalSessions > 0 ? ((tool.session_count / totalSessions) * 100).toFixed(1) : "0"}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
