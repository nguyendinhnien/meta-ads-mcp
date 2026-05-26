import axiosInstance from "@/lib/axios-instance";
import { useKeys } from "@/providers/keys-provider";
import { format } from "date-fns";
import { useSearchParams } from "next/navigation";
import qs from "qs";
import { useMemo } from "react";
import type { DateRange } from "react-day-picker";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import {
  UaDashboardAiAnalysisResponseDto,
  UaDashboardBreakdownAnalysisResponseDto,
  UaDashboardBreakdownRawResponse,
  UaDashboardChartData,
  UaDashboardPerformanceDailyResponseDto,
  UaDashboardPerformanceDetailResponseDto,
  UaDashboardResponseDto,
  UaPerformanceBreakdownResponseDto,
  UaPerformanceGroupResponseDto,
} from "../type-dashboard";

const generateBaseDashboardApiUrl = () => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v1/dashboard`;
};

export type DashboardAdAccountInfo = {
  ad_account_id: string;
  workspace_code: string;
};

export type DashboardFilters = {
  game: string;
  geo: string;
  platform: string;
  //channel: string;
};

export type UaOverallRequestDto = {
  geo?: string;
  platform?: string;
  channel?: string;
  app_name?: string;
  role?: string;
  start_date: string;
  end_date: string;
};

export function buildUaDashboardRequest(
  filters: DashboardFilters,
  dateRange: DateRange | undefined,
): UaOverallRequestDto {
  const from = dateRange?.from ?? new Date();
  const to = dateRange?.to ?? new Date();

  return {
    geo: filters.geo || undefined,
    platform: filters.platform || undefined,
    //channel: filters.channel || undefined,
    app_name: filters.game || undefined,
    start_date: format(from, "yyyy-MM-dd"),
    end_date: format(to, "yyyy-MM-dd"),
  };
}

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

export type UaBreakdownRequestDto = {
  geo?: string;
  platform?: string;
  channel?: string;
  app_name?: string;
  role?: string;
  start_date: string;
  end_date: string;
};

function mapBreakdownResponse(
  raw: UaDashboardBreakdownRawResponse,
): UaDashboardBreakdownAnalysisResponseDto {
  return {
    geo: raw.geo_breakdown ?? {},
    channel: raw.channel_breakdown ?? {},
    platform: raw.platform_breakdown ?? {},
  };
}
export type UaPerformanceRequestDto = {
  geo?: string;
  platform?: string;
  channel?: string;
  app_name?: string;
  start_date: string;
  end_date: string;

  target_type: "campaign" | "adset" | "ad";
  page?: number;
  page_size?: number;
  search_name?: string;
  role?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
};

export function buildUaPerformanceRequest(
  base: UaOverallRequestDto,
  targetType: "campaign" | "adset" | "ad",
  options?: {
    page?: number;
    page_size?: number;
    search_name?: string;
    sort_by?: string;
    sort_order?: "asc" | "desc";
  },
): UaPerformanceRequestDto {
  return {
    ...base,
    target_type: targetType,
    page: options?.page ?? 1,
    page_size: options?.page_size ?? 50,
    search_name: options?.search_name,
    sort_by: options?.sort_by,
    sort_order: options?.sort_order,
  };
}

export type UaPerformanceGroupRequestDto = Omit<UaPerformanceRequestDto, "page" | "page_size">;

export type DashboardApiScope = "selected" | "scan_all";

export type GenerateInsightRequestDto = {
  instanceId: string;
  viewType: "campaign" | "adset" | "ad";
  metricPreset: string;
  filters: DashboardFilters;
  date_range: {
    from: string;
    to: string;
  };
  force?: boolean;
  async?: boolean;
};

export type AnalyzerCampaignSuggestionTarget = {
  targetLevel?: "adset";
  targetAdsetId: string;
};

export type AnalyzerCampaignSuggestionTrigger = {
  code: "T1" | "T2" | "T3" | "T4";
  label: string;
  severity?: "positive" | "warning" | "critical" | "neutral";
  evidence?: string | null;
};

export type AnalyzerCampaignSuggestion = {
  suggestionId: string;
  sourceLevel?: "adset";
  sourceAdAccountId?: string | null;
  sourceCampaignId?: string | null;
  sourceAdsetId: string;
  sourceAdIds: string[];
  reason: string;
  batchName?: string | null;
  target?: AnalyzerCampaignSuggestionTarget | null;
  trigger?: AnalyzerCampaignSuggestionTrigger | null;
};

export type InsightCardSeverity = "positive" | "warning" | "critical" | "neutral";

export type InsightCardV1 = {
  schema_version: "v1";
  title: string;
  scope: {
    game?: string | null;
    geo?: string | null;
    platform?: string | null;
    view_type: "campaign" | "adset" | "ad";
    analysis_lens?: "all" | null;
    metric_preset: "cpi" | "roas";
    date_from: string;
    date_to: string;
  };
  summary: {
    primary_metric: "cpi" | "roas";
    value?: number | null;
    benchmark?: number | null;
    delta_pct?: number | null;
    spend?: number | null;
    installs?: number | null;
    revenue?: number | null;
    status: "above_target" | "on_target" | "below_target" | "mixed" | "unknown";
  };
  situation?: Array<{
    label: string;
    severity?: InsightCardSeverity;
    text: string;
  }>;
  opportunities?: Array<{
    trigger: AnalyzerCampaignSuggestionTrigger;
    title: string;
    creative?: string | null;
    target_audience?: string | null;
    rationale: string;
    launch?: string | null;
  }>;
  actions?: Array<{
    entity_name: string;
    entity_type: "campaign" | "adset" | "ad";
    entity_id?: string | null;
    action: "scale" | "keep" | "reduce" | "kill" | "pause" | "reactivate" | "insufficient_data";
    severity?: InsightCardSeverity;
    metric_value?: number | null;
    benchmark?: number | null;
    driver: string;
    recommendation: string;
  }>;
  sections?: Array<{
    type: "situation" | "diagnosis" | "recommendation" | "risk" | "note";
    title?: string | null;
    severity?: InsightCardSeverity;
    items: Array<{
      label?: string | null;
      text: string;
      metric_value?: number | null;
      benchmark?: number | null;
      entity_type?: "campaign" | "adset" | "ad" | null;
      entity_id?: string | null;
      action?:
        | "scale"
        | "keep"
        | "reduce"
        | "kill"
        | "pause"
        | "reactivate"
        | "insufficient_data"
        | null;
    }>;
  }>;
  notes?: string[];
};

export type InsightRunCacheMeta = {
  hit: boolean;
  run_id: string;
  business_date: string;
  status: "queued" | "running" | "success" | "failed" | string;
  generated_at?: string | null;
  force?: boolean;
  retry_after_seconds?: number | null;
};

export type GenerateInsightResponseDto = {
  success: boolean;
  insights: string | null;
  suggestions?: AnalyzerCampaignSuggestion[] | null;
  trace_id?: string | null;
  tool_calls?: any[];
  evidence_summary?: Record<string, any>;
  insight_card?: InsightCardV1 | null;
  cache?: InsightRunCacheMeta | null;
};

export type InsightRunListQuery = {
  game?: string;
  geo?: string;
  platform?: string;
  status?: "queued" | "running" | "success" | "failed";
  instanceId?: string;
  dateFrom?: string;
  dateTo?: string;
  latestOnly?: boolean;
  limit?: number;
  offset?: number;
};

export type InsightRunListItem = {
  run_id: string;
  status: "queued" | "running" | "success" | "failed";
  is_latest: boolean;
  instance_id: string | null;
  game: string | null;
  geo: string | null;
  platform: string | null;
  view_type: "campaign" | "adset" | "ad";
  metric_preset: "cpi" | "roas";
  date_from: string;
  date_to: string;
  business_date: string;
  title: string | null;
  summary: Record<string, unknown>;
  suggestions_count: number;
  trace_id: string | null;
  created_at: string;
  completed_at: string | null;
};

export type InsightRunListResponse = {
  items: InsightRunListItem[];
  limit: number;
  offset: number;
  has_more: boolean;
};

const INSIGHT_RUN_MAX_POLLS = 40;

function isPendingInsightRun(response: GenerateInsightResponseDto): boolean {
  return Boolean(
    response.cache?.run_id &&
      (response.cache.status === "queued" || response.cache.status === "running"),
  );
}

function getInsightRunPollDelayMs(response: GenerateInsightResponseDto): number {
  const retryAfterSeconds = response.cache?.retry_after_seconds ?? 3;
  return Math.max(0, Math.min(retryAfterSeconds, 10)) * 1000;
}

function waitForInsightRunPoll(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildInsightRunRequestConfig(params: Record<string, unknown>) {
  return {
    params,
    skipOptimizerScopeParams: true,
    paramsSerializer: (requestParams: Record<string, unknown>) =>
      qs.stringify(requestParams, { skipNulls: true, arrayFormat: "repeat" }),
    headers: {
      "Content-Type": "application/json",
    },
  };
}

// ---- The main hook ----
export function useDashboardApi(options?: {
  scope?: DashboardApiScope;
  // Smart dashboard currently enforces single ad-account selection.
  // When multiple values are provided (legacy state), only the first one
  // is used as ad_account_id in scan_all mode.
  selectedAdAccountIds?: string[];
}) {
  const scope: DashboardApiScope = options?.scope ?? "selected";
  const selectedAdAccountIdsOption = options?.selectedAdAccountIds;
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const { selectedWorkspaceCode, selectedAdAccountId, gameOptions, hasCrossWorkspaceScope } =
    useV2Scope();

  // Shared extra params injected into every request
  const sharedParams = useMemo(() => {
    if (scope === "scan_all") {
      // Cross-workspace scan with multiple-account narrowing via
      // ad_account_id.
      return {
        workspace_code: undefined,
        ad_account_id: selectedAdAccountIdsOption,
        manage_games: gameOptions.map((game) => game.app_name),
      };
    }

    if (hasCrossWorkspaceScope) {
      return {
        workspace_code: selectedWorkspaceCode || undefined,
        ad_account_id: selectedAdAccountId || undefined,
        manage_games: gameOptions.map((game) => game.app_name),
      };
    }

    // Legacy fallback. On routes without V2ScopeProvider (e.g. /dashboard),
    // useV2Scope() returns empty defaults, so read scope from URL search params
    // to preserve the pre-migration behavior.
    const workspaceCode = selectedWorkspaceCode || searchParams.get("workspaceCode") || "";
    const adAccountId = selectedAdAccountId || searchParams.get("adAccountId") || "";

    const userGames = keys.userInfo?.manageGames ?? [];
    const workspaceGames = keys.workspace?.manageGames ?? [];
    const overlappedGames = userGames.filter((gameId) => workspaceGames.includes(gameId));
    const gameNames =
      keys.games
        ?.filter((game) => overlappedGames.includes(game.appNameID))
        .map((game) => game.appName) ?? [];

    return {
      workspace_code: workspaceCode || undefined,
      ad_account_id: adAccountId || undefined,
      manage_games: gameNames,
    };
  }, [
    scope,
    selectedAdAccountIdsOption,
    hasCrossWorkspaceScope,
    selectedWorkspaceCode,
    selectedAdAccountId,
    gameOptions,
    keys.userInfo?.manageGames,
    keys.workspace?.manageGames,
    keys.games,
    searchParams,
  ]);

  const getUaOverallApi = async (request: UaOverallRequestDto): Promise<UaDashboardResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/overrall`;
    const response = await axiosInstance.get(url, {
      params: {
        ...request,
        workspace_code: sharedParams.workspace_code,
        ad_account_id: sharedParams.ad_account_id,
        manage_games: sharedParams.manage_games,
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

  const getUaAiAnalysisApi = async (
    request: UaOverallRequestDto,
  ): Promise<UaDashboardAiAnalysisResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/ai-analysis`;
    try {
      const query = qs.stringify(request);
      const response = await axiosInstance.get(`${url}?${query}`, {
        headers: {
          "Content-Type": "application/json",
        },
      });
      const data = response.data;
      return data;
    } catch (error) {
      console.error("getUaAiAnalysisApi Error:", error);
      throw error;
    }
  };

  const getUaBreakdownAnalysisApi = async (
    request: UaBreakdownRequestDto,
  ): Promise<UaDashboardBreakdownAnalysisResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/breakdown`;

    try {
      const response = await axiosInstance.get(url, {
        params: {
          ...request,
          manage_games: sharedParams.manage_games,
        },
        paramsSerializer: (params) =>
          qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
      });

      return mapBreakdownResponse(response.data);
    } catch (error) {
      console.error("getUaBreakdownAnalysisApi Error:", error);
      throw error;
    }
  };

  const getUaPerformanceDetailApi = async (
    request: UaPerformanceRequestDto,
  ): Promise<UaDashboardPerformanceDetailResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/performance`;

    try {
      const response = await axiosInstance.get(url, {
        params: {
          ...request,
          workspace_code: sharedParams.workspace_code,
          ad_account_id: sharedParams.ad_account_id,
          manage_games: sharedParams.manage_games,
        },
        paramsSerializer: (params) =>
          qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
      });

      return response.data;
    } catch (error) {
      console.error("getUaPerformanceDetailApi Error:", error);
      throw error;
    }
  };

  const getUaPerformanceDailyApi = async (
    request: UaPerformanceRequestDto,
  ): Promise<UaDashboardPerformanceDailyResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/performance-daily`;

    try {
      const response = await axiosInstance.get(url, {
        params: {
          ...request,
          workspace_code: sharedParams.workspace_code,
          ad_account_id: sharedParams.ad_account_id,
          manage_games: sharedParams.manage_games,
        },
        paramsSerializer: (params) =>
          qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
      });

      return response.data;
    } catch (error) {
      console.error("getUaPerformanceDailyApi Error:", error);
      throw error;
    }
  };

  const getUaPerformanceGroupApi = async (
    query: UaPerformanceGroupRequestDto,
    body: {
      group_params: {
        group_name: string;
        viewType: "campaign" | "adset" | "ad";
        target_ids: string[];
      }[];
    },
  ): Promise<UaPerformanceGroupResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/performance-group`;

    try {
      const response = await axiosInstance.post(url, body, {
        params: {
          ...query,
          workspace_code: sharedParams.workspace_code,
          ad_account_id: sharedParams.ad_account_id,
          manage_games: sharedParams.manage_games,
        },
        paramsSerializer: (params) =>
          qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      return response.data;
    } catch (error) {
      console.error("getUaPerformanceGroupApi Error:", error);
      throw error;
    }
  };

  const getUaPerformanceBreakdownApi = async (
    query: UaOverallRequestDto,
    body: {
      group_level: "campaign" | "adset" | "ad";
      breakdown_level: "campaign" | "adset" | "ad";
      group_member_ids: string[];
    },
  ): Promise<UaPerformanceBreakdownResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/performance-breakdown`;

    try {
      const response = await axiosInstance.post(url, body, {
        params: {
          ...query,
          workspace_code: sharedParams.workspace_code,
          ad_account_id: sharedParams.ad_account_id,
          manage_games: sharedParams.manage_games,
        },
        paramsSerializer: (params) =>
          qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
        headers: {
          "Content-Type": "application/json",
        },
      });

      return response.data;
    } catch (error) {
      console.error("getUaPerformanceGroupApi Error:", error);
      throw error;
    }
  };

  const generateInsightApi = async (
    body: GenerateInsightRequestDto,
  ): Promise<GenerateInsightResponseDto> => {
    const url = generateBaseDashboardApiUrl() + `/insights/generate`;
    const runsUrl = generateBaseDashboardApiUrl() + `/insights/runs`;
    const adAccountIds = Array.isArray(sharedParams.ad_account_id)
      ? sharedParams.ad_account_id.filter(
          (id): id is string => typeof id === "string" && id.length > 0,
        )
      : sharedParams.ad_account_id;
    const requestConfig = {
      params: {
        workspace_code: sharedParams.workspace_code,
        ad_account_id: adAccountIds,
      },
      paramsSerializer: (params: Record<string, unknown>) =>
        qs.stringify(params, { skipNulls: true, arrayFormat: "repeat" }),
      headers: {
        "Content-Type": "application/json",
      },
    };
    try {
      const response = await axiosInstance.post(url, body, requestConfig);
      let data = response.data as GenerateInsightResponseDto;

      for (
        let pollCount = 0;
        isPendingInsightRun(data) && pollCount < INSIGHT_RUN_MAX_POLLS;
        pollCount += 1
      ) {
        await waitForInsightRunPoll(getInsightRunPollDelayMs(data));
        const runId = data.cache?.run_id;
        if (!runId) break;
        const pollResponse = await axiosInstance.get(
          `${runsUrl}/${encodeURIComponent(runId)}`,
          buildInsightRunRequestConfig({}),
        );
        data = pollResponse.data as GenerateInsightResponseDto;
      }

      if (isPendingInsightRun(data)) {
        throw new Error("Insight is still running. Please retry shortly.");
      }

      return data;
    } catch (error) {
      console.error("generateInsightApi Error:", error);
      throw error;
    }
  };

  const listInsightRunsApi = async (
    query: InsightRunListQuery,
  ): Promise<InsightRunListResponse> => {
    const url = generateBaseDashboardApiUrl() + `/insights/runs`;
    try {
      const response = await axiosInstance.get(url, buildInsightRunRequestConfig(query));
      return response.data as InsightRunListResponse;
    } catch (error) {
      console.error("listInsightRunsApi Error:", error);
      throw error;
    }
  };

  const getInsightRunApi = async (runId: string): Promise<GenerateInsightResponseDto> => {
    const runsUrl = generateBaseDashboardApiUrl() + `/insights/runs`;
    const requestConfig = buildInsightRunRequestConfig({});
    try {
      let data = (await axiosInstance.get(`${runsUrl}/${encodeURIComponent(runId)}`, requestConfig))
        .data as GenerateInsightResponseDto;

      for (
        let pollCount = 0;
        isPendingInsightRun(data) && pollCount < INSIGHT_RUN_MAX_POLLS;
        pollCount += 1
      ) {
        await waitForInsightRunPoll(getInsightRunPollDelayMs(data));
        const nextRunId = data.cache?.run_id || runId;
        data = (
          await axiosInstance.get(`${runsUrl}/${encodeURIComponent(nextRunId)}`, requestConfig)
        ).data as GenerateInsightResponseDto;
      }

      if (isPendingInsightRun(data)) {
        throw new Error("Insight is still running. Please retry shortly.");
      }

      return data;
    } catch (error) {
      console.error("getInsightRunApi Error:", error);
      throw error;
    }
  };

  return {
    getUaOverallApi,
    getUaAiAnalysisApi,
    getUaBreakdownAnalysisApi,
    getUaPerformanceDetailApi,
    getUaPerformanceDailyApi,
    getUaPerformanceBreakdownApi,
    getUaPerformanceGroupApi,
    generateInsightApi,
    listInsightRunsApi,
    getInsightRunApi,
  };
}
