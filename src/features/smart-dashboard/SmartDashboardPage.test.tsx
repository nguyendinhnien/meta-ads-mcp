import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { SmartDashboardPage } from "./SmartDashboardPage";

let v2ScopeMock: any;

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: null, userInfo: null, games: [], countries: [] } }),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => v2ScopeMock,
}));

vi.mock("./components/SmartPerformanceDetails", () => ({
  default: () => <div data-testid="smart-performance-details" />,
}));

// Radix Tabs only mounts the active TabsContent in jsdom, which makes the
// tests below (driving Campaign Insights actions) brittle to the default
// value. Force every TabsContent to render so `getByRole("button", ...)` can
// always find the mocked SmartCreativeAnalysis controls without orchestrating
// pointer events through Radix's focus state machine.
vi.mock("@/components/ui/tabs", async () => {
  const React = await import("react");
  return {
    Tabs: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    TabsList: ({ children }: { children: React.ReactNode }) => (
      <div role="tablist">{children}</div>
    ),
    TabsTrigger: ({ value, children }: { value: string; children: React.ReactNode }) => (
      <button type="button" role="tab" data-value={value}>
        {children}
      </button>
    ),
    TabsContent: ({ children }: { value: string; children: React.ReactNode }) => (
      <div>{children}</div>
    ),
  };
});

vi.mock("@/lib/hooks/use-api-smart-dashboard", () => ({
  useDashboardApi: () => ({ getUaOverallApi: vi.fn().mockResolvedValue({ kpiMetrics: [], chartData: [] }) }),
  buildUaDashboardRequest: vi.fn(() => ({})),
}));

vi.mock("@/lib/hooks/use-api-workspace", () => ({
  useApiWorkspace: () => ({
    getListWorkspaces: vi.fn().mockResolvedValue({ workspaces: [] }),
  }),
}));

vi.mock("./components/SmartFilterBar", () => ({
  default: () => <div data-testid="filter-bar" />,
}));

vi.mock("@/components/layout/pages/dashboard/UAOverallSection", () => ({
  default: () => <div data-testid="ua-overall-section" />,
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("./components/SmartCreativeAnalysis", () => ({
  default: ({
    instanceId = "default",
    displayName = "",
    availableAdAccounts = [],
    selectedAdAccountIds = [],
    onClone,
    onRename,
  }: {
    instanceId?: string;
    displayName?: string;
    availableAdAccounts?: Array<{ id: string; name: string }>;
    selectedAdAccountIds?: string[];
    onClone?: (id: string) => void;
    onRename?: (id: string, nextName: string) => void;
  }) => (
    <div data-testid={`smart-creative-analysis-${instanceId}`}>
      <span>{displayName}</span>
      <span data-testid={`available-accounts-${instanceId}`}>
        {availableAdAccounts.map((account) => account.id).join(",")}
      </span>
      <span data-testid={`selected-accounts-${instanceId}`}>
        {selectedAdAccountIds.join(",")}
      </span>
      <button onClick={() => onClone?.(instanceId)}>clone-instance</button>
      <button onClick={() => onRename?.(instanceId, `${displayName}-renamed`)}>
        rename-instance
      </button>
    </div>
  ),
}));

describe("SmartDashboardPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    v2ScopeMock = {
      selectedWorkspaceCode: "workspace_1",
      selectedAdAccountId: "act_1",
      adAccountOptionsByWorkspace: {},
      gameOptions: [],
      allGameOptions: [],
      hasCrossWorkspaceScope: false,
    };
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  });

  it("renders the Smart Dashboard heading", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByRole("heading", { name: /smart dashboard/i })).toBeInTheDocument();
  });

  it("renders a link to the full dashboard", () => {
    render(<SmartDashboardPage />);
    const link = screen.getByRole("link", { name: /full dashboard/i });
    expect(link).toHaveAttribute("href", "/dashboard/overview");
  });

  it("renders FilterBar with all three tabs", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /ua overall/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /performance details/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /campaign insights/i })).toBeInTheDocument();
    expect(screen.getByTestId("ua-overall-section")).toBeInTheDocument();
    expect(screen.getByTestId("smart-performance-details")).toBeInTheDocument();
    expect(screen.getByTestId("smart-creative-analysis-default")).toBeInTheDocument();
  });

  it("clones creative analysis instance when clone action is triggered", () => {
    render(<SmartDashboardPage />);
    fireEvent.click(screen.getByRole("button", { name: /clone-instance/i }));
    expect(screen.getByTestId("smart-creative-analysis-clone-2")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Campaign Insights 2 created");
  });

  it("renames creative analysis instance", () => {
    render(<SmartDashboardPage />);
    fireEvent.click(screen.getAllByRole("button", { name: /rename-instance/i })[0]);
    expect(screen.getByText(/campaign insights 1-renamed/i)).toBeInTheDocument();
  });

  it("filters ad accounts by every workspace that manages the selected game", () => {
    window.localStorage.setItem(
      "smart_dashboard_filters_v1",
      JSON.stringify({ game: "cash.game", geo: "", platform: "" }),
    );
    v2ScopeMock = {
      ...v2ScopeMock,
      adAccountOptionsByWorkspace: {
        WS_A: [{ adAccountId: "ACT_A", label: "Account A" }],
        WS_B: [{ adAccountId: "ACT_B", label: "Account B" }],
        WS_C: [{ adAccountId: "ACT_C", label: "Account C" }],
      },
      allGameOptions: [
        {
          game_id: "487",
          app_name: "cash.game",
          scope: "cross_jwt",
          workspace_codes: ["WS_A", "WS_B"],
        },
      ],
    };

    render(<SmartDashboardPage />);

    expect(screen.getByTestId("available-accounts-default").textContent).toBe("ACT_A,ACT_B");
    expect(screen.getByTestId("selected-accounts-default").textContent).toBe("ACT_A,ACT_B");
  });

  it("does not expose all ad accounts when selected game has no workspace mapping", () => {
    window.localStorage.setItem(
      "smart_dashboard_filters_v1",
      JSON.stringify({ game: "cacheta_br", geo: "", platform: "" }),
    );
    v2ScopeMock = {
      ...v2ScopeMock,
      adAccountOptionsByWorkspace: {
        WS_A: [{ adAccountId: "ACT_A", label: "Account A" }],
        WS_B: [{ adAccountId: "ACT_B", label: "Account B" }],
      },
      allGameOptions: [
        {
          game_id: "129",
          app_name: "cacheta_br",
          scope: "cross_jwt",
        },
      ],
    };

    render(<SmartDashboardPage />);

    expect(screen.getByTestId("available-accounts-default").textContent).toBe("");
    expect(screen.getByTestId("selected-accounts-default").textContent).toBe("");
  });

  it("shows limit toast when user reaches 10 cards", () => {
    const seeded = Array.from({ length: 10 }, (_, index) => ({
      id: index === 0 ? "default" : `clone-${index + 1}`,
      name: `Campaign Insights ${index + 1}`,
      workspaceCode: "workspace_1",
      adAccountId: "act_1",
    }));
    window.localStorage.setItem("smart_dashboard_creative_instances_v1", JSON.stringify(seeded));

    render(<SmartDashboardPage />);
    fireEvent.click(screen.getAllByRole("button", { name: /clone-instance/i })[0]);

    expect(toast.error).toHaveBeenCalledWith("Maximum 10 cards allowed");
    expect(screen.queryByTestId("smart-creative-analysis-clone-11")).not.toBeInTheDocument();
  });
});
