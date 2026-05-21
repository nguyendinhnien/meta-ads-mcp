"use client";

import { useCallback, useEffect, useRef } from "react";

import { fetchEventSource } from "@microsoft/fetch-event-source";
import type { DateRange } from "react-day-picker";

import type { DashboardFilters } from "@/lib/hooks/use-api-smart-dashboard";
import { resolveErrorMessage } from "@/lib/agent/error-messages";
import type { UaPerformanceEntityDto } from "@/lib/type-dashboard";
import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";

const INSIGHT_AGENT_ID = "daily_ua_manager";
const TAB_ID_STORAGE_KEY = "globalChat.tabId";

export type InsightStatus = "idle" | "loading" | "success" | "error";

export type InsightCacheEntry = {
  status: Extract<InsightStatus, "success" | "error">;
  content: string;
  error?: string;
  updatedAt: string;
  snapshot: {
    viewType: "ad" | "adset" | "campaign";
    metricPreset: "cpi" | "roas";
    filters: DashboardFilters;
    dateFrom?: string;
    dateTo?: string;
    rowSignature?: string;
  };
};

export type BuildInsightPromptInput = {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
  viewType: "ad" | "adset" | "campaign";
  metricPreset: "cpi" | "roas";
  rows: UaPerformanceEntityDto[];
  topN?: number;
};

export function buildInsightCacheKey(instanceId: string): string {
  return `smart_dashboard_insight_${instanceId}`;
}

function toIsoDate(value: Date | undefined): string {
  if (!value) return "";
  return value.toISOString().slice(0, 10);
}

function extractSseText(payload: unknown): string {
  if (typeof payload === "string") return payload;
  if (Array.isArray(payload)) {
    return payload
      .map((item) => {
        if (!item || typeof item !== "object") return "";
        const text = (item as Record<string, unknown>).text;
        return typeof text === "string" ? text : "";
      })
      .join("");
  }
  return "";
}

function formatMetric(value: unknown): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "-";
  return `${Math.round(value * 100) / 100}`;
}

function buildRowMetricLine(
  row: UaPerformanceEntityDto,
  metricPreset: "cpi" | "roas",
): string {
  if (metricPreset === "cpi") {
    return `spend=${formatMetric(row.spend_cpi)} | cpi=${formatMetric(row.cpi)} | cpm=${formatMetric(row.cpm)} | ctr=${formatMetric(row.ctr)} | cti=${formatMetric(row.cti)}`;
  }
  return `spend=${formatMetric(row.spend_roas)} | cpd=${formatMetric(row.cpd)} | roas1=${formatMetric(row.roas_1)} | roas3=${formatMetric(row.roas_3)} | roas7=${formatMetric(row.roas_7)} | cv7=${formatMetric(row.cv_7)}`;
}

export function buildInsightPrompt(input: BuildInsightPromptInput): string {
  const topN = input.topN ?? 10;
  const rows = input.rows.slice(0, topN);
  const from = toIsoDate(input.dateRange?.from);
  const to = toIsoDate(input.dateRange?.to);
  const rowLines = rows.length
    ? rows
      .map((row, index) => {
        return `${index + 1}. ${row.name || "-"} | status=${row.status || "-"} | ${buildRowMetricLine(row, input.metricPreset)}`;
      })
      .join("\n")
    : "No rows available.";

  return [
    "You are Daily UA Manager. Create concise insight for this Smart Dashboard card.",
    "Scope: cross-workspace scan over every ad account the user can access.",
    `View type: ${input.viewType}`,
    `Metric preset: ${input.metricPreset}`,
    `Filters: game=${input.filters.game || "all"}, geo=${input.filters.geo || "all"}, platform=${input.filters.platform || "all"}`,
    `Date range: ${from || "-"} to ${to || "-"}`,
    `Top ${rows.length} rows:`,
    rowLines,
    "Output requirement: return exactly 5 lines, each line is one key insight.",
    "No headings, no numbering, no extra explanation outside those 5 lines.",
  ].join("\n");
}

export type InsightEventReduceInput = {
  text: string;
  event: Record<string, unknown>;
};

export type InsightEventReduceOutput = {
  text: string;
  done: boolean;
  error?: string;
};

export function reduceInsightEvent(input: InsightEventReduceInput): InsightEventReduceOutput {
  const eventType = typeof input.event.type === "string" ? input.event.type : "";
  if (eventType === "error") {
    const code = typeof input.event.code === "string" ? input.event.code : "";
    const raw = typeof input.event.message === "string" ? input.event.message : "Insight failed";
    const resolved = code ? resolveErrorMessage(code, raw) : { message: raw };
    return { text: input.text, done: true, error: resolved.message };
  }

  if (eventType === "text" || eventType === "assistant_text" || eventType === "stream_delta") {
    const chunk = extractSseText(
      input.event.content ?? input.event.text ?? input.event.output ?? input.event.message,
    ).trim();
    if (!chunk) return { text: input.text, done: false };
    if (input.event.finalized === true) return { text: chunk, done: false };
    if (input.text.length > 0 && chunk.startsWith(input.text)) return { text: chunk, done: false };
    return { text: `${input.text}${chunk}`, done: false };
  }

  if (eventType === "result") {
    const fallback = extractSseText(
      input.event.output ?? input.event.content ?? input.event.text ?? input.event.message,
    ).trim();
    return { text: input.text || fallback, done: true };
  }

  return { text: input.text, done: false };
}

function getOrCreateTabId(): string {
  if (typeof window === "undefined") return "smart-dashboard-tab";
  const cached = window.localStorage.getItem(TAB_ID_STORAGE_KEY);
  if (cached) return cached;
  const generated =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(TAB_ID_STORAGE_KEY, generated);
  return generated;
}

async function registerStreamSession(params: {
  sessionId: string;
  workspaceCode: string;
  adAccountId: string;
  headers: Record<string, string>;
  signal: AbortSignal;
}): Promise<string> {
  const tabId = getOrCreateTabId();
  const response = await fetch(`${generateBaseAgentApiUrl()}/sessions`, {
    method: "POST",
    headers: params.headers,
    body: JSON.stringify({
      session_id: params.sessionId,
      tab_id: tabId,
      ...(params.workspaceCode ? { workspace_code: params.workspaceCode } : {}),
      ...(params.adAccountId ? { ad_account_id: params.adAccountId } : {}),
    }),
    signal: params.signal,
  });
  if (!response.ok) {
    throw new Error(`Insight session register failed (${response.status}).`);
  }
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const sessionId =
    (typeof payload.session_id === "string" && payload.session_id) ||
    (typeof payload.id === "string" && payload.id) ||
    params.sessionId;
  return sessionId;
}

async function runInsightStream(params: {
  workspaceCode: string;
  adAccountId: string;
  prompt: string;
  controller: AbortController;
}): Promise<string> {
  const { signal } = params.controller;
  const accessToken = getAuthToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const seedSessionId = `smart-insight-${Date.now()}`;
  const tabId = getOrCreateTabId();
  const streamSessionId = await registerStreamSession({
    sessionId: seedSessionId,
    workspaceCode: params.workspaceCode,
    adAccountId: params.adAccountId,
    headers,
    signal,
  });

  let latestText = "";
  let done = false;
  let streamError = "";

  const subscribePromise = fetchEventSource(
    `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(streamSessionId)}?tab_id=${encodeURIComponent(tabId)}`,
    {
      method: "GET",
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      signal,
      openWhenHidden: true,
      fetch: globalThis.fetch,
      async onopen(res) {
        if (!res.ok) throw new Error(`Insight stream subscribe failed (${res.status}).`);
      },
      onmessage(message) {
        const data = message.data.trim();
        if (!data) return;
        let event: Record<string, unknown>;
        try {
          event = JSON.parse(data) as Record<string, unknown>;
        } catch {
          return;
        }

        const reduced = reduceInsightEvent({ text: latestText, event });
        latestText = reduced.text;
        if (reduced.error) {
          streamError = reduced.error;
          done = true;
        }
        if (reduced.done) done = true;
        if (done) {
          params.controller.abort();
        }
      },
      onerror(err) {
        if (signal.aborted || done) return;
        throw err;
      },
    },
  );

  const commandResponse = await fetch(
    `${generateBaseAgentApiUrl()}/stream/sessions/${encodeURIComponent(streamSessionId)}/messages?agent=${INSIGHT_AGENT_ID}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        content: params.prompt,
        tab_id: tabId,
        metadata: { streaming_v2: true, source: "smart_dashboard_insight" },
        ...(params.workspaceCode ? { workspace_code: params.workspaceCode } : {}),
        ...(params.adAccountId ? { ad_account_id: params.adAccountId } : {}),
      }),
      signal,
    },
  );

  if (!commandResponse.ok) {
    throw new Error(`Insight command failed (${commandResponse.status}).`);
  }

  try {
    await subscribePromise;
  } catch (error) {
    if (!signal.aborted) throw error;
  }

  if (streamError) throw new Error(streamError);
  const output = latestText.trim();
  if (!output) throw new Error("No insight content returned.");
  return output;
}

export function useCardInsightRuntime() {
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  const abort = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const run = useCallback(
    async (params: { workspaceCode: string; adAccountId: string; prompt: string }) => {
      abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        return await runInsightStream({
          workspaceCode: params.workspaceCode,
          adAccountId: params.adAccountId,
          prompt: params.prompt,
          controller,
        });
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      }
    },
    [abort],
  );

  return { run, abort, isRunning: controllerRef.current != null };
}
