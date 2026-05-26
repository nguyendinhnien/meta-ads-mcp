import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useV2Scope, V2ScopeProvider } from "./use-v2-scope";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: {
      workspace: {
        workspaceCode: "WS_A",
        manageAdAccounts: [{ id: "ACT_A", name: "Account A" }],
      },
      adAccounts: [],
      games: [
        { appNameID: "129", appName: "cacheta_br" },
        { appNameID: "487", appName: "cash.game" },
      ],
      userInfo: { manageGames: ["129", "487"] },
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
    getListWorkspaces: vi.fn(() => new Promise(() => {})),
  }),
}));

function ScopeProbe() {
  const { allGameOptions } = useV2Scope();
  return (
    <div data-testid="all-games">
      {JSON.stringify(allGameOptions)}
    </div>
  );
}

describe("V2ScopeProvider", () => {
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
});
