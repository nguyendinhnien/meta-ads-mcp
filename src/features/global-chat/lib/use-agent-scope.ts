"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_AGENT_SCOPE,
  type AgentId,
  type AgentScope,
} from "@/lib/types/agent-objects";

export const STORAGE_KEY = "globalChat.agentScope";
const CHANGE_EVENT = "globalChat.agentScope:change";

// `activeAgentId` is now a free-form string (post-CRUD widening 2026-
// 05-10) so users can pick BE-managed custom agents alongside the four
// built-ins. We accept any non-empty string here and let
// AgentManagementPage / ChatShell reset to "generalist" if the catalog
// no longer contains the saved id (defensive).
function isValidAgentScope(value: unknown): value is AgentScope {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.activeAgentId !== "string" || v.activeAgentId.length === 0) return false;
  if (v.workspaceCode !== null && typeof v.workspaceCode !== "string") return false;
  if (v.gameSlug !== null && typeof v.gameSlug !== "string") return false;
  if (!Array.isArray(v.adAccountIds)) return false;
  if (!Array.isArray(v.campaignIds)) return false;
  if (!v.metricWindow || typeof v.metricWindow !== "object") return false;
  return true;
}

function readStored(): AgentScope {
  if (typeof window === "undefined") return DEFAULT_AGENT_SCOPE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AGENT_SCOPE;
    const parsed = JSON.parse(raw);
    if (!isValidAgentScope(parsed)) {
      console.warn("[useAgentScope] invalid stored scope, resetting");
      return DEFAULT_AGENT_SCOPE;
    }
    return parsed;
  } catch (err) {
    console.warn("[useAgentScope] parse failed", err);
    return DEFAULT_AGENT_SCOPE;
  }
}

function writeStored(scope: AgentScope): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(scope));
  // Defer the cross-instance broadcast so listeners don't get a
  // setState pulse while another component is still rendering — React
  // would warn "Cannot update a component while rendering a different
  // component" if this fired synchronously inside the state updater.
  queueMicrotask(() => {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  });
}

/**
 * Cascade-clear policy when patching scope (PRD-02 §UX Requirements):
 * - workspaceCode change → clear gameSlug/adAccountIds/campaignIds.
 * - adAccountIds change → clear campaignIds.
 * - gameSlug change → no cascade (game is a label filter, not a parent).
 */
function applyCascade(prev: AgentScope, patch: Partial<AgentScope>): AgentScope {
  const next: AgentScope = { ...prev, ...patch };
  if ("workspaceCode" in patch && patch.workspaceCode !== prev.workspaceCode) {
    if (!("gameSlug" in patch)) next.gameSlug = null;
    if (!("adAccountIds" in patch)) next.adAccountIds = [];
    if (!("campaignIds" in patch)) next.campaignIds = [];
  }
  if ("adAccountIds" in patch) {
    const before = prev.adAccountIds.join(",");
    const after = (patch.adAccountIds ?? []).join(",");
    if (before !== after && !("campaignIds" in patch)) next.campaignIds = [];
  }
  return next;
}

export interface WorkspacePermissionView {
  workspaceCode: string;
  /**
   * App slugs the workspace is allowed to operate on. Caller resolves
   * `keys.workspace.manageGames` (numeric application_ids) into slugs
   * via `keys.apps` before passing this view in.
   */
  gameSlugs: string[];
  manageAdAccounts: Array<{ id: string; name: string; type: "facebook" | "google" }>;
}

/**
 * Repairs an AgentScope against a workspace permission snapshot. Only
 * fires when the saved workspaceCode matches the current workspace —
 * cross-tab/cross-workspace scopes are returned untouched so the user
 * can navigate back without losing state.
 */
export function reconcile(
  scope: AgentScope,
  workspace: WorkspacePermissionView,
): AgentScope {
  if (scope.workspaceCode !== workspace.workspaceCode) return scope;
  const validGame = scope.gameSlug == null || workspace.gameSlugs.includes(scope.gameSlug);
  const validAccounts = scope.adAccountIds.every((id) =>
    workspace.manageAdAccounts.some((a) => a.id === id),
  );
  if (validGame && validAccounts) return scope;
  return {
    ...scope,
    gameSlug: validGame ? scope.gameSlug : null,
    adAccountIds: validAccounts ? scope.adAccountIds : [],
    campaignIds: validAccounts ? scope.campaignIds : [],
  };
}

export function useAgentScope() {
  const [scope, setScopeState] = useState<AgentScope>(DEFAULT_AGENT_SCOPE);

  useEffect(() => {
    setScopeState(readStored());
    const sync = () => setScopeState(readStored());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, []);

  const setActiveAgent = useCallback((id: AgentId) => {
    setScopeState((prev) => {
      const next = { ...prev, activeAgentId: id };
      writeStored(next);
      return next;
    });
  }, []);

  const setScope = useCallback((patch: Partial<AgentScope>) => {
    setScopeState((prev) => {
      const next = applyCascade(prev, patch);
      writeStored(next);
      return next;
    });
  }, []);

  const clearAgent = useCallback(() => {
    setActiveAgent("generalist");
  }, [setActiveAgent]);

  return { scope, setActiveAgent, setScope, clearAgent };
}
