import { describe, expect, it } from "vitest";

import {
  deriveScopedGames,
  normalizeCrossWorkspaceScope,
  resolveCrossWorkspaceSelection,
} from "./cross-workspace-scope";

describe("cross-workspace-scope", () => {
  it("normalizes a full scope payload", () => {
    const normalized = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_A", ad_account_id: "ACT_1" },
      ad_account_to_workspaces: { ACT_1: ["WS_A"], ACT_2: ["WS_B"] },
      workspace_to_ad_accounts: { WS_A: ["ACT_1"], WS_B: ["ACT_2"] },
      jwt_workspaces: ["WS_A", "WS_B"],
      jwt_ad_accounts: ["ACT_1", "ACT_2"],
      games: [
        { game_id: "g_1", app_name: "game.one", scope: "active" },
        { game_id: "g_2", app_name: "game.two", scope: "cross_jwt", workspace_code: "WS_B" },
      ],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    expect(normalized).toBeDefined();
    expect(normalized?.active.workspace_code).toBe("WS_A");
    expect(normalized?.ad_account_to_workspaces.ACT_2).toEqual(["WS_B"]);
    expect(normalized?.workspace_to_ad_accounts.WS_B).toEqual(["ACT_2"]);
    expect(normalized?.games).toHaveLength(2);
  });

  it("derives workspace_to_ad_accounts from ad_account_to_workspaces", () => {
    const normalized = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_A", ad_account_id: "ACT_1" },
      ad_account_to_workspaces: { ACT_1: ["WS_A"], ACT_2: ["WS_A"] },
      workspace_to_ad_accounts: {},
      games: [],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    expect(normalized?.workspace_to_ad_accounts.WS_A).toEqual(["ACT_1", "ACT_2"]);
  });

  it("derives ad_account_to_workspaces from workspace_to_ad_accounts", () => {
    const normalized = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_A", ad_account_id: "ACT_1" },
      ad_account_to_workspaces: {},
      workspace_to_ad_accounts: {
        WS_A: ["ACT_1", "ACT_2"],
        WS_B: ["ACT_2"],
      },
      games: [],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    expect(normalized?.ad_account_to_workspaces.ACT_1).toEqual(["WS_A"]);
    expect(normalized?.ad_account_to_workspaces.ACT_2).toEqual(["WS_A", "WS_B"]);
  });

  it("resolves from valid bootstrap pair first", () => {
    const scope = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_A", ad_account_id: "ACT_1" },
      ad_account_to_workspaces: {},
      workspace_to_ad_accounts: {
        WS_A: ["ACT_1"],
        WS_B: ["ACT_2", "ACT_3"],
      },
      games: [],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    const resolved = resolveCrossWorkspaceSelection(scope, {
      workspaceCode: "WS_B",
      adAccountId: "ACT_3",
    });

    expect(resolved).toEqual({
      workspaceCode: "WS_B",
      adAccountId: "ACT_3",
      fallbackUsed: false,
    });
  });

  it("falls back deterministically when active pair is invalid", () => {
    const scope = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_X", ad_account_id: "ACT_X" },
      ad_account_to_workspaces: {},
      workspace_to_ad_accounts: {
        WS_B: ["ACT_3", "ACT_2"],
      },
      games: [],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    const resolved = resolveCrossWorkspaceSelection(scope);
    expect(resolved).toEqual({
      workspaceCode: "WS_B",
      adAccountId: "ACT_3",
      fallbackUsed: true,
    });
  });

  it("filters games by selected workspace while keeping shared games", () => {
    const scope = normalizeCrossWorkspaceScope({
      scope_version: "v2",
      active: { workspace_code: "WS_A", ad_account_id: "ACT_1" },
      ad_account_to_workspaces: {},
      workspace_to_ad_accounts: {
        WS_A: ["ACT_1"],
      },
      games: [
        { game_id: "g_1", app_name: "game.shared", scope: "active" },
        { game_id: "g_2", app_name: "game.ws-a", scope: "cross_jwt", workspace_code: "WS_A" },
        { game_id: "g_3", app_name: "game.ws-b", scope: "cross_jwt", workspace_code: "WS_B" },
      ],
      fallback_used: false,
      generated_at: "2026-05-12T06:00:00.000Z",
    });

    const games = deriveScopedGames(scope, "WS_A");
    expect(games.map((g) => g.app_name)).toEqual(["game.shared", "game.ws-a"]);
  });
});
