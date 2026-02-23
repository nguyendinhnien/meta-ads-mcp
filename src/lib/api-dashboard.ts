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
} from "./type-dashboard";
import type { DateRange } from "react-day-picker";
import axiosInstance from "@/lib/axios-instance";
import { format } from "date-fns";
import qs from "qs";

const generateBaseDashboardApiUrl = () => {
  return `${process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API}/api/v1/dashboard`;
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

export async function getUaOverallApi(
  request: UaOverallRequestDto,
): Promise<UaDashboardResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/overrall`;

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

export async function getUaBreakdownAnalysisApi(
  request: UaBreakdownRequestDto,
): Promise<UaDashboardBreakdownAnalysisResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/breakdown`;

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
  sort_order?: 'asc' | 'desc';
};

export function buildUaPerformanceRequest(
  base: UaOverallRequestDto,
  targetType: "campaign" | "adset" | "ad",
  options?: {
    page?: number;
    page_size?: number;
    search_name?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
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

export async function getUaPerformanceDetailApi(
  request: UaPerformanceRequestDto,
): Promise<UaDashboardPerformanceDetailResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/performance`;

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

export async function getUaPerformanceDailyApi(
  request: UaPerformanceRequestDto,
): Promise<UaDashboardPerformanceDailyResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/performance-daily`;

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

export type UaPerformanceGroupRequestDto = Omit<UaPerformanceRequestDto, "page" | "page_size">;

export async function getUaPerformanceGroupApi(
  query: UaPerformanceGroupRequestDto,
  body: {
    group_params: {
      group_name: string;
      viewType: "campaign" | "adset" | "ad";
      target_ids: string[];
    }[];
  },
): Promise<UaPerformanceGroupResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/performance-group`;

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

export async function getUaPerformanceBreakdownApi(
  query: UaOverallRequestDto,
  body: {
    group_level: "campaign" | "adset" | "ad";
    breakdown_level: "campaign" | "adset" | "ad";
    group_member_ids: string[];
  },
): Promise<UaPerformanceBreakdownResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/performance-breakdown`;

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
