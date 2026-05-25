import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import SmartCreativeAnalysis from "./SmartCreativeAnalysis";

const getUaPerformanceDetailApiMock = vi.fn();
const getUaPerformanceDailyApiMock = vi.fn();
const getUaPerformanceGroupApiMock = vi.fn();
const generateInsightApiMock = vi.fn();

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

vi.mock("@/lib/hooks/use-api-smart-dashboard", () => ({
  buildUaDashboardRequest: vi.fn(() => ({})),
  buildUaPerformanceRequest: vi.fn(() => ({})),
  useDashboardApi: () => ({
    getUaPerformanceDetailApi: getUaPerformanceDetailApiMock,
    getUaPerformanceDailyApi: getUaPerformanceDailyApiMock,
    getUaPerformanceGroupApi: getUaPerformanceGroupApiMock,
    generateInsightApi: generateInsightApiMock,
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
    sessionStorage.clear();
    generateInsightApiMock.mockResolvedValue({
      success: true,
      insights: "Insight content",
      trace_id: "trace-test",
      tool_calls: [],
      evidence_summary: {},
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

    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalled());
  });

  it("keeps insight enabled and excludes raw rows from generate request", async () => {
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

    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(1));
    const firstCallArg = generateInsightApiMock.mock.calls[0]?.[0];
    expect(firstCallArg).toMatchObject({
      instanceId: "default",
      viewType: "campaign",
      metricPreset: "cpi",
      date_range: expect.objectContaining({ from: expect.any(String), to: expect.any(String) }),
    });
    expect(firstCallArg?.campaignData).toBeUndefined();
    expect(firstCallArg?.adsetData).toBeUndefined();
    expect(firstCallArg?.adData).toBeUndefined();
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
    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(1));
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
    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(1));
    const regenButton = await screen.findByRole("button", { name: /regenerate insight/i });
    fireEvent.click(regenButton);
    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(2));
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

  it("allows adset-level campaign suggestions without seed ads", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Insight content",
      suggestions: [
        {
          suggestionId: "suggestion_1",
          sourceLevel: "adset",
          sourceAdAccountId: "act_1",
          sourceCampaignId: null,
          sourceAdsetId: "adset_1",
          sourceAdIds: [],
          reason: "Use all ads under this adset.",
          batchName: "Adset batch",
          target: {
            targetLevel: "adset",
            targetAdsetId: "120250447457400197",
          },
        },
      ],
      trace_id: "trace-test",
      tool_calls: [],
      evidence_summary: {},
    });
    const openSpy = vi.spyOn(window, "open").mockReturnValue({} as Window);

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("all ads from adset")).toBeInTheDocument();

    const suggestionCard = screen.getByText("Adset batch").closest("label");
    expect(suggestionCard).toBeTruthy();
    fireEvent.click(suggestionCard!);

    const createButton = screen.getByRole("button", { name: /create campaign/i });
    await waitFor(() => expect(createButton).not.toBeDisabled());
    fireEvent.click(createButton);

    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    expect(mockPush).not.toHaveBeenCalled();
    const targetUrl = String(openSpy.mock.calls[0]?.[0]);
    const draftKey = new URL(targetUrl, "http://localhost").searchParams.get("suggestions_draft_key");
    expect(draftKey).toBeTruthy();

    const draftPayload = JSON.parse(sessionStorage.getItem(draftKey!) || "{}");
    expect(draftPayload.suggestions?.[0]).toMatchObject({
      sourceLevel: "adset",
      sourceAdsetId: "adset_1",
      sourceAdIds: [],
      target: {
        targetLevel: "adset",
        targetAdsetId: "120250447457400197",
      },
    });

    openSpy.mockRestore();
  });

  it("loads matrix suggestions from Test Insight without opening Campaign Creator", async () => {
    const previousEnv = process.env.NEXT_PUBLIC_ENVIRONMENT;
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    const openSpy = vi.spyOn(window, "open").mockReturnValue({} as Window);

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
      />,
    );

    const testInsightButton = screen.getByRole("button", { name: /^test insight$/i });
    fireEvent.click(testInsightButton);

    await screen.findByText(/Simulated Test/i);
    expect(openSpy).not.toHaveBeenCalled();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
    expect(screen.getByText("Test_AllAds_To_Target_B")).toBeInTheDocument();

    const cachedInsight = JSON.parse(localStorage.getItem("smart_dashboard_insight_default") || "{}");
    expect(cachedInsight.suggestions).toHaveLength(4);
    expect(cachedInsight.suggestions?.[0]).toMatchObject({
      sourceLevel: "adset",
      sourceAdAccountId: "301031781327416",
      sourceAdsetId: "120242463410620705",
      sourceAdIds: [],
      target: {
        targetLevel: "adset",
        targetAdsetId: "120230395923980705",
      },
    });
    expect(cachedInsight.suggestions?.map((suggestion: any) => ({
      source: suggestion.sourceAdsetId,
      target: suggestion.target?.targetAdsetId,
    }))).toEqual([
      { source: "120242463410620705", target: "120230395923980705" },
      { source: "120242463410620705", target: "120242463410620705" },
      { source: "120230395923980705", target: "120242463410620705" },
      { source: "120230395923980705", target: "120230395923980705" },
    ]);

    openSpy.mockRestore();
    process.env.NEXT_PUBLIC_ENVIRONMENT = previousEnv;
  });
});
