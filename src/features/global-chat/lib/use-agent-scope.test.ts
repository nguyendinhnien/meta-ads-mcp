import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAgentScope, reconcile, STORAGE_KEY } from "./use-agent-scope";
import { DEFAULT_AGENT_SCOPE, type AgentScope } from "@/lib/types/agent-objects";

describe("useAgentScope", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("returns DEFAULT_AGENT_SCOPE when localStorage is empty", () => {
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope).toEqual(DEFAULT_AGENT_SCOPE);
  });

  it("setActiveAgent persists to localStorage", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setActiveAgent("daily_ua_manager"));
    expect(result.current.scope.activeAgentId).toBe("daily_ua_manager");
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(stored.activeAgentId).toBe("daily_ua_manager");
  });

  it("clearAgent resets activeAgentId to generalist", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setActiveAgent("budget_autopilot"));
    act(() => result.current.clearAgent());
    expect(result.current.scope.activeAgentId).toBe("generalist");
  });

  it("setScope({workspaceCode}) cascades clear of game/account/campaign", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      workspaceCode: "old_ws",
      gameSlug: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ workspaceCode: "new_ws" }));
    expect(result.current.scope).toMatchObject({
      workspaceCode: "new_ws",
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("setScope({workspaceCode: null}) cascades clear of children", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      workspaceCode: "ws",
      gameSlug: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ workspaceCode: null }));
    expect(result.current.scope).toMatchObject({
      workspaceCode: null,
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("setScope({adAccountIds: []}) cascades clear of campaignIds", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ adAccountIds: [] }));
    expect(result.current.scope.campaignIds).toEqual([]);
  });

  it("setScope({gameSlug: null}) does NOT cascade", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      gameSlug: "g1",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ gameSlug: null }));
    expect(result.current.scope.adAccountIds).toEqual(["act_1"]);
    expect(result.current.scope.campaignIds).toEqual(["cmp_1"]);
  });

  it("preserves explicit child fields in the same patch (no overwrite)", () => {
    const { result } = renderHook(() => useAgentScope());
    act(() => result.current.setScope({
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    }));
    act(() => result.current.setScope({ adAccountIds: ["act_2"], campaignIds: ["cmp_keep"] }));
    expect(result.current.scope.campaignIds).toEqual(["cmp_keep"]);
  });

  it("corrupt localStorage payload silently resets to DEFAULT", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope).toEqual(DEFAULT_AGENT_SCOPE);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("preserves arbitrary agentId so BE custom agents survive reload", () => {
    // Post Sprint 7 follow-up 2026-05-10: AgentId widened to plain string
    // to support BE-managed custom agents. Catalog-level reset (when the
    // saved id is no longer present in keys.apps / GET /api/v2/agents)
    // happens in AgentManagementPage / ChatShell — NOT in this hook.
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_AGENT_SCOPE, activeAgentId: "custom_agent_42" }),
    );
    const { result } = renderHook(() => useAgentScope());
    expect(result.current.scope.activeAgentId).toBe("custom_agent_42");
  });
});

describe("reconcile", () => {
  const baseWs = {
    workspaceCode: "ws_a",
    gameSlugs: ["pusoy", "tongits"],
    manageAdAccounts: [
      { id: "act_1", name: "Meta BRL", type: "facebook" as const },
      { id: "act_2", name: "Google BR", type: "google" as const },
    ],
  };

  it("preserves game slug even if not in workspace.gameSlugs (workspace-independent)", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      gameSlug: "removed_game",
      adAccountIds: ["act_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired.gameSlug).toBe("removed_game");
    expect(repaired.adAccountIds).toEqual(["act_1"]);
  });

  it("removes adAccountIds not in workspace.manageAdAccounts and clears campaignIds", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      adAccountIds: ["act_unknown"],
      campaignIds: ["cmp_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired.adAccountIds).toEqual([]);
    expect(repaired.campaignIds).toEqual([]);
  });

  it("preserves valid fields untouched", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_a",
      gameSlug: "pusoy",
      adAccountIds: ["act_1"],
      campaignIds: ["cmp_1"],
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired).toEqual(scope);
  });

  it("returns scope unchanged when workspaceCode mismatches (different tab)", () => {
    const scope: AgentScope = {
      ...DEFAULT_AGENT_SCOPE,
      workspaceCode: "ws_b",
      gameSlug: "removed_game",
    };
    const repaired = reconcile(scope, baseWs);
    expect(repaired).toEqual(scope);
  });
});
