export interface UaDashboardRequestDto {
  workspaceCode: string; // required
  adAccountId: string;
  game: string;
  geo: string;
  platform: string;
  channel: string;
  fromDate: string;
  toDate: string;
}

export interface UaDashboardKpiMetric {
  label: string;
  value: number;
  lastPeriod: number;
  changePct: number;
}

export interface UaDashboardChartData {
  date: string;
  spend: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  roas15: number;
  roas30: number;
  cv0: number;
  cv1: number;
  cv3: number;
  cv7: number;
  arpd0: number;
  arpd1: number;
  arpd3: number;
  arpd7: number;
  arppd0: number;
  arppd1: number;
  arppd3: number;
  arppd7: number;
}
export interface UaDashboardResponseDto {
  kpiMetrics: UaDashboardKpiMetric[];
  chartData: UaDashboardChartData[];
}

export interface UaDashboardAiAnalysisInsight {
  type: "positive" | "negative" | "warning" | "suggestion";
  title: string;
  description: string;
  action: string;
}

export interface UaDashboardAiAnalysisResponseDto {
  insights: UaDashboardAiAnalysisInsight[];
}

export interface UaDashboardBreakdownAnalysis {
  date: string;
  spend: number;
  cpd: number;
  roas_0: number;
  roas_1: number;
  roas_3: number;
  roas_7: number;
  roas_15: number;
  roas_30: number;
}

export interface UaDashboardBreakdownRawResponse {
  geo_breakdown?: Record<string, UaDashboardBreakdownAnalysis[]>;
  channel_breakdown?: Record<string, UaDashboardBreakdownAnalysis[]>;
  platform_breakdown?: Record<string, UaDashboardBreakdownAnalysis[]>;
  filters_applied?: Record<string, unknown>;
}

export interface UaDashboardBreakdownAnalysisResponseDto {
  geo: Record<string, UaDashboardBreakdownAnalysis[]>;
  channel: Record<string, UaDashboardBreakdownAnalysis[]>;
  platform: Record<string, UaDashboardBreakdownAnalysis[]>;
}

export type UaEntityStatus = "active" | "paused" | "ended";

export interface UaPerformanceMetricDto {
  spend: number;
  installs: number;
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

  cpp_0: number;
  cpp_1: number;
  cpp_3: number;
  cpp_7: number;
  cpp_15: number;
  cpp_30: number;

  cppu_0: number;
  cppu_1: number;
  cppu_3: number;
  cppu_7: number;
  cppu_15: number;
  cppu_30: number;

  cv_0: number;
  cv_1: number;
  cv_3: number;
  cv_7: number;
  cv_15: number;
  cv_30: number;
}

export interface UaPerformanceEntityDto extends UaPerformanceMetricDto {
  id: string;
  name: string;
  status: string;
  campaign_id?: string;
}

export interface UaPerformanceDailyMetricDto extends UaPerformanceMetricDto {
  date: string;
}

export interface UaPerformanceDailyEntityDto {
  id: string;
  name: string;
  daily_metrics: UaPerformanceDailyMetricDto[];
}

export interface UaDashboardPerformanceDetailResponseDto {
  metadata: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  items: UaPerformanceEntityDto[];
}
export interface UaDashboardPerformanceDailyResponseDto {
  metadata: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  items: UaPerformanceDailyEntityDto[];
}

// Creative analysis
export interface UaDashboardCreativeItem {
  id: string;
  name: string;
  type: string;
  thumbnail: string;
  geo: string;
  channel: string;
  campaign: string;
  impressions: number;
  clicks: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas7: number;
  cv7: number;
  status: string;
}

export interface UaDashboardCreativeAnalysisResponseDto {
  creatives: UaDashboardCreativeItem[];
}
