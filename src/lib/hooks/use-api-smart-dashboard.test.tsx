import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import axiosInstance from "@/lib/axios-instance";
import { useDashboardApi } from "./use-api-smart-dashboard";

vi.mock("@/lib/axios-instance", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("workspaceCode=workspace_1&adAccountId=act_1"),
}));

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => ({
    keys: {
      games: [],
      workspace: { manageGames: [] },
      userInfo: { manageGames: [] },
    },
  }),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => ({
    selectedWorkspaceCode: "workspace_1",
    selectedAdAccountId: "act_1",
    gameOptions: [],
    hasCrossWorkspaceScope: true,
  }),
}));

const mockedAxios = vi.mocked(axiosInstance);

describe("useDashboardApi generateInsightApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = "https://api.example.test";
  });

  it("polls queued async insight runs until backend returns a completed result", async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        success: false,
        insights: null,
        suggestions: [],
        cache: {
          hit: false,
          run_id: "run_1",
          status: "queued",
          retry_after_seconds: 0,
        },
      },
    });
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        insights: "Completed insight",
        suggestions: [],
        cache: {
          hit: false,
          run_id: "run_1",
          status: "success",
        },
      },
    });

    const { result } = renderHook(() => useDashboardApi());

    const response = await result.current.generateInsightApi({
      instanceId: "default",
      viewType: "campaign",
      metricPreset: "cpi",
      filters: { game: "pusoydn_id", geo: "ID", platform: "iOS" },
      date_range: { from: "2026-05-11", to: "2026-05-25" },
      async: true,
      force: false,
    });

    expect(response.insights).toBe("Completed insight");
    expect(mockedAxios.post).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/dashboard/insights/generate",
      expect.objectContaining({ async: true }),
      expect.any(Object),
    );
    expect(mockedAxios.get).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/dashboard/insights/runs/run_1",
      expect.objectContaining({
        params: {},
      }),
    );
  });
});

describe("useDashboardApi insight run history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = "https://api.example.test";
  });

  it("lists insight runs with the backend history query contract", async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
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
      },
    });

    const { result } = renderHook(() => useDashboardApi());

    const response = await result.current.listInsightRunsApi({
      game: "cacheta_br",
      dateFrom: "2026-05-20",
      dateTo: "2026-05-26",
      limit: 20,
      offset: 0,
    });

    expect(response.items).toHaveLength(1);
    expect(mockedAxios.get).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/dashboard/insights/runs",
      expect.objectContaining({
        params: {
          game: "cacheta_br",
          dateFrom: "2026-05-20",
          dateTo: "2026-05-26",
          limit: 20,
          offset: 0,
        },
        skipOptimizerScopeParams: true,
      }),
    );
  });

  it("loads an insight run detail by run id", async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        insights: "Historical insight",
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
      },
    });

    const { result } = renderHook(() => useDashboardApi());

    const response = await result.current.getInsightRunApi("run-history-1");

    expect(response.insights).toBe("Historical insight");
    expect(mockedAxios.get).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/dashboard/insights/runs/run-history-1",
      expect.objectContaining({
        params: {},
        skipOptimizerScopeParams: true,
      }),
    );
  });
});
