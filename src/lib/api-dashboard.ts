import { format } from "date-fns";
import { generateBaseDashboardApiUrl } from "@/lib/utils";
import axiosInstance from "@/lib/axios-instance";
import qs from "qs";
import {
  UaDashboardAiAnalysisInsight,
  UaDashboardAiAnalysisResponseDto,
  UaDashboardBreakdownAnalysisResponseDto,
  UaDashboardChartData,
  UaDashboardCreativeAnalysisResponseDto,
  UaDashboardPerformanceDetailResponseDto,
  UaDashboardRequestDto,
  UaDashboardResponseDto,
  UaDashboardTargetAudienceResponseDto,
} from "./type-dashboard";
import type { DateRange } from "react-day-picker";

export type DashboardFilters = {
  geo: string;
  platform: string;
  channel: string;
  campaign: string;
  adSet: string;
  ad: string;
};

export function buildUaDashboardRequest(
  filters: DashboardFilters,
  dateRange: DateRange | undefined,
  workspaceCode: string,
  adAccountId: string
): UaDashboardRequestDto {
  const from = dateRange?.from ?? new Date();
  const to = dateRange?.to ?? new Date();
  return {
    workspaceCode,
    adAccountId,
    geo: filters.geo,
    platform: filters.platform,
    channel: filters.channel,
    campaign: filters.campaign,
    adset: filters.adSet,
    ad: filters.ad,
    fromDate: format(from, "yyyy-MM-dd"),
    toDate: format(to, "yyyy-MM-dd"),
  };
}
import {
  adSetTableData,
  adTableData,
  aiAnalysisInsights,
  audienceTableData,
  campaignTableData,
  creativeTableData,
  kpiMetrics,
  overallChartData,
  timeSeriesBreakdownByChannel,
  timeSeriesBreakdownByGeo,
  timeSeriesBreakdownByPlatform,
} from "@/lib/mockData";

const USE_MOCK_DATA = true;

export async function getUaOverallApi(request: UaDashboardRequestDto): Promise<UaDashboardResponseDto> {
  if (USE_MOCK_DATA) {
    console.log("getUaOverallApi - Using mock data");
    return Promise.resolve({
      kpiMetrics,
      chartData: overallChartData as UaDashboardChartData[],
    } as UaDashboardResponseDto);
  }

  const url = generateBaseDashboardApiUrl() + `/v1/ua/overall`;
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
    console.error("getUaOverallApi Error:", error);
    throw error;
  }
}

export async function getUaAiAnalysisApi(request: UaDashboardRequestDto): Promise<UaDashboardAiAnalysisResponseDto> {
  if (USE_MOCK_DATA) {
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

export async function getUaBreakdownAnalysisApi(request: UaDashboardRequestDto): Promise<UaDashboardBreakdownAnalysisResponseDto> {
  if (USE_MOCK_DATA) {
    console.log("getUaBreakdownAnalysisApi - Using mock data");
    return Promise.resolve({
      geo: timeSeriesBreakdownByGeo,
      channel: timeSeriesBreakdownByChannel,
      platform: timeSeriesBreakdownByPlatform,
    } as UaDashboardBreakdownAnalysisResponseDto);
  }

  const url = generateBaseDashboardApiUrl() + `/v1/ua/breakdown-analysis`;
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
    console.error("getUaBreakdownAnalysisApi Error:", error);
    throw error;
  }
}

export async function getUaPerformanceDetailApi(
  request: UaDashboardRequestDto
): Promise<UaDashboardPerformanceDetailResponseDto> {
  if (USE_MOCK_DATA) {
    console.log("getUaPerformanceDetailApi - Using mock data");
    return Promise.resolve({
      campaigns: campaignTableData as UaDashboardPerformanceDetailResponseDto["campaigns"],
      adSets: adSetTableData as UaDashboardPerformanceDetailResponseDto["adSets"],
      ads: adTableData as UaDashboardPerformanceDetailResponseDto["ads"],
    });
  }

  const url = generateBaseDashboardApiUrl() + `/v1/ua/performance-detail`;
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
    console.error("getUaPerformanceDetailApi Error:", error);
    throw error;
  }
}

export async function getUaCreativeAnalysisApi(
  request: UaDashboardRequestDto
): Promise<UaDashboardCreativeAnalysisResponseDto> {
  if (USE_MOCK_DATA) {
    console.log("getUaCreativeAnalysisApi - Using mock data");
    return Promise.resolve({
      creatives: creativeTableData as UaDashboardCreativeAnalysisResponseDto["creatives"],
    });
  }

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
  if (USE_MOCK_DATA) {
    console.log("getUaTargetAudienceApi - Using mock data");
    return Promise.resolve({
      audiences: audienceTableData as UaDashboardTargetAudienceResponseDto["audiences"],
    });
  }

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