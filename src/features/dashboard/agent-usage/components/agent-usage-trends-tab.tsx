"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
} from "recharts";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { fetchAgentUsageTrends } from "../hooks/use-api-agent-usage";
import type { AgentUsageTrend } from "../types/agent-usage-types";
import {
  extractErrorMessage,
  formatPageCurrency,
  formatPageNumber,
} from "@/components/layout/pages/dashboard/utils/format-utils";

interface AgentUsageTrendsTabProps {
  startDate: string;
  endDate: string;
  granularity: "day" | "week" | "month";
}

const KPI_CONFIG = [
  { key: "request_count", label: "Total Requests", color: "#818cf8", accent: "text-violet-400" },
  {
    key: "total_cost_usd",
    label: "Total Cost",
    color: "#4ade80",
    accent: "text-emerald-400",
    isCurrency: true,
  },
  { key: "total_tokens", label: "Total Tokens", color: "#fbbf24", accent: "text-amber-400" },
  { key: "unique_users", label: "Unique Users", color: "#22d3ee", accent: "text-cyan-400" },
] as const;

export function AgentUsageTrendsTab({ startDate, endDate, granularity }: AgentUsageTrendsTabProps) {
  const [trends, setTrends] = useState<AgentUsageTrend[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadTrends = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchAgentUsageTrends(startDate, endDate, granularity);
      setTrends(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, "Failed to load trends"));
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, granularity]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  const kpiAggregates = useMemo(() => {
    if (trends.length === 0) return null;
    return {
      request_count: trends.reduce((sum, t) => sum + t.request_count, 0),
      total_cost_usd: trends.reduce((sum, t) => sum + t.total_cost_usd, 0),
      total_tokens: trends.reduce((sum, t) => sum + t.total_tokens, 0),
      unique_users: Math.max(...trends.map((t) => t.unique_users)),
    };
  }, [trends]);

  const avgSuccessRate = useMemo(() => {
    if (trends.length === 0) return 0;
    return trends.reduce((sum, t) => sum + t.success_rate, 0) / trends.length;
  }, [trends]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-border/50 bg-card/50"
            />
          ))}
        </div>
        <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50">
          <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (trends.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50 text-sm text-muted-foreground">
        No usage data for the selected period
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {KPI_CONFIG.map((kpi) => {
          const value = kpiAggregates?.[kpi.key] ?? 0;
          const sparkData = trends.map((t) => ({ v: t[kpi.key] }));

          return (
            <div
              key={kpi.key}
              className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/80 p-5"
            >
              <div className="relative z-10">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {kpi.label}
                </p>
                <p className={`mt-2 text-2xl font-bold tracking-tight ${kpi.accent}`}>
                  {"isCurrency" in kpi && kpi.isCurrency
                    ? formatPageCurrency(value)
                    : formatPageNumber(value)}
                </p>
              </div>
              {/* Sparkline */}
              <div className="absolute inset-x-0 bottom-0 h-10 opacity-15">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <defs>
                      <linearGradient id={`spark-${kpi.key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={kpi.color} stopOpacity={0.4} />
                        <stop offset="100%" stopColor={kpi.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={kpi.color}
                      strokeWidth={1.5}
                      fill={`url(#spark-${kpi.key})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Chart */}
      <div className="rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/80 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Usage Over Time</h3>
          <div className="flex items-center gap-5 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2 rounded-full bg-violet-400" />
              Requests
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2 rounded-full bg-emerald-400" />
              Cost ($)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2 rounded-full bg-amber-400" />
              Tokens (K)
            </span>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trends}>
              <defs>
                <linearGradient id="areaRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818cf8" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="period"
                tick={{ fontSize: 11, fill: "#71717a" }}
                axisLine={{ stroke: "#27272a" }}
                tickLine={false}
                tickFormatter={(v) => {
                  const d = new Date(v);
                  return `${d.getMonth() + 1}/${d.getDate()}`;
                }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11, fill: "#71717a" }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11, fill: "#71717a" }}
                axisLine={false}
                tickLine={false}
                width={40}
                tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelStyle={{ color: "#a1a1aa" }}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="request_count"
                name="Requests"
                stroke="#818cf8"
                strokeWidth={2}
                fill="url(#areaRequests)"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="total_cost_usd"
                name="Cost ($)"
                stroke="#4ade80"
                strokeWidth={2}
                strokeDasharray="5 3"
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="total_tokens"
                name="Tokens"
                stroke="#fbbf24"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                opacity={0.7}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Success Rate Bar */}
        <div className="mt-4 flex items-center gap-3 border-t border-border/30 pt-4">
          <span className="text-xs text-muted-foreground">Avg Success Rate</span>
          <div className="flex-1 overflow-hidden rounded-full bg-muted/50">
            <div
              className="h-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500"
              style={{ width: `${(avgSuccessRate * 100).toFixed(1)}%` }}
            />
          </div>
          <span className="text-sm font-semibold text-emerald-400">
            {(avgSuccessRate * 100).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
