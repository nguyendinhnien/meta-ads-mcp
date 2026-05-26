import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useV2Scope, V2ScopeProvider } from "./use-v2-scope";

const getListWorkspacesMock = vi.hoisted(() => vi.fn(() => new Promise(() => {})));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: {
      workspace: {
        workspaceCode: "WS_A",
        manageAdAccounts: [{ id: "ACT_A", name: "Account A" }],
      },
      adAccounts: [],
      games: [
        { appNameID: "103", appName: "tongits_ph" },
        { appNameID: "129", appName: "cacheta_br" },
        { appNameID: "487", appName: "cash.game" },
      ],
      userInfo: {
        manageGames: ["129", "487"],
        management: {
          games: ["103", "487"],
          workspaces: ["WS_A", "WS_B", "WS_JZO", "WS_QF"],
          ad_accounts: ["ACT_A", "ACT_B", "ACT_DEV_2", "ACT_I4A_1", "ACT_I4A_2", "ACT_MKT"],
        },
      },
      crossWorkspaceScope: {
        scope_version: "v2",
        active: { workspace_code: "WS_A", ad_account_id: "ACT_A" },
        workspace_to_ad_accounts: {
          WS_A: ["ACT_A"],
          WS_B: ["ACT_B"],
        },
        ad_account_to_workspaces: {
          ACT_A: ["WS_A"],
          ACT_B: ["WS_B"],
        },
        games: [
          { game_id: "487", app_name: "487", scope: "cross_jwt", workspace_code: "WS_A" },
          { game_id: "487", app_name: "487", scope: "cross_jwt", workspace_code: "WS_B" },
        ],
      },
    },
  }),
}));

vi.mock("@/lib/hooks/use-api-workspace", () => ({
  useApiWorkspace: () => ({
    getListWorkspaces: getListWorkspacesMock,
  }),
}));

function ScopeProbe() {
  const { adAccountOptionsByWorkspace, allGameOptions } = useV2Scope();
  return (
    <>
      <div data-testid="all-games">{JSON.stringify(allGameOptions)}</div>
      <div data-testid="accounts-by-workspace">{JSON.stringify(adAccountOptionsByWorkspace)}</div>
    </>
  );
}

describe("V2ScopeProvider", () => {
  beforeEach(() => {
    getListWorkspacesMock.mockReset();
    getListWorkspacesMock.mockImplementation(() => new Promise(() => {}));
  });

  it("keeps every workspace that manages the same game id", () => {
    render(
      <V2ScopeProvider>
        <ScopeProbe />
      </V2ScopeProvider>,
    );

    const games = JSON.parse(screen.getByTestId("all-games").textContent || "[]");
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      game_id: "487",
      app_name: "cash.game",
      workspace_codes: ["WS_A", "WS_B"],
    });
  });

  it("does not add legacy-only managed games without workspace mapping", () => {
    render(
      <V2ScopeProvider>
        <ScopeProbe />
      </V2ScopeProvider>,
    );

    const games = JSON.parse(screen.getByTestId("all-games").textContent || "[]");
    expect(games.map((game: { game_id: string }) => game.game_id)).toEqual(["487"]);
  });

  it("augments tongits_ph scope from Creator team workspaces when reporter scope is incomplete", async () => {
    getListWorkspacesMock.mockResolvedValue({
      workspaces: [
        {
          workspaceCode: "WS_A",
          name: "For Dev",
          manageGames: ["103", "487"],
          manageAdAccounts: [
            { id: "ACT_A", name: "Account A", type: "facebook" },
            { id: "ACT_DEV_2", name: "Dev Account 2", type: "facebook" },
          ],
        },
        {
          workspaceCode: "WS_JZO",
          name: "ZPI - I4A (PH)",
          manageGames: ["103"],
          manageAdAccounts: [
            { id: "ACT_I4A_1", name: "I4A Account 1", type: "facebook" },
            { id: "ACT_I4A_2", name: "I4A Account 2", type: "facebook" },
          ],
        },
        {
          workspaceCode: "WS_QF",
          name: "ZPI - MKT Automation Tool",
          manageGames: ["103"],
          manageAdAccounts: [{ id: "ACT_MKT", name: "MKT Account", type: "facebook" }],
        },
      ],
    });

    render(
      <V2ScopeProvider>
        <ScopeProbe />
      </V2ScopeProvider>,
    );

    await waitFor(() => {
      const games = JSON.parse(screen.getByTestId("all-games").textContent || "[]");
      const tongits = games.find((game: { game_id: string }) => game.game_id === "103");
      expect(tongits).toMatchObject({
        game_id: "103",
        app_name: "tongits_ph",
        workspace_codes: ["WS_A", "WS_JZO", "WS_QF"],
      });
    });

    const accountsByWorkspace = JSON.parse(
      screen.getByTestId("accounts-by-workspace").textContent || "{}",
    );
    expect(
      accountsByWorkspace.WS_A.map((account: { adAccountId: string }) => account.adAccountId),
    ).toEqual(["ACT_A", "ACT_DEV_2"]);
    expect(
      accountsByWorkspace.WS_JZO.map((account: { adAccountId: string }) => account.adAccountId),
    ).toEqual(["ACT_I4A_1", "ACT_I4A_2"]);
    expect(
      accountsByWorkspace.WS_QF.map((account: { adAccountId: string }) => account.adAccountId),
    ).toEqual(["ACT_MKT"]);
  });
});
