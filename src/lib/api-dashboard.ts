import { format } from "date-fns";
import { generateBaseDashboardApiUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import qs from "qs";
import {
  UaDashboardAiAnalysisResponseDto,
  UaDashboardBreakdownAnalysisResponseDto,
  UaDashboardCreativeAnalysisResponseDto,
  UaDashboardRequestDto,
  UaDashboardResponseDto,
  UaDashboardTargetAudienceResponseDto,
} from "./type-dashboard";
import type { DateRange } from "react-day-picker";

import { aiAnalysisInsights } from "./mockData";
import type { UaDashboardAiAnalysisInsight } from '@/lib/type-dashboard';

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
  dateRange: DateRange | undefined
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
  if (!summary) return []

  return [
    {
      label: 'Spend',
      value: summary.spend?.value ?? 0,
      lastPeriod: summary.spend?.last_period ?? 0,
      changePct: summary.spend?.change_pct ?? 0,
    },
    {
      label: 'CPD',
      value: summary.cpd?.value ?? 0,
      lastPeriod: summary.cpd?.last_period ?? 0,
      changePct: summary.cpd?.change_pct ?? 0,
    },
    {
      label: 'ROAS 0',
      value: summary.roas_0?.value ?? 0,
      lastPeriod: summary.roas_0?.last_period ?? 0,
      changePct: summary.roas_0?.change_pct ?? 0,
    },
    {
      label: 'ROAS 1',
      value: summary.roas_1?.value ?? 0,
      lastPeriod: summary.roas_1?.last_period ?? 0,
      changePct: summary.roas_1?.change_pct ?? 0,
    },
    {
      label: 'ROAS 3',
      value: summary.roas_3?.value ?? 0,
      lastPeriod: summary.roas_3?.last_period ?? 0,
      changePct: summary.roas_3?.change_pct ?? 0,
    },
    {
      label: 'ROAS 7',
      value: summary.roas_7?.value ?? 0,
      lastPeriod: summary.roas_7?.last_period ?? 0,
      changePct: summary.roas_7?.change_pct ?? 0,
    },
  ]
}

export async function getUaOverallApi(
  request: UaOverallRequestDto
): Promise<UaDashboardResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/api/v1/dashboard/overrall`;

  const response = await axiosInstance.get(url, {
    params: request,
    paramsSerializer: params =>
      qs.stringify(params, { skipNulls: true }),
  });

  const raw = response.data;

  return {
    kpiMetrics: mapSummaryToKpis(raw.summary),
    chartData: raw.daily_metrics, // hoặc map nếu cần
  };
}


export async function getUaAiAnalysisApi(request: UaOverallRequestDto): Promise<UaDashboardAiAnalysisResponseDto> {
  if (true) {
    console.log("getUaAiAnalysisApi - Using mock data");
    return Promise.resolve({
      insights: aiAnalysisInsights as UaDashboardAiAnalysisInsight[],
    } as UaDashboardAiAnalysisResponseDto);
  }

  const url = generateBaseDashboardApiUrl() + `/v1/ua/ai-analysis`;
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
  request: UaBreakdownRequestDto
): Promise<UaDashboardBreakdownAnalysisResponseDto> {
  const url =
    generateBaseDashboardApiUrl() + `/api/v1/dashboard/breakdown`;

  try {
    const response = await axiosInstance.get(url, {
      params: request,
      paramsSerializer: params =>
        qs.stringify(params, { skipNulls: true }),
    });

    return mapBreakdownResponse(response.data);
  } catch (error) {
    console.error("getUaBreakdownAnalysisApi Error:", error);
    throw error;
  }
}

function mapBreakdownResponse(
  data: any
): UaDashboardBreakdownAnalysisResponseDto {
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      console.warn("Breakdown API returned raw string:", data);
      return{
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
};

export type UaDashboardPerformanceItem = {
  id: string;
  name: string;
  status: string;
  spending: number;
  users: number;
  impressions: number;
  clicks: number;
  cpd: number;
  cpi: number;
  cpm: number;
  ctr: number;
  cti: number;
  roas_0: number;
  roas_1: number;
  roas_3: number;
  roas_7: number;
  roas_15: number;
  roas_30: number;
  cv_0: number;
  cv_1: number;
  cv_3: number;
  cv_7: number;
  cv_15: number;
  cv_30: number;
};

export function buildUaPerformanceRequest(
  base: UaOverallRequestDto,
  targetType: 'campaign' | 'adset' | 'ad',
  options?: {
    page?: number
    page_size?: number
    search_name?: string
  }
): UaPerformanceRequestDto {
  return {
    ...base,
    target_type: targetType,
    page: options?.page ?? 1,
    page_size: options?.page_size ?? 50,
    search_name: options?.search_name,
  }
}

export type UaDashboardPerformanceDetailResponseDto = {
  metadata: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  items: UaDashboardPerformanceItem[];
};

export async function getUaPerformanceDetailApi(
  request: UaPerformanceRequestDto
): Promise<UaDashboardPerformanceDetailResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/v1/dashboard/performance`;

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

export type UaPerformanceDailyRequestDto = {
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
};

export type BuildUaPerformanceDailyOptions = {
  targetType?: 'campaign' | 'adset' | 'ad'
  page?: number
  pageSize?: number
  searchName?: string
}

export function buildUaPerformanceDailyRequest(
  filters: DashboardFilters,
  dateRange: DateRange | undefined,
  options: BuildUaPerformanceDailyOptions = {}
): UaPerformanceDailyRequestDto {
  const from = dateRange?.from ?? new Date()
  const to = dateRange?.to ?? new Date()

  return {
    geo: filters.geo || undefined,
    platform: filters.platform || undefined,
    channel: filters.channel || undefined,
    app_name: filters.game || undefined,
    start_date: format(from, 'yyyy-MM-dd'),
    end_date: format(to, 'yyyy-MM-dd'),

    target_type: options.targetType ?? 'campaign', // ✅ default
    page: options.page ?? 1,
    page_size: options.pageSize ?? 50,
    search_name: options.searchName,
  }
}

export type UaPerformanceDailyMetric = {
  date: string;
  spend: number;
  users: number;
  cpd: number;

  roas_0?: number;
  roas_1?: number;
  roas_3?: number;
  roas_7?: number;
  roas_15?: number;
  roas_30?: number;

  arpd_0?: number;
  arpd_1?: number;
  arpd_3?: number;
  arpd_7?: number;
  arpd_15?: number;
  arpd_30?: number;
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

export async function getUaPerformanceDailyApi(
  request: UaPerformanceDailyRequestDto
): Promise<UaPerformanceDailyResponseDto> {
  const url =
    generateBaseDashboardApiUrl() + `/v1/dashboard/performance-daily`;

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

export async function getUaCreativeAnalysisApi(
  request: UaDashboardRequestDto
): Promise<UaDashboardCreativeAnalysisResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/v1/ua/creative-analysis`;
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
    console.error("getUaCreativeAnalysisApi Error:", error);
    throw error;
  }
}

export async function getUaTargetAudienceApi(
  request: UaDashboardRequestDto
): Promise<UaDashboardTargetAudienceResponseDto> {
  const url = generateBaseDashboardApiUrl() + `/v1/ua/target-audience`;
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
    console.error("getUaTargetAudienceApi Error:", error);
    throw error;
  }
}