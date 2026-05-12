import axiosInstance from "@/lib/axios-instance";
import { useKeys } from "@/providers/keys-provider";
import { useMemo } from "react";
import qs from "qs";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import type {
  UaDashboardChartData,
  UaDashboardPerformanceDetailResponseDto,
  UaDashboardResponseDto,
} from "@/lib/type-dashboard";
import type {
  UaOverallRequestDto,
  UaPerformanceRequestDto,
} from "./use-api-dashboard";

const generateBaseDashboardApiUrl = () => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v1/dashboard`;
};

function mapSummaryToKpis(summary: any) {
  if (!summary) return [];

  return [
    {
      label: "Spend",
      value: summary.spend?.value ?? 0,
      lastPeriod: summary.spend?.last_period ?? 0,
      changePct: summary.spend?.change_pct ?? 0,
    },
    {
      label: "CPD",
      value: summary.cpd?.value ?? 0,
      lastPeriod: summary.cpd?.last_period ?? 0,
      changePct: summary.cpd?.change_pct ?? 0,
    },
    {
      label: "ROAS 0",
      value: summary.roas_0?.value ?? 0,
      lastPeriod: summary.roas_0?.last_period ?? 0,
      changePct: summary.roas_0?.change_pct ?? 0,
    },
    {
      label: "ROAS 1",
      value: summary.roas_1?.value ?? 0,
      lastPeriod: summary.roas_1?.last_period ?? 0,
      changePct: summary.roas_1?.change_pct ?? 0,
    },
    {
      label: "ROAS 3",
      value: summary.roas_3?.value ?? 0,
      lastPeriod: summary.roas_3?.last_period ?? 0,
      changePct: summary.roas_3?.change_pct ?? 0,
    },
    {
      label: "ROAS 7",
      value: summary.roas_7?.value ?? 0,
      lastPeriod: summary.roas_7?.last_period ?? 0,
      changePct: summary.roas_7?.change_pct ?? 0,
    },
  ];
}

function mapDailyMetricToChartData(raw: any): UaDashboardChartData {
  return {
    date: raw.date,
    spend: raw.spend ?? 0,
    cpd: raw.cpd ?? 0,
    roas0: raw.roas_0 ?? 0,
    roas1: raw.roas_1 ?? 0,
    roas3: raw.roas_3 ?? 0,
    roas7: raw.roas_7 ?? 0,
    roas15: raw.roas_15 ?? 0,
    roas30: raw.roas_30 ?? 0,
    cv0: raw.cv_0 ?? 0,
    cv1: raw.cv_1 ?? 0,
    cv3: raw.cv_3 ?? 0,
    cv7: raw.cv_7 ?? 0,
    arpd0: raw.arpd_0 ?? 0,
    arpd1: raw.arpd_1 ?? 0,
    arpd3: raw.arpd_3 ?? 0,
    arpd7: raw.arpd_7 ?? 0,
    arppd0: raw.arppd_0 ?? 0,
    arppd1: raw.arppd_1 ?? 0,
    arppd3: raw.arppd_3 ?? 0,
    arppd7: raw.arppd_7 ?? 0,
  };
}

// Dedicated v2 smart-dashboard API hook.
// Keep legacy /dashboard behavior untouched in useDashboardApi.
export function useDashboardApiV2() {
  const { keys } = useKeys();
  const {
    allGameOptions,
    adAccountOptionsByWorkspace,
    hasCrossWorkspaceScope,
  } = useV2Scope();

  const sharedParams = useMemo(() => {
    if (hasCrossWorkspaceScope) {
      const allManageAccounts = Array.from(
        new Set(
          Object.values(adAccountOptionsByWorkspace)
            .flat()
            .map((adAccount) => adAccount.adAccountId),
        ),
      );
      return {
        workspace_code: undefined,
        ad_account_id: undefined,
        manage_games: allGameOptions.map((game) => game.app_name),
        manage_accounts: allManageAccounts,
      };
    }

    const userGames = keys.userInfo?.manageGames ?? [];
    const workspaceGames = keys.workspace?.manageGames ?? [];
    const overlappedGames = userGames.filter((gameId) => workspaceGames.includes(gameId));
    const gameNames = keys.games
      ?.filter((game) => overlappedGames.includes(game.appNameID))
      .map((game) => game.appName) ?? [];

    return {
      workspace_code: keys.workspace?.workspaceCode || undefined,
      ad_account_id: keys.workspace?.manageAdAccounts?.[0]?.id || undefined,
      manage_games: gameNames,
      manage_accounts: keys.workspace?.manageAdAccounts.map((a) => a.id) ?? [],
    };
  }, [
    hasCrossWorkspaceScope,
    allGameOptions,
    adAccountOptionsByWorkspace,
    keys.userInfo?.manageGames,
    keys.workspace?.manageGames,
    keys.workspace?.manageAdAccounts,
    keys.workspace?.workspaceCode,
    keys.games,
  ]);

  const getUaOverallApi = async (
    request: UaOverallRequestDto,
  ): Promise<UaDashboardResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/overrall`;
    const response = await axiosInstance.get(url, {
      params: {
        ...request,
        workspace_code: sharedParams.workspace_code,
        ad_account_id: sharedParams.ad_account_id,
        manage_games: sharedParams.manage_games,
        manage_accounts: sharedParams.manage_accounts,
      },
      paramsSerializer: (params) =>
        qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
    });

    const raw = response.data;
    return {
      kpiMetrics: mapSummaryToKpis(raw.summary),
      chartData: (raw.daily_metrics ?? []).map(mapDailyMetricToChartData),
    };
  };

  const getUaPerformanceDetailApi = async (
    request: UaPerformanceRequestDto,
  ): Promise<UaDashboardPerformanceDetailResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/performance`;
    const response = await axiosInstance.get(url, {
      params: {
        ...request,
        workspace_code: sharedParams.workspace_code,
        ad_account_id: sharedParams.ad_account_id,
        manage_games: sharedParams.manage_games,
        manage_accounts: sharedParams.manage_accounts,
      },
      paramsSerializer: (params) =>
        qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
    });

    return response.data;
  };

  return {
    getUaOverallApi,
    getUaPerformanceDetailApi,
  };
}
