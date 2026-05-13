import { beforeEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { SmartDashboardPage } from "./SmartDashboardPage";

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({ keys: { workspace: null, userInfo: null, games: [], countries: [] } }),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({
    selectedWorkspaceCode: "workspace_1",
    selectedAdAccountId: "act_1",
    adAccountOptionsByWorkspace: {},
    gameOptions: [],
    hasCrossWorkspaceScope: false,
  }),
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

vi.mock("@/components/layout/pages/dashboard/FilterBar", () => ({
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
    onClone,
    onRename,
  }: {
    instanceId?: string;
    displayName?: string;
    onClone?: (id: string) => void;
    onRename?: (id: string, nextName: string) => void;
  }) => (
    <div data-testid={`smart-creative-analysis-${instanceId}`}>
      <span>{displayName}</span>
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
