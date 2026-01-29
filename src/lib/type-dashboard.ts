export interface UaDashboardRequestDto {
  workspaceCode: string; // required
  adAccountId: string;
  geo: string;
  platform: string;
  channel: string;
  campaign: string;
  adset: string;
  ad: string;
  fromDate: string;
  toDate: string;
}

export interface UaDashboardKpiMetric {
  label: string;
  value: number;
  previousValue: number;
  format: 'currency' | 'percentage' | 'number';
  prefix?: string;
}

export interface UaDashboardChartData {
  date: string;
  spending: number;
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
  type: 'positive' | 'negative' | 'warning' | 'suggestion';
  title: string;
  description: string;
  action: string;
}

export interface UaDashboardAiAnalysisResponseDto {
  insights: UaDashboardAiAnalysisInsight[];
}

export interface UaDashboardBreakdownAnalysis {
  date: string;
  spending: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  roas15: number;
  roas30: number;
}

export interface UaDashboardBreakdownAnalysisResponseDto {
  geo: Record<string, UaDashboardBreakdownAnalysis[]>;
  channel: Record<string, UaDashboardBreakdownAnalysis[]>;
  platform: Record<string, UaDashboardBreakdownAnalysis[]>;
}

// Performance detail (campaign / adset / ad tables)
export interface UaDashboardPerformanceDetailCampaign {
  id: string;
  name: string;
  status: string;
  spending: number;
  impressions: number;
  clicks: number;
  installs: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  roas15: number;
  roas30: number;
  cv0: number;
  cv7: number;
  cv30: number;
}

export interface UaDashboardPerformanceDetailAdSet {
  id: string;
  name: string;
  campaign: string;
  status: string;
  spending: number;
  installs: number;
  cpd: number;
  roas7: number;
  cv7: number;
}

export interface UaDashboardPerformanceDetailAd {
  id: string;
  name: string;
  adSet: string;
  status: string;
  spending: number;
  installs: number;
  cpd: number;
  roas7: number;
  cv7: number;
}

export interface UaDashboardPerformanceDetailResponseDto {
  campaigns: UaDashboardPerformanceDetailCampaign[];
  adSets: UaDashboardPerformanceDetailAdSet[];
  ads: UaDashboardPerformanceDetailAd[];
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

// Target audience
export interface UaDashboardTargetAudienceItem {
  id: string;
  name: string;
  type: string;
  geo: string;
  channel: string;
  campaign: string;
  spending: number;
  impressions: number;
  clicks: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  cv7: number;
  status: string;
}

export interface UaDashboardTargetAudienceResponseDto {
  audiences: UaDashboardTargetAudienceItem[];
}

