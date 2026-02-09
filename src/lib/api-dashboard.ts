import axiosInstance from "@/lib/axios-instance";
import { generateBaseDashboardApiUrl } from "@/lib/utils";
import { format } from "date-fns";
import qs from "qs";
import type { DateRange } from "react-day-picker";
import {
  UaDashboardAiAnalysisResponseDto,
  UaDashboardBreakdownAnalysisResponseDto,
  UaDashboardChartData,
  UaDashboardPerformanceDetailResponseDto,
  UaDashboardResponseDto,
  UaPerformanceEntityDto,
} from "./type-dashboard";

import type {
  UaDashboardAiAnalysisInsight,
  UaDashboardPerformanceDailyResponseDto,
} from "@/lib/type-dashboard";
import { aiAnalysisInsights } from "./mockData";

export type DashboardFilters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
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
    channel: filters.channel || undefined,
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
      value: summary.roas0?.value ?? 0,
      lastPeriod: summary.roas0?.last_period ?? 0,
      changePct: summary.roas0?.change_pct ?? 0,
    },
    {
      label: "ROAS 1",
      value: summary.roas1?.value ?? 0,
      lastPeriod: summary.roas1?.last_period ?? 0,
      changePct: summary.roas1?.change_pct ?? 0,
    },
    {
      label: "ROAS 3",
      value: summary.roas3?.value ?? 0,
      lastPeriod: summary.roas3?.last_period ?? 0,
      changePct: summary.roas3?.change_pct ?? 0,
    },
    {
      label: "ROAS 7",
      value: summary.roas7?.value ?? 0,
      lastPeriod: summary.roas7?.last_period ?? 0,
      changePct: summary.roas7?.change_pct ?? 0,
    },
  ];
}

function mapDailyMetricToChartData(raw: any): UaDashboardChartData {
  return {
    date: raw.date,
    spend: raw.spend ?? 0,
    cpd: raw.cpd ?? 0,

    roas0: raw.roas0 ?? 0,
    roas1: raw.roas1 ?? 0,
    roas3: raw.roas3 ?? 0,
    roas7: raw.roas7 ?? 0,
    roas15: raw.roas15 ?? 0,
    roas30: raw.roas30 ?? 0,

    cv0: raw.cv0 ?? 0,
    cv1: raw.cv1 ?? 0,
    cv3: raw.cv3 ?? 0,
    cv7: raw.cv7 ?? 0,

    arpd0: raw.arpd0 ?? 0,
    arpd1: raw.arpd1 ?? 0,
    arpd3: raw.arpd3 ?? 0,
    arpd7: raw.arpd7 ?? 0,

    arppd0: raw.arppd0 ?? 0,
    arppd1: raw.arppd1 ?? 0,
    arppd3: raw.arppd3 ?? 0,
    arppd7: raw.arppd7 ?? 0,
  };
}

export async function getUaOverallApi(
  request: UaOverallRequestDto,
): Promise<UaDashboardResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/overrall`;

  const response = await axiosInstance.get(url, {
    params: request,
    paramsSerializer: (params) => qs.stringify(params, { skipNulls: true }),
  });

  const raw = response.data;

  return {
    kpiMetrics: mapSummaryToKpis(raw.summary),
    chartData: (raw.daily_metrics ?? []).map(mapDailyMetricToChartData),
  };
}

export async function getUaAiAnalysisApi(
  request: UaOverallRequestDto,
): Promise<UaDashboardAiAnalysisResponseDto> {
  if (true) {
    console.log("getUaAiAnalysisApi - Using mock data");
    return Promise.resolve({
      insights: aiAnalysisInsights as UaDashboardAiAnalysisInsight[],
    } as UaDashboardAiAnalysisResponseDto);
  }

  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/ai-analysis`;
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

export async function getUaBreakdownAnalysisApi(
  request: UaBreakdownRequestDto,
): Promise<UaDashboardBreakdownAnalysisResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/breakdown`;

  try {
    const response = await axiosInstance.get(url, {
      params: request,
      paramsSerializer: (params) => qs.stringify(params, { skipNulls: true }),
    });

    return mapBreakdownResponse(response.data);
  } catch (error) {
    console.error("getUaBreakdownAnalysisApi Error:", error);
    throw error;
  }
}

function mapBreakdownResponse(data: any): UaDashboardBreakdownAnalysisResponseDto {
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      console.warn("Breakdown API returned raw string:", data);
      return {
        geo: {},
        channel: {},
        platform: {},
      };
    }
  }

  return {
    geo: data.geo ?? [],
    channel: data.channel ?? [],
    platform: data.platform ?? [],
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
};

export function buildUaPerformanceRequest(
  base: UaOverallRequestDto,
  targetType: "campaign" | "adset" | "ad",
  options?: {
    page?: number;
    page_size?: number;
    search_name?: string;
  },
): UaPerformanceRequestDto {
  return {
    ...base,
    target_type: targetType,
    page: options?.page ?? 1,
    page_size: options?.page_size ?? 10,
    search_name: options?.search_name,
  };
}

export async function getUaPerformanceDetailApi(
  request: UaPerformanceRequestDto,
): Promise<UaDashboardPerformanceDetailResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/performance`;

  try {
    const query = qs.stringify(request, {
      skipNulls: true,
    });

    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    console.error("getUaPerformanceDetailApi Error:", error);
    throw error;
  }
}

export type BuildUaPerformanceDailyOptions = {
  targetType?: "campaign" | "adset" | "ad";
  page?: number;
  pageSize?: number;
  searchName?: string;
};

export function buildUaPerformanceDailyRequest(
  filters: DashboardFilters,
  dateRange: DateRange | undefined,
  options: BuildUaPerformanceDailyOptions = {},
): UaPerformanceRequestDto {
  const from = dateRange?.from ?? new Date();
  const to = dateRange?.to ?? new Date();

  return {
    geo: filters.geo || undefined,
    platform: filters.platform || undefined,
    channel: filters.channel || undefined,
    app_name: filters.game || undefined,
    start_date: format(from, "yyyy-MM-dd"),
    end_date: format(to, "yyyy-MM-dd"),

    target_type: options.targetType ?? "campaign", // ✅ default
    page: options.page ?? 1,
    page_size: options.pageSize ?? 50,
    search_name: options.searchName,
  };
}

export async function getUaPerformanceDailyApi(
  request: UaPerformanceRequestDto,
): Promise<UaDashboardPerformanceDailyResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/performance-daily`;

  try {
    const query = qs.stringify(request, { skipNulls: true });

    const response = await axiosInstance.get(`${url}?${query}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    console.error("getUaPerformanceDailyApi Error:", error);
    throw error;
  }
}

export type UaPerformanceDailyMetric = {
  date: string;
  spend: number;
  users: number;
  cpd: number;

  roas0?: number;
  roas1?: number;
  roas3?: number;
  roas7?: number;
  roas15?: number;
  roas30?: number;

  arpd0?: number;
  arpd1?: number;
  arpd3?: number;
  arpd7?: number;
  arpd15?: number;
  arpd30?: number;
};

export type UaPerformanceDailyItem = {
  id: string;
  daily_metrics: UaPerformanceDailyMetric[];
};

export type UaPerformanceDailyResponseDto = {
  metadata: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  items: UaPerformanceDailyItem[];
};

export type UaPerformanceGroupRequestDto = Omit<UaPerformanceRequestDto, "page" | "page_size">;

export interface UaPerformanceGroupResult {
  group_id: string;
  group_name: string;
  group_type: string;
  target_ids: string[];
  group_metrics: UaPerformanceEntityDto;
  daily_metrics: (UaPerformanceEntityDto & { date: string })[];
}

export interface UaPerformanceGroupResponseDto {
  results: UaPerformanceGroupResult[];
  total_groups: number;
}

export async function getUaPerformanceGroupApi(
  query: UaPerformanceGroupRequestDto,
  body: {
    group_params: {
      group_name: string;
      group_type: "campaign" | "adset" | "ad";
      target_ids: string[];
    }[];
  },
): Promise<UaPerformanceGroupResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/performance-group`;

  try {
    const response = await axiosInstance.post(url, body, {
      params: query,
      paramsSerializer: (params) => qs.stringify(params, { skipNulls: true }),
      headers: {
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    console.error("getUaPerformanceGroupApi Error:", error);
    throw error;
  }
}
