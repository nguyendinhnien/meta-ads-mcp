import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import SmartCreativeAnalysis from "./SmartCreativeAnalysis";

const getUaPerformanceDetailApiMock = vi.fn();
const getUaPerformanceDailyApiMock = vi.fn();
const getUaPerformanceGroupApiMock = vi.fn();
const runInsightMock = vi.fn();
const compilePromptApiMock = vi.fn();

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

const mockKeys = {
  workspace: {
    workspaceCode: "workspace_1",
    manageAdAccounts: [{ id: "act_1", name: "Account 1", type: "facebook" as "facebook" | "google" }],
    manageGames: [] as any[],
  },
  userInfo: { manageGames: [] as any[] },
  limits: [] as any[],
};

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: mockKeys,
  }),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({
    selectedWorkspaceCode: "workspace_1",
    selectedAdAccountId: "act_1",
    workspaceOptions: [{ workspaceCode: "workspace_1", label: "workspace_1" }],
    adAccountOptionsByWorkspace: {
      workspace_1: [{ adAccountId: "act_1", label: "act_1" }],
    },
    setScope: vi.fn(),
  }),
}));

vi.mock("@/features/global-chat/lib/use-agent-scope", () => ({
  useAgentScope: () => ({
    setActiveAgent: vi.fn(),
  }),
}));

vi.mock("@/features/smart-dashboard/hooks/use-card-insight", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./../hooks/use-card-insight")>();
  return {
    ...actual,
    useCardInsightRuntime: () => ({
      run: runInsightMock,
      abort: vi.fn(),
      isRunning: false,
    }),
  };
});

vi.mock("@/lib/hooks/use-api-smart-dashboard", () => ({
  buildUaDashboardRequest: vi.fn(() => ({})),
  buildUaPerformanceRequest: vi.fn(() => ({})),
  useDashboardApi: () => ({
    getUaPerformanceDetailApi: getUaPerformanceDetailApiMock,
    getUaPerformanceDailyApi: getUaPerformanceDailyApiMock,
    getUaPerformanceGroupApi: getUaPerformanceGroupApiMock,
    compilePromptApi: compilePromptApiMock,
  }),
}));

vi.mock("@/lib/hooks/use-api-queue", () => ({
  useApiQueue: () => ({
    doCreateQueueBulkFacebook: vi.fn(),
    isLoading: false,
  }),
}));

vi.mock("@/components/layout/pages/campaigns/bulk-edit", () => ({
  BulkEdit: () => null,
}));

vi.mock("@/components/layout/pages/dashboard/AdjustCreativeDialog", () => ({
  AdjustCreativeDialog: () => null,
}));

vi.mock("@/components/layout/pages/dashboard/CreativeAnalysis.breakdown", () => ({
  BreakdownDialog: () => null,
}));

vi.mock("@/components/layout/pages/dashboard/PaginationComponent", () => ({
  default: () => <div data-testid="pagination" />,
}));

vi.mock("@/components/layout/pages/dashboard/RowGroupingManager", () => ({
  GroupDetailsDialog: () => null,
  RowGroupingManager: () => null,
}));

vi.mock("@/components/layout/pages/dashboard/PerformanceDetails.table", () => ({
  CPI_ALL_COLS: ["spend", "cpi"],
  ROAS_ALL_COLS: ["spend_roas", "roas_1"],
  DEFAULT_CPI_VISIBLE: ["spend", "cpi"],
  DEFAULT_ROAS_VISIBLE: ["spend_roas", "roas_1"],
  ColumnPicker: () => null,
  CpiMetricCells: () => null,
  CpiMetricHeaders: () => null,
  ResizableNameHeader: () => null,
  RoasMetricCells: () => null,
  RoasMetricHeaders: () => null,
  RowExpandedButton: () => null,
  TruncatedText: ({ text }: { text: string }) => <span>{text}</span>,
}));

describe("SmartCreativeAnalysis (legacy clone)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    runInsightMock.mockResolvedValue("Insight content");
    compilePromptApiMock.mockResolvedValue({
      success: true,
      compiled_prompt: "Mock compiled prompt",
      insights: "Insight content",
    });
    getUaPerformanceDetailApiMock.mockResolvedValue({
      metadata: { total: 1, page: 1, page_size: 10, total_pages: 1 },
      items: [
        {
          id: "cmp_1",
          name: "Campaign A",
          status: "active",
          spend_roas: 100,
          cpd: 2.5,
          roas_1: 0.1,
          roas_3: 0.2,
          roas_7: 0.3,
          campaign_platform_id: "123",
        },
      ],
    });
    getUaPerformanceDailyApiMock.mockResolvedValue({ items: [] });
    getUaPerformanceGroupApiMock.mockResolvedValue({ items: [] });
  });

  it("renders legacy Custom Analysis controls after clone", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        onRename={vi.fn()}
      />,
    );

    expect(screen.getByText("Custom Analysis")).toBeInTheDocument();
    expect(screen.getByText("Campaign")).toBeInTheDocument();
    expect(screen.getByText("CPI-view")).toBeInTheDocument();
    expect(screen.getByTitle("Edit name")).toBeInTheDocument();
    expect(screen.getByTitle("Card actions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /insight/i })).toBeInTheDocument();

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
  });

  it("runs insight action from header button", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    const insightButton = screen.getByRole("button", { name: /insight/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    await waitFor(() => expect(compilePromptApiMock).toHaveBeenCalled());
  });

  it("keeps insight enabled and includes grouped rows in prompt", async () => {
    localStorage.setItem(
      "creative_groups::default::campaign",
      JSON.stringify([
        {
          id: "group_1",
          name: "Grouped Campaign",
          memberIds: ["cmp_1"],
          memberNames: ["Campaign A"],
          status: "active",
          metrics: {
            spend_roas: 150,
            cpd: 2.2,
            roas_1: 0.15,
            roas_3: 0.25,
            roas_7: 0.35,
            cv_7: 12,
          },
        },
      ]),
    );

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());

    fireEvent.click(insightButton);

    await waitFor(() => expect(compilePromptApiMock).toHaveBeenCalledTimes(1));
    const firstCallArg = compilePromptApiMock.mock.calls[0]?.[0];
    expect(firstCallArg?.campaignData?.[0]?.name).toBe("Grouped Campaign");
  });

  it("shows Regenerate button after insight succeeds", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );
    expect(screen.queryByRole("button", { name: /regenerate insight/i })).toBeNull();
    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);
    await waitFor(() => expect(compilePromptApiMock).toHaveBeenCalledTimes(1));
    await screen.findByRole("button", { name: /regenerate insight/i });
  });

  it("Regenerate button bypasses cache and re-runs insight", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );
    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);
    await waitFor(() => expect(compilePromptApiMock).toHaveBeenCalledTimes(1));
    const regenButton = await screen.findByRole("button", { name: /regenerate insight/i });
    fireEvent.click(regenButton);
    await waitFor(() => expect(compilePromptApiMock).toHaveBeenCalledTimes(2));
  });

  it("disables insight button with hint when no data", async () => {
    getUaPerformanceDetailApiMock.mockResolvedValue({
      metadata: { total: 0, page: 1, page_size: 10, total_pages: 1 },
      items: [],
    });

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const insightButton = screen.getByRole("button", { name: /insight/i });
    expect(insightButton).toBeDisabled();
    expect(insightButton).toHaveAttribute("title", "Không đủ data để phân tích");
    expect(screen.getByText("Không đủ data để phân tích")).toBeInTheDocument();
  });

  it("redirects to campaign creator when clicking Tạo Camp button", async () => {
    // Reset/setup default keys for facebook
    mockKeys.workspace.manageAdAccounts = [{ id: "act_1", name: "Account 1", type: "facebook" as const }];

    const { rerender } = render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    // Wait for initial async state updates to settle
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const createCampButton = screen.getByRole("button", { name: /tạo camp/i });
    expect(createCampButton).toBeInTheDocument();
    
    // Click button and verify it redirects to facebook creator route
    fireEvent.click(createCampButton);
    expect(mockPush).toHaveBeenCalledWith("/fb/campaign-creator/?workspaceCode=workspace_1&adAccountId=act_1");

    // Clear mock calls to prepare for Google test
    mockPush.mockClear();

    // Dynamically change type to google
    mockKeys.workspace.manageAdAccounts = [{ id: "act_1", name: "Account 1", type: "google" as const }];

    // Rerender to apply mock keys
    rerender(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    // Wait for the re-rendered async state updates to settle
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const createCampButtonGoogle = screen.getByRole("button", { name: /tạo camp/i });
    fireEvent.click(createCampButtonGoogle);
    expect(mockPush).toHaveBeenCalledWith("/gg/campaign-creator/?workspaceCode=workspace_1&adAccountId=act_1");
  });
});
