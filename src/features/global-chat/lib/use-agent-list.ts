"use client";

import { useCallback, useEffect, useState } from "react";

import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import {
  isBuiltinAgentId,
  type AgentCategory,
  type AgentDescriptor,
  type AgentNeedField,
} from "@/lib/types/agent-objects";

import { AGENT_CATALOG } from "./agent-catalog";

export type AgentListSource = "static" | "remote";

export interface AgentListState {
  agents: readonly AgentDescriptor[];
  loading: boolean;
  source: AgentListSource;
  error: string | null;
  reload: () => void;
}

/**
 * GET /api/v2/agents → list agents. BE may not have shipped this yet
 * (Sprint 7 follow-up), so we transparently fall back to the static
 * AGENT_CATALOG on 404. Other failures surface via `error` while
 * still showing the static catalog so the UI never empties out.
 */
export function useAgentList(): AgentListState {
  const [agents, setAgents] = useState<readonly AgentDescriptor[]>(AGENT_CATALOG);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<AgentListSource>("static");
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const accessToken = getAuthToken();
        const headers: Record<string, string> = {};
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
        const res = await fetch(`${generateBaseAgentApiUrl()}/agents`, {
          method: "GET",
          headers,
          signal: ctrl.signal,
        });
        if (res.status === 404) {
          if (!ctrl.signal.aborted) {
            setAgents(AGENT_CATALOG);
            setSource("static");
          }
          return;
        }
        if (!res.ok) throw new Error(`Failed to load agents (${res.status}).`);
        const json = await res.json();
        const list = Array.isArray(json) ? json : json?.agents;
        if (!Array.isArray(list)) throw new Error("Invalid agent list shape.");
        if (!ctrl.signal.aborted) {
          setAgents(list.map(normalizeAgent));
          setSource("remote");
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError((err as Error).message ?? "Network error");
        setAgents(AGENT_CATALOG);
        setSource("static");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();

    return () => ctrl.abort();
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { agents, loading, source, error, reload };
}

/**
 * Loose normalizer — BE shape is provisional. Falls back to the
 * matching built-in catalog entry's metadata for unspecified fields
 * so a half-populated server response still renders nicely.
 */
function normalizeAgent(raw: Record<string, unknown>): AgentDescriptor {
  const id = String(raw.id ?? raw.agent_id ?? "");
  const builtin = AGENT_CATALOG.find((a) => a.id === id);
  const display =
    (typeof raw.display_name === "string" && raw.display_name) ||
    (typeof raw.displayName === "string" && raw.displayName) ||
    (typeof raw.name === "string" && raw.name) ||
    builtin?.displayName ||
    id;
  const purpose =
    (typeof raw.purpose === "string" && raw.purpose) ||
    (typeof raw.description === "string" && raw.description) ||
    builtin?.purpose ||
    "";
  const goodFor = Array.isArray(raw.good_for ?? raw.goodFor)
    ? ((raw.good_for ?? raw.goodFor) as string[]).filter((s) => typeof s === "string")
    : (builtin?.goodFor ?? []);
  const needs = Array.isArray(raw.needs)
    ? (raw.needs as AgentNeedField[]).filter((s) => typeof s === "string")
    : (builtin?.needs ?? []);
  const category =
    (typeof raw.category === "string" ? (raw.category as AgentCategory) : null) ??
    builtin?.category ??
    "General";
  return {
    id,
    displayName: display,
    purpose,
    goodFor,
    needs,
    boundary:
      (typeof raw.boundary === "string" && raw.boundary) ||
      builtin?.boundary ||
      "",
    primaryCta:
      (typeof raw.primary_cta === "string" && raw.primary_cta) ||
      (typeof raw.primaryCta === "string" && raw.primaryCta) ||
      builtin?.primaryCta ||
      "",
    category,
    schedulable: Boolean(raw.schedulable ?? builtin?.schedulable ?? false),
    isCustom: typeof raw.is_custom === "boolean" ? raw.is_custom : !isBuiltinAgentId(id),
    systemPrompt: typeof raw.system_prompt === "string" ? raw.system_prompt : undefined,
    createdAt: typeof raw.created_at === "string" ? raw.created_at : undefined,
    updatedAt: typeof raw.updated_at === "string" ? raw.updated_at : undefined,
  };
}
