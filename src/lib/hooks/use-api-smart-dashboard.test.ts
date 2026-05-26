import { renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach, vi } from "vitest";

import axiosInstance from "@/lib/axios-instance";
import { useDashboardApi } from "./use-api-smart-dashboard";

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
    });
    expect(config?.params.manage_accounts).toBeUndefined();
  });

  it("scan_all scope omits workspace and account fields when no account list is selected", async () => {
    mockUseKeys.mockReturnValue({
      keys: {
        workspace: { manageAdAccounts: [] },
        userInfo: { manageGames: [] },
        games: [],
      },
    });
    mockUseV2Scope.mockReturnValue({
      selectedWorkspaceCode: "WS_A",
      selectedAdAccountId: "ACT_A1",
      adAccountOptionsByWorkspace: {
        WS_A: [
          { adAccountId: "ACT_A1", label: "ACT_A1" },
          { adAccountId: "ACT_A2", label: "ACT_A2" },
        ],
        WS_B: [{ adAccountId: "ACT_B1", label: "ACT_B1" }],
      },
      gameOptions: [
        { game_id: "g1", app_name: "app.one", scope: "active" },
        { game_id: "g2", app_name: "app.two", scope: "cross_jwt" },
      ],
      hasCrossWorkspaceScope: true,
      setScope: vi.fn(),
      workspaceOptions: [],
    });

    const { result } = renderHook(() => useDashboardApi({ scope: "scan_all" }));
    await result.current.getUaOverallApi({
      start_date: "2026-05-01",
      end_date: "2026-05-02",
    });

    const getMock = vi.mocked(axiosInstance.get);
    const [, config] = getMock.mock.calls[0];
    expect(config?.params.workspace_code).toBeUndefined();
    expect(config?.params.ad_account_id).toBeUndefined();
    expect(config?.params.manage_games).toEqual(["app.one", "app.two"]);
    expect(config?.params.manage_accounts).toBeUndefined();
  });

  it("scan_all scope sends selected account ids through ad_account_id", async () => {
    mockUseKeys.mockReturnValue({
      keys: {
        workspace: { manageAdAccounts: [] },
        userInfo: { manageGames: [] },
        games: [],
      },
    });
    mockUseV2Scope.mockReturnValue({
      selectedWorkspaceCode: "WS_A",
      selectedAdAccountId: "ACT_A1",
      adAccountOptionsByWorkspace: {},
      gameOptions: [
        { game_id: "g1", app_name: "app.one", scope: "active" },
      ],
      hasCrossWorkspaceScope: true,
      setScope: vi.fn(),
      workspaceOptions: [],
    });

    const { result } = renderHook(() =>
      useDashboardApi({ scope: "scan_all", selectedAdAccountIds: ["ACT_A1", "ACT_A2"] }),
    );
    await result.current.getUaPerformanceDetailApi({
      start_date: "2026-05-01",
      end_date: "2026-05-02",
      target_type: "campaign",
    });

    const getMock = vi.mocked(axiosInstance.get);
    const [, config] = getMock.mock.calls[0];
    expect(config?.params.workspace_code).toBeUndefined();
    expect(config?.params.ad_account_id).toEqual(["ACT_A1", "ACT_A2"]);
    expect(config?.params.manage_games).toEqual(["app.one"]);
    expect(config?.params.manage_accounts).toBeUndefined();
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
    });
    expect(config?.params.manage_accounts).toBeUndefined();
  });
});
