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
        params: {
          workspace_code: "workspace_1",
          ad_account_id: "act_1",
        },
      }),
    );
  });
});
