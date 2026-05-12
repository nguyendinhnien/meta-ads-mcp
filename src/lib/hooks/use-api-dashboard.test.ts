import { renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach, vi } from "vitest";

import axiosInstance from "@/lib/axios-instance";
import { useDashboardApi } from "./use-api-dashboard";

const mockUseKeys = vi.fn();
const mockUseV2Scope = vi.fn();

vi.mock("@/providers/keys-provider", () => ({
  useKeys: () => mockUseKeys(),
}));

vi.mock("@/features/v2-scope/use-v2-scope", () => ({
  useV2Scope: () => mockUseV2Scope(),
}));

describe("useDashboardApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(axiosInstance, "get").mockResolvedValue({
      data: { summary: {}, daily_metrics: [] },
    } as never);
    vi.spyOn(axiosInstance, "post").mockResolvedValue({
      data: {},
    } as never);
  });

  it("uses cross-workspace scope as request source-of-truth when available", async () => {
    mockUseKeys.mockReturnValue({
      keys: {
        workspace: { manageAdAccounts: [{ id: "legacy_act", name: "legacy", type: "facebook" }] },
        userInfo: { manageGames: ["legacy_game"] },
        games: [{ appNameID: "legacy_game", appName: "legacy.app" }],
      },
    });
    mockUseV2Scope.mockReturnValue({
      selectedWorkspaceCode: "WS_NEW",
      selectedAdAccountId: "ACT_NEW",
      adAccountOptionsByWorkspace: {
        WS_NEW: [
          { adAccountId: "ACT_NEW", label: "ACT_NEW" },
          { adAccountId: "ACT_NEW_2", label: "ACT_NEW_2" },
        ],
      },
      gameOptions: [
        { game_id: "game_1", app_name: "app.new.one", scope: "active" },
        { game_id: "game_2", app_name: "app.new.two", scope: "cross_jwt", workspace_code: "WS_NEW" },
      ],
      hasCrossWorkspaceScope: true,
      setScope: vi.fn(),
      workspaceOptions: [],
    });

    const { result } = renderHook(() => useDashboardApi());
    await result.current.getUaOverallApi({
      start_date: "2026-05-01",
      end_date: "2026-05-02",
    });

    const getMock = vi.mocked(axiosInstance.get);
    expect(getMock).toHaveBeenCalledTimes(1);
    const [, config] = getMock.mock.calls[0];
    expect(config?.params).toMatchObject({
      workspace_code: "WS_NEW",
      ad_account_id: "ACT_NEW",
      manage_games: ["app.new.one", "app.new.two"],
      manage_accounts: ["ACT_NEW", "ACT_NEW_2"],
    });
  });

  it("falls back to legacy keys-derived scope when cross-workspace scope is unavailable", async () => {
    mockUseKeys.mockReturnValue({
      keys: {
        workspace: {
          workspaceCode: "WS_LEGACY",
          manageGames: ["game_1"],
          manageAdAccounts: [{ id: "ACT_LEGACY", name: "act", type: "facebook" }],
        },
        userInfo: { manageGames: ["game_1", "game_2"] },
        games: [
          { appNameID: "game_1", appName: "legacy.app.one" },
          { appNameID: "game_2", appName: "legacy.app.two" },
        ],
      },
    });
    mockUseV2Scope.mockReturnValue({
      selectedWorkspaceCode: "WS_LEGACY",
      selectedAdAccountId: "ACT_LEGACY",
      adAccountOptionsByWorkspace: {},
      gameOptions: [],
      hasCrossWorkspaceScope: false,
      setScope: vi.fn(),
      workspaceOptions: [],
    });

    const { result } = renderHook(() => useDashboardApi());
    await result.current.getUaOverallApi({
      start_date: "2026-05-01",
      end_date: "2026-05-02",
    });

    const getMock = vi.mocked(axiosInstance.get);
    const [, config] = getMock.mock.calls[0];
    expect(config?.params).toMatchObject({
      workspace_code: "WS_LEGACY",
      ad_account_id: "ACT_LEGACY",
      manage_games: ["legacy.app.one"],
      manage_accounts: ["ACT_LEGACY"],
    });
  });
});

