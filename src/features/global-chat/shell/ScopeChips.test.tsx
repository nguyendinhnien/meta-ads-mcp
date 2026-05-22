import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { ScopeChips } from "./ScopeChips";

const v2ScopeMock = vi.hoisted(() => ({
  selectedWorkspaceCode: "ws_a",
  selectedAdAccountId: "act_a1",
  workspaceOptions: [
    { workspaceCode: "ws_a", label: "Workspace A" },
    { workspaceCode: "ws_b", label: "Workspace B" },
  ],
  adAccountOptionsByWorkspace: {
    ws_a: [
      { adAccountId: "act_a1", label: "Acc A1" },
      { adAccountId: "act_a2", label: "Acc A2" },
    ],
    ws_b: [{ adAccountId: "act_b1", label: "Acc B1" }],
  },
  gameOptions: [
    { game_id: "g1", app_name: "game_a_one", scope: "manual" as const },
    { game_id: "g2", app_name: "game_a_two", scope: "manual" as const },
  ],
  allGameOptions: [
    { game_id: "g1", app_name: "game_a_one", scope: "manual" as const },
    { game_id: "g2", app_name: "game_a_two", scope: "manual" as const },
  ],
  hasCrossWorkspaceScope: true,
  resolveWorkspaceLabel: (code: string) =>
    code === "ws_a" ? "Workspace A" : code === "ws_b" ? "Workspace B" : code,
  resolveAdAccountLabel: (id: string) => id,
  setScope: vi.fn(),
  clearScope: vi.fn(),
}));

const agentScopeMock = vi.hoisted(() => ({
  scope: {
    activeAgentId: "generalist",
    workspaceCode: null,
    gameSlug: null as string | null,
    adAccountIds: [],
    campaignIds: [],
    metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  setScope: vi.fn(),
  setActiveAgent: vi.fn(),
  clearAgent: vi.fn(),
}));

const keysMock = vi.hoisted(() => ({
  keys: {
    workspace: { manageAdAccounts: [], manageGames: [] },
    games: [
      { appNameID: "g1", appName: "Game A One" },
      { appNameID: "g2", appName: "Game A Two" },
    ],
  },
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => v2ScopeMock,
}));

vi.mock("../lib/use-agent-scope", () => ({
  useAgentScope: () => agentScopeMock,
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => keysMock,
}));

beforeEach(() => {
  localStorage.clear();
  v2ScopeMock.selectedWorkspaceCode = "ws_a";
  v2ScopeMock.gameOptions = [
    { game_id: "g1", app_name: "game_a_one", scope: "manual" as const },
    { game_id: "g2", app_name: "game_a_two", scope: "manual" as const },
  ];
  v2ScopeMock.allGameOptions = [
    { game_id: "g1", app_name: "game_a_one", scope: "manual" as const },
    { game_id: "g2", app_name: "game_a_two", scope: "manual" as const },
  ];
  v2ScopeMock.setScope.mockReset();
  v2ScopeMock.clearScope.mockReset();
  agentScopeMock.setScope.mockReset();
  agentScopeMock.scope.gameSlug = null;
});

function renderChips(props: { hasActiveSession?: boolean; onSessionReset?: () => void } = {}) {
  return render(<ScopeChips {...props} />);
}

describe("ScopeChips · Cascade Bridge", () => {
  it("cascade bridge: clears agentScope game/adAccount/campaign when V2 workspace changes", () => {
    const { rerender } = renderChips();
    agentScopeMock.setScope.mockClear();
    v2ScopeMock.selectedWorkspaceCode = "ws_b";
    rerender(<ScopeChips />);
    expect(agentScopeMock.setScope).toHaveBeenCalledExactlyOnceWith({
      gameSlug: null,
      adAccountIds: [],
      campaignIds: [],
    });
  });

  it("cascade bridge: does NOT fire on initial mount", () => {
    renderChips();
    // Only the game auto-selection should fire on mount, not the cascade bridge (which would be gameSlug: null)
    expect(agentScopeMock.setScope).toHaveBeenCalledExactlyOnceWith({
      gameSlug: "game_a_one",
    });
  });
});

describe("ScopeChips · GameChip", () => {
  it("renders game placeholder if no game is selected", () => {
    agentScopeMock.scope.gameSlug = null;
    renderChips();
    expect(screen.getByRole("button", { name: /Add Game/i })).toHaveTextContent("Game");
  });

  it("renders selected game label", () => {
    agentScopeMock.scope.gameSlug = "game_a_one";
    renderChips();
    expect(screen.getByRole("button", { name: /Edit Game/i })).toHaveTextContent("Game A One");
  });

  it("dropdown lists all games and picking a game calls setScope", () => {
    agentScopeMock.scope.gameSlug = null;
    renderChips();
    agentScopeMock.setScope.mockClear();

    fireEvent.click(screen.getByRole("button", { name: /Add Game/i }));
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveTextContent("Game A One");
    expect(options[1]).toHaveTextContent("Game A Two");

    fireEvent.click(options[0]);
    expect(agentScopeMock.setScope).toHaveBeenCalledExactlyOnceWith({
      gameSlug: "game_a_one",
    });
  });
});
