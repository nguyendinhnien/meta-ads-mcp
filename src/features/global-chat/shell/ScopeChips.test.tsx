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
    gameSlug: null,
    adAccountIds: [],
    campaignIds: [],
    metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
  },
  setScope: vi.fn(),
  setActiveAgent: vi.fn(),
  clearAgent: vi.fn(),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => v2ScopeMock,
}));

vi.mock("../lib/use-agent-scope", () => ({
  useAgentScope: () => agentScopeMock,
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: { manageAdAccounts: [], manageGames: [] }, games: [] } }),
}));

beforeEach(() => {
  localStorage.clear();
  v2ScopeMock.selectedWorkspaceCode = "ws_a";
  v2ScopeMock.gameOptions = [
    { game_id: "g1", app_name: "game_a_one", scope: "manual" as const },
    { game_id: "g2", app_name: "game_a_two", scope: "manual" as const },
  ];
  v2ScopeMock.setScope.mockReset();
  v2ScopeMock.clearScope.mockReset();
  agentScopeMock.setScope.mockReset();
});

function renderChips(props: { hasActiveSession?: boolean; onSessionReset?: () => void } = {}) {
  return render(<ScopeChips {...props} />);
}

describe("ScopeChips · WorkspaceChip", () => {
  it("renders the resolved label of the selected workspace", () => {
    renderChips();
    expect(screen.getByRole("button", { name: /Edit Workspace/i })).toHaveTextContent(
      "Workspace A",
    );
  });

  it("popover lists all workspaces and marks the active one with a CheckIcon", () => {
    localStorage.setItem("globalChat.agentScope", JSON.stringify({ workspaceCode: "ws_b" }));
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const items = screen.getAllByRole("option");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Workspace A");
    expect(items[1]).toHaveTextContent("Workspace B");
    expect(within(items[1]).getByLabelText("Recently cached")).toBeInTheDocument();
    expect(items[0].querySelector("[data-lucide='check'], svg.lucide-check")).not.toBeNull();
    expect(items[1].querySelector("[data-lucide='check'], svg.lucide-check")).toBeNull();
  });

  it("picking the same workspace is a no-op (no setScope, popover closes)", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[0]);
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("picking a different workspace with no active session calls setScope silently", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("picking a different workspace with an active session opens the AlertDialog and does NOT call setScope yet", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
    expect(onSessionReset).not.toHaveBeenCalled();
  });

  it("confirming the dialog calls onSessionReset then setScope", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Đổi workspace$/i }));
    expect(onSessionReset).toHaveBeenCalledTimes(1);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
  });

  it("cancelling the dialog leaves selectedWorkspaceCode unchanged", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    fireEvent.click(screen.getAllByRole("option")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Huỷ/i }));
    expect(onSessionReset).not.toHaveBeenCalled();
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("cascade bridge: clears agentScope game/adAccount/campaign when V2 workspace changes", () => {
    const { rerender } = renderChips();
    expect(agentScopeMock.setScope).not.toHaveBeenCalled();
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
    expect(agentScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("renders inline Clear button when workspace is selected", () => {
    renderChips();
    expect(screen.getByRole("button", { name: /Clear Workspace/i })).toBeInTheDocument();
  });

  it("hides Clear button when no workspace is selected", () => {
    v2ScopeMock.selectedWorkspaceCode = "";
    renderChips();
    expect(screen.queryByRole("button", { name: /Clear Workspace/i })).toBeNull();
  });

  it("clicking Clear with no active session calls clearScope silently", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Clear Workspace/i }));
    expect(v2ScopeMock.clearScope).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("clicking Clear with active session opens confirmation dialog and does NOT clear yet", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Clear Workspace/i }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    expect(v2ScopeMock.clearScope).not.toHaveBeenCalled();
    expect(onSessionReset).not.toHaveBeenCalled();
  });

  it("confirming clear dialog calls onSessionReset then clearScope", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Clear Workspace/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Xoá workspace$/i }));
    expect(onSessionReset).toHaveBeenCalledTimes(1);
    expect(v2ScopeMock.clearScope).toHaveBeenCalledTimes(1);
  });

  it("cancelling clear dialog leaves workspace unchanged", async () => {
    const onSessionReset = vi.fn();
    renderChips({ hasActiveSession: true, onSessionReset });
    fireEvent.click(screen.getByRole("button", { name: /Clear Workspace/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Huỷ/i }));
    expect(onSessionReset).not.toHaveBeenCalled();
    expect(v2ScopeMock.clearScope).not.toHaveBeenCalled();
  });
});

describe("ScopeChips · downstream chips scoped to active workspace", () => {
  it("GameChip dropdown lists only games of the active workspace", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Add Game/i }));
    const options = screen.getAllByRole("option").map((o) => o.textContent?.trim());
    expect(options).toEqual(["game_a_one", "game_a_two"]);
  });

  it("AdAccountChip dropdown lists only ad accounts of the active workspace", () => {
    renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Add Ad Account/i }));
    const options = screen
      .getAllByRole("option")
      .map((o) => o.textContent?.replace(/\s+/g, " ").trim());
    expect(options).toEqual(["Acc A1", "Acc A2"]);
  });

  it("GameChip dropdown re-derives when workspace changes", () => {
    const { rerender } = renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Add Game/i }));
    expect(screen.getAllByRole("option").map((o) => o.textContent?.trim())).toEqual([
      "game_a_one",
      "game_a_two",
    ]);
    // Simulate workspace switch
    v2ScopeMock.selectedWorkspaceCode = "ws_b";
    v2ScopeMock.gameOptions = [
      { game_id: "g3", app_name: "game_b_one", scope: "manual" as const },
    ];
    rerender(<ScopeChips />);
    // Close and reopen Game popover so the dropdown reflects new options
    fireEvent.click(screen.getByRole("button", { name: /Add Game/i }));
    fireEvent.click(screen.getByRole("button", { name: /Add Game/i }));
    expect(screen.getAllByRole("option").map((o) => o.textContent?.trim())).toEqual([
      "game_b_one",
    ]);
  });

  it("AdAccountChip dropdown re-derives when workspace changes", () => {
    const { rerender } = renderChips();
    fireEvent.click(screen.getByRole("button", { name: /Add Ad Account/i }));
    expect(
      screen.getAllByRole("option").map((o) => o.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual(["Acc A1", "Acc A2"]);
    v2ScopeMock.selectedWorkspaceCode = "ws_b";
    rerender(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Add Ad Account/i }));
    fireEvent.click(screen.getByRole("button", { name: /Add Ad Account/i }));
    expect(
      screen.getAllByRole("option").map((o) => o.textContent?.replace(/\s+/g, " ").trim()),
    ).toEqual(["Acc B1"]);
  });
});
