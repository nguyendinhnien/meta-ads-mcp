import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import SmartCreativeAnalysis from "./SmartCreativeAnalysis";

const getUaPerformanceDetailApiMock = vi.fn();
const getUaPerformanceDailyApiMock = vi.fn();
const getUaPerformanceGroupApiMock = vi.fn();

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: {
      workspace: {
        workspaceCode: "workspace_1",
        manageAdAccounts: [{ id: "act_1", name: "Account 1", type: "facebook" }],
        manageGames: [],
      },
      userInfo: { manageGames: [] },
      limits: [],
    },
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
  }),
}));

vi.mock("@/lib/hooks/use-api-dashboard", () => ({
  buildUaDashboardRequest: vi.fn(() => ({})),
  buildUaPerformanceRequest: vi.fn(() => ({})),
  useDashboardApi: () => ({
    getUaPerformanceDetailApi: getUaPerformanceDetailApiMock,
    getUaPerformanceDailyApi: getUaPerformanceDailyApiMock,
    getUaPerformanceGroupApi: getUaPerformanceGroupApiMock,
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
        filters={{ game: "", geo: "", platform: "", channel: "" }}
        dateRange={undefined}
        onRename={vi.fn()}
      />,
    );

    expect(screen.getByText("Custom Analysis")).toBeInTheDocument();
    expect(screen.getByText("Campaign")).toBeInTheDocument();
    expect(screen.getByText("ROAS-view")).toBeInTheDocument();
    expect(screen.getByTitle("Edit name")).toBeInTheDocument();
    expect(screen.getByTitle("Card actions")).toBeInTheDocument();

    await waitFor(() => expect(getUaPerformanceDetailApiMock).toHaveBeenCalled());
  });
});
