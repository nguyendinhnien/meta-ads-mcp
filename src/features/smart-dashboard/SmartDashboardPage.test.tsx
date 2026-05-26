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

vi.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: () => <button type="button">Toggle Sidebar</button>,
}));

vi.mock("./components/SmartPerformanceDetails", () => ({
  default: () => <div data-testid="smart-performance-details" />,
}));

// Radix Tabs only mounts the active TabsContent in jsdom, which makes the
// tests below (driving Custom Analysis actions) brittle to the default
// value. Force every TabsContent to render so `getByRole("button", ...)` can
// always find the mocked SmartCreativeAnalysis controls without orchestrating
// pointer events through Radix's focus state machine.
vi.mock("@/components/ui/tabs", async () => {
  const React = await import("react");
  type TabsContextValue = {
    value?: string;
    onValueChange?: (value: string) => void;
  };
  const TabsContext = React.createContext<TabsContextValue>({});
  return {
    Tabs: ({
      children,
      value,
      onValueChange,
    }: {
      children: React.ReactNode;
      value?: string;
      onValueChange?: (value: string) => void;
    }) => <TabsContext.Provider value={{ value, onValueChange }}>{children}</TabsContext.Provider>,
    TabsList: ({ children }: { children: React.ReactNode }) => <div role="tablist">{children}</div>,
    TabsTrigger: ({
      value,
      children,
      ...props
    }: {
      value: string;
      children: React.ReactNode;
    } & React.ButtonHTMLAttributes<HTMLButtonElement>) => {
      const context = React.useContext(TabsContext);
      return (
        <button
          type="button"
          role="tab"
          data-value={value}
          aria-selected={context.value === value}
          onClick={() => context.onValueChange?.(value)}
          {...props}
        >
          {children}
        </button>
      );
    },
    TabsContent: ({ children }: { value: string; children: React.ReactNode }) => (
      <div>{children}</div>
    ),
  };
});

vi.mock("@/lib/hooks/use-api-smart-dashboard", () => ({
  useDashboardApi: () => ({
    getUaOverallApi: vi.fn().mockResolvedValue({ kpiMetrics: [], chartData: [] }),
  }),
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
    surface = "combined",
    autoRunInsight = false,
    availableAdAccounts = [],
    selectedAdAccountIds = [],
    onClone,
    onRename,
  }: {
    instanceId?: string;
    displayName?: string;
    surface?: string;
    autoRunInsight?: boolean;
    availableAdAccounts?: Array<{ id: string; name: string }>;
    selectedAdAccountIds?: string[];
    onClone?: (id: string) => void;
    onRename?: (id: string, nextName: string) => void;
  }) => (
    <div data-testid={`smart-creative-analysis-${surface}-${instanceId}`}>
      <span>{displayName}</span>
      <span data-testid={`surface-${surface}-${instanceId}`}>{surface}</span>
      <span data-testid={`auto-run-${surface}-${instanceId}`}>{String(autoRunInsight)}</span>
      <span data-testid={`available-accounts-${instanceId}`}>
        {availableAdAccounts.map((account) => account.id).join(",")}
      </span>
      <span data-testid={`selected-accounts-${instanceId}`}>{selectedAdAccountIds.join(",")}</span>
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

  it("renders FilterBar with dashboard, campaign analysis, and insight tabs", () => {
    render(<SmartDashboardPage />);
    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /overall/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /breakdown/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^3 custom$/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /recommendations/i })).toBeInTheDocument();
    expect(screen.queryByText("Health check")).not.toBeInTheDocument();
    expect(screen.queryByText("Break down data")).not.toBeInTheDocument();
    expect(screen.queryByText("Diagnose drivers")).not.toBeInTheDocument();
    expect(screen.queryByText("Take action")).not.toBeInTheDocument();
    expect(screen.queryByText(/Analyze UA performance/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /drill into performance details/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /review custom analysis/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /view recommendations/i })).toBeInTheDocument();
    expect(screen.getByTestId("ua-overall-section")).toBeInTheDocument();
    expect(screen.getByTestId("smart-performance-details")).toBeInTheDocument();
    expect(screen.getByTestId("smart-creative-analysis-analysis-default")).toBeInTheDocument();
    expect(screen.getByTestId("smart-creative-analysis-insight-default")).toBeInTheDocument();
    expect(screen.getByTestId("surface-analysis-default").textContent).toBe("analysis");
    expect(screen.getByTestId("auto-run-analysis-default").textContent).toBe("false");
    expect(screen.getByTestId("surface-insight-default").textContent).toBe("insight");
    expect(screen.getByTestId("auto-run-insight-default").textContent).toBe("true");
  });

  it("marks recommendations as unseen until the tab is viewed today", () => {
    render(<SmartDashboardPage />);

    const recommendationsTab = screen.getByRole("tab", { name: /recommendations/i });
    expect(screen.getByTestId("recommendations-unseen-dot")).toBeInTheDocument();

    fireEvent.click(recommendationsTab);

    expect(screen.queryByTestId("recommendations-unseen-dot")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("smart_dashboard_recommendations_seen_date_v1")).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
  });

  it("clones creative analysis instance when clone action is triggered", () => {
    render(<SmartDashboardPage />);
    fireEvent.click(screen.getAllByRole("button", { name: /clone-instance/i })[0]);
    expect(screen.getByTestId("smart-creative-analysis-analysis-clone-2")).toBeInTheDocument();
    expect(screen.getByTestId("smart-creative-analysis-insight-clone-2")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Custom Analysis 2 created");
  });

  it("renames creative analysis instance", () => {
    render(<SmartDashboardPage />);
    fireEvent.click(screen.getAllByRole("button", { name: /rename-instance/i })[0]);
    expect(screen.getAllByText(/custom analysis 1-renamed/i)).toHaveLength(2);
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

    expect(screen.getAllByTestId("available-accounts-default")[0].textContent).toBe("ACT_A,ACT_B");
    expect(screen.getAllByTestId("selected-accounts-default")[0].textContent).toBe("ACT_A,ACT_B");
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

    expect(screen.getAllByTestId("available-accounts-default")[0].textContent).toBe("");
    expect(screen.getAllByTestId("selected-accounts-default")[0].textContent).toBe("");
  });

  it("shows limit toast when user reaches 10 cards", () => {
    const seeded = Array.from({ length: 10 }, (_, index) => ({
      id: index === 0 ? "default" : `clone-${index + 1}`,
      name: `Custom Analysis ${index + 1}`,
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
