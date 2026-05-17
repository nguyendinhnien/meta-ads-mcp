import { describe, it, expect } from "vitest";
import type { CrossWorkspaceScope, GameConfig } from "@/lib/types";
import { resolveScope } from "./scope-resolver";

function makeScope(overrides: Partial<CrossWorkspaceScope> = {}): CrossWorkspaceScope {
  return {
    scope_version: "v2",
    active: { workspace_code: "WS_A", ad_account_id: "ACT_A1" },
    ad_account_to_workspaces: {
      ACT_A1: ["WS_A"],
      ACT_A2: ["WS_A"],
      ACT_B1: ["WS_B"],
    },
    workspace_to_ad_accounts: { WS_A: ["ACT_A1", "ACT_A2"], WS_B: ["ACT_B1"] },
    jwt_workspaces: [],
    jwt_ad_accounts: [],
    games: [
      { game_id: "g_shared", app_name: "shared.app", scope: "active" },
      { game_id: "g_a", app_name: "a.app", scope: "cross_jwt", workspace_code: "WS_A" },
      { game_id: "g_b", app_name: "b.app", scope: "cross_jwt", workspace_code: "WS_B" },
    ],
    fallback_used: false,
    generated_at: "2026-05-14T00:00:00.000Z",
    ...overrides,
  };
}

const legacyGames: GameConfig[] = [
  { appNameID: "g_a", appName: "a.app", files: [], introduction: "" },
  { appNameID: "g_legacy_only", appName: "legacy.app", files: [], introduction: "" },
];

describe("resolveScope", () => {
  it("returns null when crossScope is undefined", () => {
    expect(resolveScope(undefined, {})).toBeNull();
  });

  it("returns active pair when hint is empty", () => {
    const result = resolveScope(makeScope(), {});
    expect(result).toEqual({
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      fallback_used: false,
      fallback_fields: [],
    });
  });

  it("returns hint as-is when fully valid", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
    });
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
      fallback_used: false,
      fallback_fields: [],
    });
  });

  it("fills ad_account from workspace when hint omits it", () => {
    const result = resolveScope(makeScope(), { workspace_code: "WS_B" });
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
      fallback_used: true,
      fallback_fields: ["ad_account"],
    });
  });

  it("falls back to workspace's first ad_account when hint ad mismatches", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_A",
      ad_account_id: "ACT_B1",
    });
    expect(result).toEqual({
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      fallback_used: true,
      fallback_fields: ["ad_account"],
    });
  });

  it("falls back to active when hint workspace is unknown", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_UNKNOWN",
      ad_account_id: "ACT_A1",
    });
    expect(result).toEqual({
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      fallback_used: true,
      fallback_fields: ["workspace", "ad_account"],
    });
  });

  it("resolves workspace from game_id when game is scoped to one workspace", () => {
    const result = resolveScope(makeScope(), { game_id: "g_b" });
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
      game_id: "g_b",
      game_slug: "b.app",
      fallback_used: true,
      fallback_fields: ["ad_account"],
    });
  });

  it("resolves workspace from game_slug when game is scoped to one workspace", () => {
    const result = resolveScope(makeScope(), { game_slug: "b.app" });
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
      game_id: "g_b",
      game_slug: "b.app",
      fallback_used: true,
      fallback_fields: ["ad_account"],
    });
  });

  it("uses active workspace when game is shared (no workspace_code)", () => {
    const result = resolveScope(makeScope(), { game_id: "g_shared" });
    expect(result).toEqual({
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      game_id: "g_shared",
      game_slug: "shared.app",
      fallback_used: false,
      fallback_fields: [],
    });
  });

  it("infers game_slug from game_id via crossScope.games", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      game_id: "g_a",
    });
    expect(result?.game_slug).toBe("a.app");
    expect(result?.fallback_fields).toEqual([]);
  });

  it("infers game_id from game_slug via crossScope.games", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      game_slug: "a.app",
    });
    expect(result?.game_id).toBe("g_a");
  });

  it("falls back to legacyGames when game is missing from crossScope.games", () => {
    const result = resolveScope(
      makeScope(),
      { game_id: "g_legacy_only" },
      { legacyGames },
    );
    expect(result?.game_id).toBe("g_legacy_only");
    expect(result?.game_slug).toBe("legacy.app");
    // legacy game has no workspace mapping → falls back to active
    expect(result?.workspace_code).toBe("WS_A");
  });

  it("drops game when hint workspace conflicts with game's workspace", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      game_id: "g_b",
    });
    expect(result?.workspace_code).toBe("WS_A");
    expect(result?.game_id).toBeUndefined();
    expect(result?.game_slug).toBeUndefined();
    expect(result?.fallback_fields).toContain("game");
  });

  it("strips unknown game hint", () => {
    const result = resolveScope(makeScope(), {
      workspace_code: "WS_A",
      ad_account_id: "ACT_A1",
      game_id: "g_unknown",
    });
    expect(result?.game_id).toBeUndefined();
    expect(result?.game_slug).toBeUndefined();
    expect(result?.fallback_fields).toContain("game");
  });

  it("returns null when scope has no workspaces", () => {
    const empty = makeScope({
      workspace_to_ad_accounts: {},
      ad_account_to_workspaces: {},
    });
    expect(resolveScope(empty, {})).toBeNull();
  });

  it("resolves ad-only hint to its sole owner workspace", () => {
    const result = resolveScope(makeScope(), { ad_account_id: "ACT_B1" });
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_B1",
      fallback_used: false,
      fallback_fields: [],
    });
  });

  it("prefers current workspace for ad-only hint when ad has multiple owners", () => {
    const scope = makeScope({
      ad_account_to_workspaces: {
        ACT_A1: ["WS_A"],
        ACT_A2: ["WS_A", "WS_B"],
        ACT_B1: ["WS_B"],
      },
      workspace_to_ad_accounts: {
        WS_A: ["ACT_A1", "ACT_A2"],
        WS_B: ["ACT_B1", "ACT_A2"],
      },
    });
    const result = resolveScope(
      scope,
      { ad_account_id: "ACT_A2" },
      { preferredWorkspaceCode: "WS_B" },
    );
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_A2",
      fallback_used: false,
      fallback_fields: [],
    });
  });

  it("uses BE owner priority for ad-only hint when current workspace is not an owner", () => {
    const scope = makeScope({
      ad_account_to_workspaces: {
        ACT_A1: ["WS_A"],
        ACT_A2: ["WS_B", "WS_A"],
        ACT_B1: ["WS_B"],
      },
      workspace_to_ad_accounts: {
        WS_A: ["ACT_A1", "ACT_A2"],
        WS_B: ["ACT_B1", "ACT_A2"],
      },
    });
    const result = resolveScope(
      scope,
      { ad_account_id: "ACT_A2" },
      { preferredWorkspaceCode: "WS_X" },
    );
    expect(result).toEqual({
      workspace_code: "WS_B",
      ad_account_id: "ACT_A2",
      fallback_used: false,
      fallback_fields: [],
    });
  });
});
