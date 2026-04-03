"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { fetchAgentUsageTools } from "../hooks/use-api-agent-usage";
import type { AgentUsageTool } from "../types/agent-usage-types";
import { extractErrorMessage } from "@/components/layout/pages/dashboard/utils/format-utils";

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

  const totalSessions = useMemo(
    () => tools.reduce((sum, t) => sum + t.session_count, 0),
    [tools],
  );

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50">
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50 text-sm text-muted-foreground">
        No tool usage data for the selected period
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Left: Horizontal Bar Chart */}
      <div className="rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/80 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-foreground">Tool Usage Distribution</h3>
          <p className="text-xs text-muted-foreground">Sessions using each tool</p>
        </div>

        <div className="h-[320px]">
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
                  <Cell
                    key={index}
                    fill={BAR_COLORS[index % BAR_COLORS.length][0]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Right: Donut + Table */}
      <div className="rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/80 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-foreground">Tool Breakdown</h3>
          <p className="text-xs text-muted-foreground">Ranked by session count</p>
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
                  <Cell
                    key={index}
                    fill={BAR_COLORS[index % BAR_COLORS.length][0]}
                  />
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
            <span className="text-2xl font-bold text-foreground">{tools.length}</span>
            <span className="text-[10px] text-muted-foreground">tools used</span>
          </div>
        </div>

        {/* Ranked Table */}
        <div className="space-y-0">
          <div className="grid grid-cols-[32px_1fr_64px_64px] gap-2 border-b border-border/30 px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <span>#</span>
            <span>Tool</span>
            <span className="text-right">Sessions</span>
            <span className="text-right">Share</span>
          </div>
          {tools.map((tool, index) => (
            <div
              key={tool.tool_name}
              className="grid grid-cols-[32px_1fr_64px_64px] items-center gap-2 border-b border-border/20 px-2 py-2.5 text-sm transition-colors hover:bg-muted/20"
            >
              <span className="text-xs font-semibold text-muted-foreground">{index + 1}</span>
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
                <span className="truncate font-medium text-foreground/90">{tool.tool_name}</span>
              </div>
              <span className="text-right tabular-nums text-muted-foreground">
                {tool.session_count}
              </span>
              <span className="text-right text-xs tabular-nums text-muted-foreground/60">
                {totalSessions > 0
                  ? ((tool.session_count / totalSessions) * 100).toFixed(1)
                  : "0"}
                %
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
