import { addDays, format } from 'date-fns'
import {
  getUaBreakdownAnalysisApi,
  getUaOverallApi,
  getUaPerformanceDetailApi,
  getUaPerformanceDailyApi,
  UaPerformanceDailyRequestDto,
  UaPerformanceRequestDto,
  UaOverallRequestDto,
} from './api-dashboard'
import {
  geoOptions,
  platformOptions,
  channelOptions,
  campaignOptions,
  kpiMetrics as fallbackKpiMetrics,
  overallChartData as fallbackOverallChartData,
  campaignTableData as fallbackCampaignTableData,
  adSetTableData as fallbackAdSetTableData,
  adTableData as fallbackAdTableData,
  availableMetrics,
  visualizationTypes,
  creativeTableData as fallbackCreativeTableData,
  audienceTableData as fallbackAudienceTableData,
} from './mockData'

import {UaDashboardBreakdownAnalysis} from './type-dashboard'

export type UaDashboardRequest = {
  geo?: string
  platform?: string
  channel?: string
  app_name?: string
  start_date: string
  end_date: string
  page?: number
  page_size?: number
  target_type?: 'campaign' | 'adset' | 'ad'
  search_name?: string
  role?: string
}

export async function fetchDefaultBreakdown() {
  const to = new Date()
  const from = addDays(to, -7)

  const request: UaDashboardRequest = {
    geo: 'All',
    platform: 'All',
    channel: 'All',
    app_name: '',
    start_date: format(from, 'yyyy-MM-dd'),
    end_date: format(to, 'yyyy-MM-dd'),
  }

  try {
    const resp = await getUaBreakdownAnalysisApi(request)

    const timeSeriesByGeo = resp.geo ?? {}
    const timeSeriesByChannel = resp.channel ?? {}
    const timeSeriesByPlatform = resp.platform ?? {}

    const deriveSummary = (
      ts: Record<string, UaDashboardBreakdownAnalysis[]>
    ) =>
      Object.entries(ts).map(([name, arr]) => {
        if (!arr.length) {
          return {
            name,
            roas0: 0,
            roas7: 0,
            roas30: 0,
            spending: 0,
            cpd: 0,
          }
        }

        const latest = arr[arr.length - 1]

        return {
          name,
          roas0: latest.roas0 ?? 0,
          roas7: latest.roas7 ?? 0,
          roas30: latest.roas30 ?? 0,
          spending: latest.spend ?? 0,
          cpd: latest.cpd ?? 0,
        }
      })

    return {
      timeSeriesByGeo,
      timeSeriesByChannel,
      timeSeriesByPlatform,
      summaryByGeo: deriveSummary(timeSeriesByGeo),
      summaryByChannel: deriveSummary(timeSeriesByChannel),
      summaryByPlatform: deriveSummary(timeSeriesByPlatform),
    }
  } catch (error) {
    console.error('fetchDefaultBreakdown error', error)
    const fb = getFallbacks()
    return {
      timeSeriesByGeo: fb.timeSeriesBreakdownByGeo,
      timeSeriesByChannel: fb.timeSeriesBreakdownByChannel,
      timeSeriesByPlatform: fb.timeSeriesBreakdownByPlatform,
      summaryByGeo: fb.geoOptions,
      summaryByChannel: fb.channelOptions,
      summaryByPlatform: fb.platformOptions,
    }
  }
}

export async function fetchOverall(request: UaOverallRequestDto) {
  try {
    const resp = await getUaOverallApi(request)
    return {
      kpiMetrics: resp.kpiMetrics ?? fallbackKpiMetrics,
      chartData: resp.chartData ?? fallbackOverallChartData,
    }
  } catch (error) {
    console.error('fetchOverall error', error)
    return {
      kpiMetrics: fallbackKpiMetrics,
      chartData: fallbackOverallChartData,
    }
  }
}

export async function fetchPerformanceDetail(
  request: UaPerformanceRequestDto
) {
  try {
    const resp = await getUaPerformanceDetailApi(request)

    return {
      items: resp.items ?? [],
      metadata: resp.metadata,
    }
  } catch (error) {
    console.error('fetchPerformanceDetail error', error)
    return {
      items: [],
      metadata: {
        total: 0,
        page: 1,
        page_size: 50,
        total_pages: 0,
      },
    }
  }
}

export async function fetchPerformanceDaily(
  request: UaPerformanceDailyRequestDto
) {
  try {
    const resp = await getUaPerformanceDailyApi(request)
    return resp.items ?? []
  } catch (error) {
    console.error('fetchPerformanceDaily error', error)
    return []
  }
}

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
    timeSeriesBreakdownByGeo: (require('./mockData').timeSeriesBreakdownByGeo),
    timeSeriesBreakdownByChannel: (require('./mockData').timeSeriesBreakdownByChannel),
    timeSeriesBreakdownByPlatform: (require('./mockData').timeSeriesBreakdownByPlatform),
  }
}

export default {
  fetchDefaultBreakdown,
  fetchOverall,
  fetchPerformanceDetail,
  fetchPerformanceDaily,
  getFallbacks,
}
