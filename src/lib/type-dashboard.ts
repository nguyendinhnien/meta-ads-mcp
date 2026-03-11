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

// Get performance metric fields
export interface UaPerformanceMetricDto {
  spend_cpi: number;
  spend_roas: number;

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

// Get performance detail api response
export interface UaPerformanceEntityDto extends UaPerformanceMetricDto {
  id: string;
  name: string;
  status: string;
  campaign_id?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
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

// Get performance daily api response
export interface UaPerformanceDailyMetricDto extends UaPerformanceMetricDto {
  date: string;
}

export interface UaPerformanceDailyEntityDto {
  id: string;
  name: string;
  daily_metrics: UaPerformanceDailyMetricDto[];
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

// Get group combine metric api response
export interface UaPerformanceGroupResult {
  group_id: string;
  group_name: string;
  group_type: string;
  group_status: string;
  target_ids: string[];
  group_metrics: UaPerformanceMetricDto;
  daily_metrics: UaPerformanceDailyMetricDto[];
}
export interface UaPerformanceGroupResponseDto {
  results: UaPerformanceGroupResult[];
  total_groups: number;
}

// Get level breakdown metric api response
// current only support facebook level breakdown
export interface UaPerformanceBreakdownResponseDto {
  breakdown_config: {
    group_level: "campaign" | "adset" | "ad";
    breakdown_level: "campaign" | "adset" | "ad";
    member_ids: string[];
    breakdown_ids: string[];
  };
  member_metrics: [UaPerformanceEntityDto];
  breakdown_metrics: UaPerformanceEntityDto[];
}

// ---------------------------------------------------------------------------
// UA actions timeline
// ---------------------------------------------------------------------------

export interface UAAction {
  date: string;
  action: string;
  category: "budget" | "creative" | "targeting" | "campaign" | "optimization";
}
