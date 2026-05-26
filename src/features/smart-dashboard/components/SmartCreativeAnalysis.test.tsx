import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

import SmartCreativeAnalysis from "./SmartCreativeAnalysis";

const getUaPerformanceDetailApiMock = vi.fn();
const getUaPerformanceDailyApiMock = vi.fn();
const getUaPerformanceGroupApiMock = vi.fn();
const generateInsightApiMock = vi.fn();
const listInsightRunsApiMock = vi.fn();
const getInsightRunApiMock = vi.fn();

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
    listInsightRunsApi: listInsightRunsApiMock,
    getInsightRunApi: getInsightRunApiMock,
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
    listInsightRunsApiMock.mockResolvedValue({
      items: [],
      limit: 20,
      offset: 0,
      has_more: false,
    });
    getInsightRunApiMock.mockResolvedValue({
      success: true,
      insights: "Historical insight content",
      suggestions: [],
      trace_id: "trace-history",
      tool_calls: [],
      evidence_summary: {},
      insight_card: null,
      cache: {
        hit: true,
        run_id: "run-history-1",
        business_date: "2026-05-26",
        status: "success",
        force: false,
      },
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
    expect(screen.getByRole("button", { name: /^insight$/i })).toBeInTheDocument();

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

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalled());
  });

  it("shows elapsed time while waiting for insight results", async () => {
    generateInsightApiMock.mockReturnValueOnce(new Promise(() => {}));

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());

    vi.useFakeTimers();
    try {
      fireEvent.click(insightButton);
      expect(screen.getByText("Generating insight... 00:00")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(7000);
      });

      expect(screen.getByText("Generating insight... 00:07")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Insight 00:07/i })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("loads cached insight when rendered as the insight surface", async () => {
    const previousEnv = process.env.NEXT_PUBLIC_ENVIRONMENT;
    process.env.NEXT_PUBLIC_ENVIRONMENT = "qc";
    localStorage.setItem(
      "smart_dashboard_insight_default",
      JSON.stringify({
        status: "success",
        content: "Cached insight content",
        insightCard: null,
        suggestions: [],
        cache: null,
        traceId: "cached-trace",
        updatedAt: new Date().toISOString(),
        snapshot: {
          viewType: "campaign",
          metricPreset: "cpi",
          filters: { game: "", geo: "", platform: "" },
          dateFrom: "",
          dateTo: "",
        },
      }),
    );

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        surface="insight"
        autoRunInsight
      />,
    );
    process.env.NEXT_PUBLIC_ENVIRONMENT = previousEnv;

    expect(screen.getByRole("button", { name: /^insight$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^test insight$/i })).toBeInTheDocument();
    expect(screen.queryByText("Custom Analysis")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Search campaign name...")).not.toBeInTheDocument();
    expect(await screen.findByText("Cached insight content")).toBeInTheDocument();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /open in chat/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });

  it("does not auto-generate insight when the insight cache is missing", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        surface="insight"
        autoRunInsight
      />,
    );

    expect(screen.getByRole("button", { name: /^insight$/i })).toBeInTheDocument();
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
    expect(generateInsightApiMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Insight content")).not.toBeInTheDocument();
  });

  it("loads a historical insight run from the 7-day game history", async () => {
    listInsightRunsApiMock.mockResolvedValueOnce({
      items: [
        {
          run_id: "run-history-1",
          status: "success",
          is_latest: true,
          instance_id: "default",
          game: "cacheta_br",
          geo: "BR",
          platform: "ios",
          view_type: "campaign",
          metric_preset: "cpi",
          date_from: "2026-05-11",
          date_to: "2026-05-25",
          business_date: "2026-05-26",
          title: "UA Situation Card",
          summary: { primary_metric: "cpi", status: "above_target" },
          suggestions_count: 2,
          trace_id: "trace-history",
          created_at: "2026-05-26T10:00:00",
          completed_at: "2026-05-26T10:01:00",
        },
      ],
      limit: 20,
      offset: 0,
      has_more: false,
    });

    render(
      <SmartCreativeAnalysis
        filters={{ game: "cacheta_br", geo: "BR", platform: "ios" }}
        dateRange={undefined}
        surface="insight"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /insight history/i }));

    await waitFor(() =>
      expect(listInsightRunsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({
          game: "cacheta_br",
          limit: 20,
          offset: 0,
        }),
      ),
    );
    expect(listInsightRunsApiMock.mock.calls[0]?.[0]).toMatchObject({
      dateFrom: expect.any(String),
      dateTo: expect.any(String),
    });

    fireEvent.click(await screen.findByRole("button", { name: /UA Situation Card/i }));

    await waitFor(() => expect(getInsightRunApiMock).toHaveBeenCalledWith("run-history-1"));
    expect(await screen.findByText("Historical insight content")).toBeInTheDocument();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
  });

  it("does not load cached insight after 24 hours", async () => {
    localStorage.setItem(
      "smart_dashboard_insight_default",
      JSON.stringify({
        status: "success",
        content: "Expired cached insight",
        insightCard: null,
        suggestions: [],
        cache: null,
        traceId: "expired-trace",
        updatedAt: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
        snapshot: {
          viewType: "campaign",
          metricPreset: "cpi",
          filters: { game: "", geo: "", platform: "" },
          dateFrom: "",
          dateTo: "",
        },
      }),
    );

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        surface="insight"
        autoRunInsight
      />,
    );

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
    expect(screen.queryByText("Expired cached insight")).not.toBeInTheDocument();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
  });

  it("regenerates instead of using an expired cached insight", async () => {
    localStorage.setItem(
      "smart_dashboard_insight_default",
      JSON.stringify({
        status: "success",
        content: "Expired cached insight",
        insightCard: null,
        suggestions: [],
        cache: null,
        traceId: "expired-trace",
        updatedAt: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
        snapshot: {
          viewType: "campaign",
          metricPreset: "cpi",
          filters: { game: "", geo: "", platform: "" },
          dateFrom: "",
          dateTo: "",
        },
      }),
    );

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    await waitFor(() => expect(generateInsightApiMock).toHaveBeenCalledTimes(1));
    expect(screen.queryByText("Expired cached insight")).not.toBeInTheDocument();
    expect(await screen.findByText("Insight content")).toBeInTheDocument();
  });

  it("renders the insight surface without analysis chrome or summary metadata", async () => {
    localStorage.setItem(
      "smart_dashboard_insight_default",
      JSON.stringify({
        status: "success",
        content: "Fallback content",
        insightCard: {
          schema_version: "v1",
          title: "UA Situation Card - Hidden Header",
          scope: {
            game: "cacheta_br",
            geo: "BR",
            platform: null,
            view_type: "campaign",
            analysis_lens: "all",
            metric_preset: "cpi",
            date_from: "2025-07-31",
            date_to: "2025-08-30",
          },
          summary: {
            primary_metric: "cpi",
            value: 0.104,
            benchmark: 0.104,
            delta_pct: 0,
            spend: 2065.41,
            installs: 19846,
            revenue: null,
            status: "on_target",
          },
          sections: [
            {
              type: "diagnosis",
              title: "Key Drivers",
              severity: "neutral",
              items: [{ text: "Driver text stays visible." }],
            },
          ],
        },
        suggestions: [],
        cache: {
          hit: true,
          run_id: "run_content_only",
          business_date: "2025-08-30",
          status: "success",
          generated_at: "2025-08-30T12:00:00.000Z",
        },
        traceId: "trace-content-only",
        updatedAt: new Date().toISOString(),
        snapshot: {
          viewType: "campaign",
          metricPreset: "cpi",
          filters: { game: "", geo: "", platform: "" },
          dateFrom: "",
          dateTo: "",
        },
      }),
    );

    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        surface="insight"
        autoRunInsight
      />,
    );

    expect(await screen.findByText("Key Drivers")).toBeInTheDocument();
    expect(screen.getByText("Driver text stays visible.")).toBeInTheDocument();
    expect(screen.getByText(/^Generated /)).toBeInTheDocument();
    expect(screen.getByText("Cached")).toBeInTheDocument();
    expect(screen.queryByText("UA Situation Card - Hidden Header")).not.toBeInTheDocument();
    expect(screen.queryByText("UA Situation Card - Hidden Header")).not.toBeInTheDocument();
    expect(screen.queryByText("Metric")).not.toBeInTheDocument();
    expect(screen.queryByText("Benchmark")).not.toBeInTheDocument();
    expect(screen.queryByText("Spend")).not.toBeInTheDocument();
    expect(screen.queryByText("Installs")).not.toBeInTheDocument();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
  });

  it("keeps the analysis surface free of insight controls", async () => {
    render(
      <SmartCreativeAnalysis
        filters={{ game: "", geo: "", platform: "" }}
        dateRange={undefined}
        surface="analysis"
      />,
    );

    expect(screen.queryByRole("button", { name: /^insight$/i })).not.toBeInTheDocument();
    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
    expect(generateInsightApiMock).not.toHaveBeenCalled();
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

  it("renders structured insight card as fragmented decision blocks", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Markdown fallback content",
      insight_card: {
        schema_version: "v1",
        title: "UA Situation Card - fragmented",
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
        sections: [
          {
            type: "diagnosis",
            title: "Diagnosis block",
            severity: "warning",
            items: [{ label: "Driver", text: "**FAKE ADGROUP #167** drives high CPI." }],
          },
          {
            type: "recommendation",
            title: "Top Actions",
            severity: "positive",
            items: [
              {
                label: "Scale",
                text: "SCALE FAKE ADGROUP #116 by 30% — CPI $0.0701 well below benchmark.",
              },
            ],
          },
        ],
        notes: ["One note stays attached to the card."],
      },
      suggestions: [],
      trace_id: "trace-test-fragmented",
      tool_calls: [],
      evidence_summary: {},
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("UA Situation Card - fragmented")).toBeInTheDocument();
    expect(screen.getByText("Scope")).toBeInTheDocument();
    expect(screen.getByText("Primary metric")).toBeInTheDocument();
    expect(screen.getByText("Target cap")).toBeInTheDocument();
    expect(screen.getByText("Volume")).toBeInTheDocument();
    expect(screen.getByText("Evidence")).toBeInTheDocument();
    expect(screen.getByText("Diagnosis block")).toBeInTheDocument();
    expect(screen.getByText("FAKE ADGROUP #167").tagName).toBe("STRONG");
    expect(screen.getByText("drives high CPI.")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Recommended actions" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Scale SCALE FAKE ADGROUP #116/ })).toBeInTheDocument();
    expect(screen.getByText("One note stays attached to the card.")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Insight sections" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem", { name: /Insight section/ })).toHaveLength(2);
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

  it("renders structured insight metadata as hints instead of noisy card text", async () => {
    generateInsightApiMock.mockResolvedValueOnce({
      success: true,
      insights: "Markdown fallback content",
      insight_card: {
        schema_version: "v1",
        title: "UA Situation Card - cacheta_br",
        scope: {
          game: "cacheta_br",
          geo: "BR",
          platform: null,
          view_type: "campaign",
          analysis_lens: "all",
          metric_preset: "cpi",
          date_from: "2025-07-31",
          date_to: "2025-08-30",
        },
        summary: {
          primary_metric: "cpi",
          value: 0.104,
          benchmark: 0.104,
          delta_pct: 0,
          spend: 2065.41,
          installs: 19846,
          revenue: null,
          status: "on_target",
        },
        sections: [
          {
            type: "diagnosis",
            title: "Key Drivers",
            severity: "neutral",
            items: [
              {
                text: "FAKE ADGROUP #167 [adset: 100000000811,budget: 0,status: unknown,account: ] drives highest CPI ($0.1477, +42% vs benchmark) due to elevated CPM.",
                metric_value: 0.1477,
                benchmark: 0.104,
                entity_type: "adset",
                entity_id: "100000000811",
                action: "reduce",
              },
            ],
          },
        ],
      },
      suggestions: [
        {
          suggestionId: "suggestion_scale",
          sourceLevel: "adset",
          sourceAdAccountId: "act_1",
          sourceCampaignId: "100000000055",
          sourceAdsetId: "100000000550",
          sourceAdIds: ["ad_1", "ad_2"],
          reason: "Best performer at $0.0701 CPI - scale 30% into BR AND",
          batchName: "SCALE_TOP_ADSET",
          target: {
            targetLevel: "adset",
            targetAdsetId: "120250561955520197",
          },
          trigger: {
            code: "T1",
            label: "Unexploited winning creative",
            severity: "positive",
            evidence: "CPI $0.0701 vs benchmark $0.104",
          },
        },
      ],
      trace_id: "trace-test-clean-card",
      tool_calls: [],
      evidence_summary: {},
    });

    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    await waitFor(() => expect(insightButton).not.toBeDisabled());
    fireEvent.click(insightButton);

    expect(await screen.findByText("Scale top adset")).toBeInTheDocument();
    expect(screen.queryByText("SCALE_TOP_ADSET")).not.toBeInTheDocument();
    expect(screen.queryByText(/Adset 100000000550/)).not.toBeInTheDocument();
    expect(screen.getByText("T1")).toBeInTheDocument();
    expect(screen.queryByText("Unexploited winning creative")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hints" })).not.toBeInTheDocument();
    const hintsButton = screen.getByRole("button", { name: "Suggestion details" });
    expect(hintsButton).not.toHaveAttribute("title");
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Adset 100000000550 · Campaign 100000000055"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Source level: adset"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Ad account: act_1"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Source ads: ad_1, ad_2"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Target adset: 120250561955520197"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Trigger: T1"),
    );
    expect(hintsButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Evidence: CPI $0.0701 vs benchmark $0.104"),
    );

    expect(screen.getByText(/FAKE ADGROUP #167 drives highest CPI/)).toBeInTheDocument();
    expect(screen.queryByText(/\[adset:/)).not.toBeInTheDocument();
    expect(
      screen.getByTitle("[adset: 100000000811,budget: 0,status: unknown,account: ]"),
    ).toBeInTheDocument();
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
    expect(screen.getByText("T4")).toBeInTheDocument();
    expect(screen.queryByText("Kill candidate")).not.toBeInTheDocument();
    const unresolvedHintButton = screen.getByRole("button", { name: "Suggestion details" });
    expect(unresolvedHintButton).not.toHaveAttribute("title");
    expect(unresolvedHintButton).toHaveAttribute(
      "data-technical-hint",
      expect.stringContaining("Trigger: T4 - Kill candidate"),
    );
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

    const insightButton = screen.getByRole("button", { name: /^insight$/i });
    expect(insightButton).toBeDisabled();
    expect(insightButton).toHaveAttribute("title", "Không đủ data để phân tích");
    expect(screen.getAllByText("Không đủ data để phân tích")).toHaveLength(1);
  });

  it("does not render the header create campaign shortcut", async () => {
    render(
      <SmartCreativeAnalysis filters={{ game: "", geo: "", platform: "" }} dateRange={undefined} />,
    );

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());

    expect(screen.queryByRole("button", { name: /tạo camp/i })).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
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
    expect(screen.getAllByText("T1").length).toBeGreaterThan(0);
    expect(screen.queryByText("Unexploited winner")).not.toBeInTheDocument();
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
