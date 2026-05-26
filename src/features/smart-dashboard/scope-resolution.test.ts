import { describe, expect, it } from "vitest";

import {
  getSmartDashboardWorkspaceCodesForGame,
  resolveSmartDashboardAdAccounts,
} from "./scope-resolution";

const accountsByWorkspace = {
  WS_A: [{ adAccountId: "ACT_A", label: "Account A" }],
  WS_B: [{ adAccountId: "ACT_B", label: "Account B" }],
  WS_C: [{ adAccountId: "ACT_C", label: "Account C" }],
};

describe("Smart Dashboard scope resolution", () => {
  it("returns all accounts only when no concrete game is selected", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "",
      allGameOptions: [],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("all");
    expect(result.accounts.map((account) => account.id)).toEqual(["ACT_A", "ACT_B", "ACT_C"]);
  });

  it("filters accounts by every workspace that manages the selected game", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "cash.game",
      allGameOptions: [
        {
          game_id: "487",
          app_name: "cash.game",
          scope: "cross_jwt",
          workspace_codes: ["WS_A", "WS_B"],
        },
      ],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("mapped");
    expect(result.workspaceCodes).toEqual(["WS_A", "WS_B"]);
    expect(result.accounts.map((account) => account.id)).toEqual(["ACT_A", "ACT_B"]);
  });

  it("filters accounts for tongits_ph by all mapped workspaces", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "tongits_ph",
      allGameOptions: [
        {
          game_id: "103",
          app_name: "tongits_ph",
          scope: "cross_jwt",
          workspace_codes: ["WS_A", "WS_C"],
        },
      ],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("mapped");
    expect(result.workspaceCodes).toEqual(["WS_A", "WS_C"]);
    expect(result.accounts.map((account) => account.id)).toEqual(["ACT_A", "ACT_C"]);
  });

  it("does not fallback to all accounts when game mapping is missing", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "cacheta_br",
      allGameOptions: [
        {
          game_id: "129",
          app_name: "cacheta_br",
          scope: "cross_jwt",
        },
      ],
      adAccountOptionsByWorkspace: accountsByWorkspace,
    });

    expect(result.status).toBe("missing_mapping");
    expect(result.workspaceCodes).toEqual([]);
    expect(result.accounts).toEqual([]);
  });

  it("dedupes accounts that appear in more than one mapped workspace", () => {
    const result = resolveSmartDashboardAdAccounts({
      gameName: "shared.game",
      allGameOptions: [
        {
          game_id: "777",
          app_name: "shared.game",
          scope: "cross_jwt",
          workspace_code: "WS_A",
          workspace_codes: ["WS_A", "WS_B"],
        },
      ],
      adAccountOptionsByWorkspace: {
        WS_A: [{ adAccountId: "ACT_SHARED", label: "Shared" }],
        WS_B: [{ adAccountId: "ACT_SHARED", label: "Shared" }],
      },
    });

    expect(result.status).toBe("mapped");
    expect(result.accounts).toEqual([{ id: "ACT_SHARED", name: "Shared" }]);
  });

  it("extracts workspace_code and workspace_codes together", () => {
    expect(
      getSmartDashboardWorkspaceCodesForGame({
        gameName: "cash.game",
        allGameOptions: [
          {
            game_id: "487",
            app_name: "cash.game",
            scope: "cross_jwt",
            workspace_code: "WS_A",
            workspace_codes: ["WS_A", "WS_B"],
          },
        ],
      }),
    ).toEqual(["WS_A", "WS_B"]);
  });
});
