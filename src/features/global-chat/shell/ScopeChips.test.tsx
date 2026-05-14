import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScopeChips } from "./ScopeChips";

const v2ScopeMock = vi.hoisted(() => ({
  selectedWorkspaceCode: "ws_a",
  selectedAdAccountId: "act_1",
  workspaceOptions: [
    { workspaceCode: "ws_a", label: "Workspace A" },
    { workspaceCode: "ws_b", label: "Workspace B" },
  ],
  adAccountOptionsByWorkspace: { ws_a: [], ws_b: [] },
  gameOptions: [],
  hasCrossWorkspaceScope: true,
  resolveWorkspaceLabel: (code: string) =>
    code === "ws_a" ? "Workspace A" : code === "ws_b" ? "Workspace B" : code,
  resolveAdAccountLabel: (id: string) => id,
  setScope: vi.fn(),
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
  v2ScopeMock.selectedWorkspaceCode = "ws_a";
  v2ScopeMock.setScope.mockReset();
  agentScopeMock.setScope.mockReset();
});

describe("ScopeChips · WorkspaceChip", () => {
  it("renders the resolved label of the selected workspace", () => {
    render(<ScopeChips />);
    expect(screen.getByRole("button", { name: /Edit Workspace/i })).toHaveTextContent(
      "Workspace A",
    );
  });

  it("popover lists all workspaces and marks the active one with a CheckIcon", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const items = screen.getAllByRole("option");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Workspace A");
    expect(items[1]).toHaveTextContent("Workspace B");
    expect(items[0].querySelector("[data-lucide='check'], svg.lucide-check")).not.toBeNull();
    expect(items[1].querySelector("[data-lucide='check'], svg.lucide-check")).toBeNull();
  });

  it("picking the same workspace is a no-op (no setScope, popover closes)", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const activeItem = screen.getAllByRole("option")[0];
    expect(activeItem).toHaveTextContent("Workspace A");
    fireEvent.click(activeItem);
    expect(v2ScopeMock.setScope).not.toHaveBeenCalled();
  });

  it("picking a different workspace with no active session calls setScope silently", () => {
    render(<ScopeChips />);
    fireEvent.click(screen.getByRole("button", { name: /Edit Workspace/i }));
    const otherItem = screen.getAllByRole("option")[1];
    fireEvent.click(otherItem);
    expect(v2ScopeMock.setScope).toHaveBeenCalledExactlyOnceWith("ws_b");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
