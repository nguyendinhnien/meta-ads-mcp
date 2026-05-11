"use client";

import { useEffect, useState } from "react";
import { generateBaseAgentApiUrl, getAuthToken } from "@/lib/utils";
import type { AgentId } from "@/lib/types/agent-objects";

export interface AgentDetail {
  /** Multi-paragraph system prompt the BE prompt_builder assembles. */
  systemPrompt?: string;
  /** Logic skill ids loaded for this agent — informational only. */
  skills?: string[];
  /** Default presentation skill — e.g. "daily_brief_renderer". */
  presentationSkill?: string;
}

type FetchState =
  | { status: "idle" | "loading"; data: null; error: null }
  | { status: "ready"; data: AgentDetail; error: null }
  | { status: "unavailable"; data: null; error: string }
  | { status: "error"; data: null; error: string };

/**
 * Lazy fetch agent detail (system prompt + skill list) from
 * GET /api/v2/agents/{agent_id}. BE Sprint 7 may not have this
 * endpoint yet — a 404 surfaces as `unavailable` so the UI can show a
 * "chờ BE" placeholder without alarming the operator. Real failures
 * (5xx, network) surface as `error`.
 */
export function useAgentDetail(agentId: AgentId | null): FetchState {
  const [state, setState] = useState<FetchState>({ status: "idle", data: null, error: null });

  useEffect(() => {
    if (!agentId) {
      setState({ status: "idle", data: null, error: null });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: "loading", data: null, error: null });

    (async () => {
      try {
        const accessToken = getAuthToken();
        const headers: Record<string, string> = {};
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
        const res = await fetch(
          `${generateBaseAgentApiUrl()}/agents/${encodeURIComponent(agentId)}`,
          { method: "GET", headers, signal: ctrl.signal },
        );
        if (res.status === 404) {
          setState({
            status: "unavailable",
            data: null,
            error: "BE chưa expose endpoint /api/v2/agents/{id}.",
          });
          return;
        }
        if (!res.ok) {
          setState({
            status: "error",
            data: null,
            error: `Không tải được agent detail (${res.status}).`,
          });
          return;
        }
        const json = (await res.json()) as Record<string, unknown>;
        const detail: AgentDetail = {
          systemPrompt:
            typeof json.system_prompt === "string" ? json.system_prompt : undefined,
          skills: Array.isArray(json.skills)
            ? json.skills.filter((s): s is string => typeof s === "string")
            : undefined,
          presentationSkill:
            typeof json.presentation_skill === "string" ? json.presentation_skill : undefined,
        };
        setState({ status: "ready", data: detail, error: null });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setState({
          status: "error",
          data: null,
          error: (err as Error).message ?? "Network error",
        });
      }
    })();

    return () => ctrl.abort();
  }, [agentId]);

  return state;
}
