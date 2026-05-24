"use client";

import type { AnalyzerCampaignSuggestion, DashboardFilters } from "@/lib/hooks/use-api-smart-dashboard";

export type InsightStatus = "idle" | "loading" | "success" | "error";

export type InsightCacheEntry = {
  status: Extract<InsightStatus, "success" | "error">;
  content: string;
  suggestions?: AnalyzerCampaignSuggestion[];
  error?: string;
  updatedAt: string;
  snapshot: {
    viewType: "ad" | "adset" | "campaign";
    metricPreset: "cpi" | "roas";
    filters: DashboardFilters;
    dateFrom?: string;
    dateTo?: string;
  };
};

export function buildInsightCacheKey(instanceId: string): string {
  return `smart_dashboard_insight_${instanceId}`;
}
