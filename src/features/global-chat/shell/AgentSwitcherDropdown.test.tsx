import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { AgentSwitcherDropdown } from "./AgentSwitcherDropdown";

const scopeMock = vi.hoisted(() => ({
  activeAgentId: "generalist",
}));

const setActiveAgentMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuItem: ({
    children,
    onSelect,
    asChild,
  }: {
    children: React.ReactNode;
    onSelect?: () => void;
    asChild?: boolean;
  }) =>
    asChild ? (
      <div>{children}</div>
    ) : (
      <div role="menuitem" onClick={onSelect}>
        {children}
      </div>
    ),
}));

vi.mock("../lib/use-agent-scope", async () => {
  const actual = await vi.importActual("../lib/use-agent-scope");
  return {
    ...actual,
    useAgentScope: () => ({
      scope: scopeMock,
      setActiveAgent: setActiveAgentMock,
      setScope: vi.fn(),
      clearAgent: vi.fn(),
    }),
  };
});

describe("AgentSwitcherDropdown", () => {
  beforeEach(() => {
    localStorage.clear();
    scopeMock.activeAgentId = "generalist";
    setActiveAgentMock.mockReset();
  });

  it("shows Recently badge for cached agent id from localStorage", () => {
    localStorage.setItem("globalChat.agentScope", JSON.stringify({ activeAgentId: "creative_testing" }));
    render(<AgentSwitcherDropdown trigger={<button type="button">Trigger</button>} />);

    const creativeRow = screen.getByRole("menuitem", { name: /creative testing/i });
    expect(within(creativeRow).getByLabelText("Recently cached")).toBeInTheDocument();
  });

  it("falls back to active agent when cache is empty", () => {
    scopeMock.activeAgentId = "budget_autopilot";
    render(<AgentSwitcherDropdown trigger={<button type="button">Trigger</button>} />);

    const budgetRow = screen.getByRole("menuitem", { name: /budget autopilot/i });
    expect(within(budgetRow).getByLabelText("Recently cached")).toBeInTheDocument();
  });
});
