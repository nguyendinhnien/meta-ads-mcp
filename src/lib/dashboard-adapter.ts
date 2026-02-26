import {
  availableMetrics,
  campaignOptions,
  channelOptions,
  adSetTableData as fallbackAdSetTableData,
  adTableData as fallbackAdTableData,
  audienceTableData as fallbackAudienceTableData,
  campaignTableData as fallbackCampaignTableData,
  creativeTableData as fallbackCreativeTableData,
  kpiMetrics as fallbackKpiMetrics,
  overallChartData as fallbackOverallChartData,
  geoOptions,
  platformOptions,
  timeSeriesBreakdownByChannel,
  timeSeriesBreakdownByGeo,
  timeSeriesBreakdownByPlatform,
  visualizationTypes,
} from "./mockData";

export function getFallbacks() {
  return {
    geoOptions,
    platformOptions,
    channelOptions,
    campaignOptions,
    availableMetrics,
    visualizationTypes,
    kpiMetrics: fallbackKpiMetrics,
    overallChartData: fallbackOverallChartData,
    campaignTableData: fallbackCampaignTableData,
    adSetTableData: fallbackAdSetTableData,
    adTableData: fallbackAdTableData,
    creativeTableData: fallbackCreativeTableData,
    audienceTableData: fallbackAudienceTableData,
    timeSeriesBreakdownByGeo: timeSeriesBreakdownByGeo,
    timeSeriesBreakdownByChannel: timeSeriesBreakdownByChannel,
    timeSeriesBreakdownByPlatform: timeSeriesBreakdownByPlatform,
  };
}

export default getFallbacks;
