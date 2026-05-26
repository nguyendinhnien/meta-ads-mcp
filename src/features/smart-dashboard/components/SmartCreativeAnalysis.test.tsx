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
    manageAdAccounts: [
      { id: "act_1", name: "Account 1", type: "facebook" as "facebook" | "google" },
    ],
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

  it("does not fetch performance data when selected game has no workspace mapping", () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "cacheta_br", geo: "", platform: "" }}
        dateRange={undefined}
        adAccountResolution={{ status: "missing_mapping", workspaceCodes: [], accounts: [] }}
        availableAdAccounts={[]}
        selectedAdAccountIds={[]}
        onAdAccountsChange={vi.fn()}
      />,
    );

    expect(getUaPerformanceDetailApiMock).not.toHaveBeenCalled();
    expect(getUaPerformanceDailyApiMock).not.toHaveBeenCalled();
  });

  it("runs insight action from header button", async () => {
    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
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
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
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
      async: true,
      force: false,
      date_range: expect.objectContaining({ from: expect.any(String), to: expect.any(String) }),
    });
    expect(firstCallArg?.campaignData).toBeUndefined();
    expect(firstCallArg?.adsetData).toBeUndefined();
    expect(firstCallArg?.adData).toBeUndefined();
  });

  it("shows Regenerate button after insight succeeds", async () => {
    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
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
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );
    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);
    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(1));
    const regenButton = await screen.findByRole("button", { name: /regenerate insight/i });
    fireEvent.click(regenButton);
    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(2));
    expect(generateInsightApiMock.mock.calls[1]?.[0]).toMatchObject({
      async: true,
      force: true,
    });
  });

  it("renders structured insight card when backend returns insight_card", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Markdown fallback content",
      insight_card: {
        schema_version: "v1",
        title: "UA Situation Card - pusoydn_id",
        scope: {
          game: "pusoydn_id",
          geo: "ID",
          platform: "iOS",
          view_type: "adset",
          metric_preset: "cpi",
          date_from: "2026-05-11",
          date_to: "2026-05-25",
        },
        summary: {
          primary_metric: "cpi",
          value: 6.42,
          benchmark: 5,
          delta_pct: 28,
          spend: 5388.73,
          installs: 839,
          status: "above_target",
        },
        situation: [
          {
            label: "CPI vs cap",
            severity: "warning",
            text: "Blended CPI is 1.28x cap.",
          },
        ],
        opportunities: [
          {
            trigger: {
              code: "T1",
              label: "Unexploited winner",
              severity: "positive",
            },
            title: "Scale Caishen to Mass",
            creative: "VDO_Arranging Caishen",
            target_audience: "ID-Mass",
            rationale: "Caishen wins in Core and is missing from Mass.",
            launch: "New ad: Caishen -> Mass TA",
          },
        ],
        actions: [
          {
            entity_name: "ID - Core (Caishen)",
            entity_type: "adset",
            entity_id: "120245792152390197",
            action: "scale",
            severity: "positive",
            metric_value: 1.62,
            benchmark: 5,
            driver: "Best CPI in portfolio.",
            recommendation: "Increase budget 40%.",
          },
        ],
        notes: ["Generated from cached backend run."],
      },
      suggestions: [],
      trace_id: "trace-test",
      tool_calls: [],
      evidence_summary: {},
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("UA Situation Card - pusoydn_id")).toBeInTheDocument();
    expect(screen.getByText("CPI $6.42")).toBeInTheDocument();
    expect(screen.getByText("Cap $5.00")).toBeInTheDocument();
    expect(screen.getByText("Create New")).toBeInTheDocument();
    expect(screen.getByText("T1")).toBeInTheDocument();
    expect(screen.getByText("Scale Caishen to Mass")).toBeInTheDocument();
    expect(screen.getByText("ID - Core (Caishen)")).toBeInTheDocument();
    expect(screen.queryByText("Markdown fallback content")).not.toBeInTheDocument();
  });

  it("normalizes legacy insight_card.sections shape without crashing", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Legacy markdown fallback content",
      insight_card: {
        schema_version: "v1",
        title: "UA Situation Card — pusoydn_id (AND) — 2026-05-26",
        scope: {
          game: "pusoydn_id",
          geo: "ID",
          platform: "Android",
          view_type: "campaign",
          metric_preset: "cpi",
          date_from: "2026-05-12",
          date_to: "2026-05-26",
        },
        summary: {
          primary_metric: "cpi",
          value: 0.49,
          benchmark: 0.9,
          delta_pct: -45.6,
          spend: 7424,
          installs: 10779,
          revenue: null,
          status: "on_target",
        },
        sections: [
          {
            type: "situation",
            title: "Portfolio State",
            severity: "positive",
            items: [
              {
                text: "6 of 8 active campaigns below $0.90 cap; blended CPI $0.49 is 45% below benchmark",
              },
            ],
          },
        ],
      },
      suggestions: [],
      trace_id: "trace-test-legacy",
      tool_calls: [],
      evidence_summary: {},
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(
      await screen.findByText(
        "6 of 8 active campaigns below $0.90 cap; blended CPI $0.49 is 45% below benchmark",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Legacy markdown fallback content")).not.toBeInTheDocument();
  });

  it("renders all-lens canonical sections with CPI-specific formatting", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Markdown fallback content",
      insight_card: {
        schema_version: "v1",
        title: "UA Situation Card - all lenses",
        scope: {
          game: "pusoydn_id",
          geo: "ID",
          platform: null,
          view_type: "campaign",
          analysis_lens: "all",
          metric_preset: "cpi",
          date_from: "2026-05-12",
          date_to: "2026-05-26",
        },
        summary: {
          primary_metric: "cpi",
          value: 1.24,
          benchmark: 0.9,
          delta_pct: 37.8,
          spend: 16288.77,
          installs: 13137,
          revenue: null,
          status: "above_target",
        },
        sections: [
          {
            type: "situation",
            title: "Campaign lens",
            severity: "warning",
            items: [{ text: "Portfolio CPI is above cap." }],
          },
          {
            type: "diagnosis",
            title: "Adset lens",
            severity: "positive",
            items: [{ label: "Winner", text: "Arranging adsets are strongest." }],
          },
          {
            type: "risk",
            title: "Creative lens",
            severity: "critical",
            items: [{ label: "Fatigue", text: "Animation creative has CTI failure." }],
          },
          {
            type: "recommendation",
            title: "Create New",
            severity: "warning",
            items: [{ label: "T1", text: "Launch new iOS arranging test." }],
          },
        ],
      },
      suggestions: [],
      trace_id: "trace-test-all-lens",
      tool_calls: [],
      evidence_summary: {},
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("All lenses")).toBeInTheDocument();
    expect(screen.getByText("Above Cap")).toBeInTheDocument();
    expect(screen.getByText("CPI $1.24")).toBeInTheDocument();
    expect(screen.getByText("Cap $0.90")).toBeInTheDocument();
    expect(screen.getByText("$16,289")).toBeInTheDocument();
    expect(screen.getByText("13,137")).toBeInTheDocument();
    expect(screen.getByText("Campaign lens")).toBeInTheDocument();
    expect(screen.getByText("Adset lens")).toBeInTheDocument();
    expect(screen.getByText("Creative lens")).toBeInTheDocument();
    expect(screen.getByText("Launch new iOS arranging test.")).toBeInTheDocument();
  });

  it("disables invalid campaign suggestions when source adset is unresolved", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Insight content",
      suggestions: [
        {
          suggestionId: "bad_suggestion",
          sourceLevel: "adset",
          sourceAdAccountId: "act_1",
          sourceCampaignId: "120252386693890197",
          sourceAdsetId: "120252386693890197",
          sourceAdIds: [],
          reason: "Bad model output.",
          batchName: "Bad batch",
          trigger: {
            code: "T4",
            label: "Kill candidate",
            severity: "critical",
          },
        },
      ],
      trace_id: "trace-test",
      tool_calls: [],
      evidence_summary: {},
    });
    const openSpy = vi.spyOn(window, "open").mockReturnValue({} as Window);

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("Bad batch")).toBeInTheDocument();
    expect(screen.getByText("Kill candidate")).toBeInTheDocument();
    expect(screen.getByText("Source adset unresolved; regenerate insight")).toBeInTheDocument();

    const createButton = screen.getByRole("button", { name: /create campaign/i });
    expect(createButton).toBeDisabled();
    expect(openSpy).not.toHaveBeenCalled();

    openSpy.mockRestore();
  });

  it("disables insight button with hint when no data", async () => {
    getUaPerformanceDetailApiMock.mockResolvedValue({
      metadata: { total: 0, page: 1, page_size: 10, total_pages: 1 },
      items: [],
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const insightButton = screen.getByRole("button", { name: /insight/i });
    expect(insightButton).toBeDisabled();
    expect(insightButton).toHaveAttribute("title", "Không đủ data để phân tích");
    expect(screen.getByText("Không đủ data để phân tích")).toBeInTheDocument();
  });

  it("redirects to campaign creator when clicking Tạo Camp button", async () => {
    // Reset/setup default keys for facebook
    mockKeys.workspace.manageAdAccounts = [
      { id: "act_1", name: "Account 1", type: "facebook" as const },
    ];

    const { rerender } = render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    // Wait for initial async state updates to settle
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const createCampButton = screen.getByRole("button", { name: /tạo camp/i });
    expect(createCampButton).toBeInTheDocument();

    // Click button and verify it redirects to facebook creator route
    fireEvent.click(createCampButton);
    expect(mockPush).toHaveBeenCalledWith(
      "/fb/campaign-creator/?workspaceCode=workspace_1&adAccountId=act_1",
    );

    // Clear mock calls to prepare for Google test
    mockPush.mockClear();

    // Dynamically change type to google
    mockKeys.workspace.manageAdAccounts = [
      { id: "act_1", name: "Account 1", type: "google" as const },
    ];

    // Rerender to apply mock keys
    rerender(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    // Wait for the re-rendered async state updates to settle
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    const createCampButtonGoogle = screen.getByRole("button", { name: /tạo camp/i });
    fireEvent.click(createCampButtonGoogle);
    expect(mockPush).toHaveBeenCalledWith(
      "/gg/campaign-creator/?workspaceCode=workspace_1&adAccountId=act_1",
    );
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
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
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
    const draftKey = new URL(targetUrl, "http://localhost").searchParams.get(
      "suggestions_draft_key",
    );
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
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const testInsightButton = screen.getByRole("button", { name: /^test insight$/i });
    fireEvent.click(testInsightButton);

    await screen.findByText(/Simulated Test/i);
    expect(screen.getByText("CPI $4.20")).toBeInTheDocument();
    expect(screen.getByText("Cap $5.00")).toBeInTheDocument();
    expect(screen.getByText("Create New")).toBeInTheDocument();
    expect(screen.getByText("Test cross-pollination")).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
    expect(screen.getAllByText("Test_AllAds_Source_A")).toHaveLength(2);

    const cachedInsight = JSON.parse(
      localStorage.getItem("smart_dashboard_insight_default") || "{}",
    );
    expect(cachedInsight.insightCard?.title).toBe(
      "UA Situation Card — Simulated Test — 2026-05-25",
    );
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
    expect(
      cachedInsight.suggestions?.map((suggestion: any) => ({
        source: suggestion.sourceAdsetId,
        target: suggestion.target?.targetAdsetId,
      })),
    ).toEqual([
      { source: "120242463410620705", target: "120230395923980705" },
      { source: "120242463410620705", target: "120242463410620705" },
      { source: "120230395923980705", target: "120242463410620705" },
      { source: "120230395923980705", target: "120230395923980705" },
    ]);

    openSpy.mockRestore();
    process.env.NEXT_PUBLIC_ENVIRONMENT = previousEnv;
  });
});
