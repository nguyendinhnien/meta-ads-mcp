// Budget Manage Feature Utility Functions
// Pure functions for calculations - easily memoizable
import type {
  AlertType,
  CalculatedPerformanceData,
  MonthOverviewData,
  MonthOverviewTotals,
  PerformanceDataBase,
  PerformanceTotals,
  TrackingAppExtended,
  TrackingChannelItemExtended,
  TrackingItem,
  TrackingItemExtended,
  TrackingTotals,
} from "../budget-manage-types";

// ============================================================================
// Phase 3 - Tracking Calculations
// ============================================================================

/**
 * Transform TrackingItem to add some extra properties
 */
export const transformCostToAlertType = (planCost: number, actualCost: number): AlertType => {
  let alert: AlertType = "normal";
  if (planCost >= 0) {
    if (actualCost > planCost) {
      alert = "over";
    } else if (actualCost >= planCost * 0.8) {
      alert = "high";
    }
  }
  // If plan not set, set alert to over if have actual data
  else {
    if (actualCost > 0) {
      alert = "over";
    }
  }
  return alert;
};

export const transformTrackingItemsData = (items: TrackingItem[]): TrackingItemExtended[] => {
  return items.map((item) => {
    // Step A: Transform the nested channels first
    const extendedChannels: TrackingChannelItemExtended[] = item.channels.map((channel) => {
      // Calculate alert based on actual vs official budget variance
      const alert: AlertType = transformCostToAlertType(channel.official_cost, channel.actual_cost);

      // calculate run rate if official cost is not 0
      let runRateCost = 0;
      let runRateInstall = 0;
      if (channel.official_cost > 0) {
        runRateCost = (channel.actual_cost / channel.official_cost) * 100;
      }
      if (channel.official_install > 0) {
        runRateInstall = (channel.actual_install / channel.official_install) * 100;
      }

      return {
        ...channel,
        adjust_cost: channel.official_cost - channel.init_cost,
        adjust_install: channel.official_install - channel.init_install,
        adjust_cpi: channel.official_cpi - channel.init_cpi,
        alert: alert,
        run_rate_cost: runRateCost,
        run_rate_install: runRateInstall,
      };
    });

    // Step B: Transform the parent item using the new channels
    return {
      ...item,
      channels: extendedChannels,
      paltform_total: calculateTrackingTotals([item]),
    };
  });
};

export const transformTrackingItemsDataByApp = (items: TrackingItemExtended[]): TrackingAppExtended[] => {
  const grouped = items.reduce((acc: Record<string, any>, item) => {
    if (!acc[item.app_name]) {
      acc[item.app_name] = {
        report_month: item.report_month,
        app_name: item.app_name,
        app_items: [],
        app_total: undefined,
      };
    }
    acc[item.app_name].app_items.push(item);
    return acc;
  }, {});
  const result: TrackingAppExtended[] = Object.values(grouped).map((group) => ({
    ...group,
    app_total: calculateTrackingTotals(group.app_items),
  }));
  return result;
};

/**
 * Calculate run rate percentage (actual vs target)
 */
export const getRunRate = (actual: number, target: number): number => {
  if (target === 0) return 0;
  return (actual / target) * 100;
};

/**
 * Calculate variance percentage
 */
export const calculateVariance = (actual: number, initial: number): number => {
  if (initial === 0) return 0;
  return ((actual - initial) / initial) * 100;
};

/**
 * Get number of days in current month
 */
export const getDaysInMonth = (): number => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
};

export const getDaysPassedInMonth = (): number => {
  return new Date().getDate();
};

/**
 * Calculate totals from tracking data (nested TrackingItem structure)
 */
export const calculateTrackingTotals = (data: TrackingItem[]): TrackingTotals => {
  const totals: TrackingTotals = {
    init_cost: 0,
    init_install: 0,
    init_cpi: 0,
    adjust_cost: 0,
    adjust_install: 0,
    adjust_cpi: 0,
    official_cost: 0,
    official_install: 0,
    official_cpi: 0,
    actual_cost: 0,
    actual_install: 0,
    actual_cpi: 0,
    run_rate_cost: 0,
    run_rate_install: 0,
  };

  // Iterate over items and their channels
  data.forEach((item) => {
    item.channels.forEach((channel) => {
      totals.init_cost += channel.init_cost;
      totals.init_install += channel.init_install;
      totals.official_cost += channel.official_cost;
      totals.official_install += channel.official_install;
      totals.actual_cost += channel.actual_cost;
      totals.actual_install += channel.actual_install;
    });
  });

  totals.init_cpi = totals.init_install > 0 ? totals.init_cost / totals.init_install : 0;
  totals.official_cpi = totals.official_install > 0 ? totals.official_cost / totals.official_install : 0;
  totals.actual_cpi = totals.actual_install > 0 ? totals.actual_cost / totals.actual_install : 0;

  totals.adjust_cost = totals.official_cost - totals.init_cost;
  totals.adjust_install = totals.official_install - totals.init_install;
  totals.adjust_cpi = totals.official_cpi - totals.init_cpi;

  // Calculate run rate
  totals.run_rate_cost = (totals.actual_cost * 100) / totals.official_cost;
  totals.run_rate_install = (totals.actual_install * 100) / totals.official_install;

  return totals;
};

// ============================================================================
// Phase 1, 2 - Month Overview Calculations
// ============================================================================

/**
 * Calculate totals from month overview data (nested MonthOverviewData structure)
 */
export const calculatePhase1Totals = (data: MonthOverviewData[]): MonthOverviewTotals => {
  const totals: MonthOverviewTotals = {
    init_cost: 0,
    actual_cost: 0,
    actual_install: 0,
    actual_cpi: 0,
  };

  // Iterate over items and their channels
  data.forEach((item) => {
    item.channels.forEach((channel) => {
      totals.init_cost += channel.init_cost;
      totals.actual_cost += channel.actual_cost;
      totals.actual_install += channel.actual_install;
    });
  });

  // Calculate weighted average CPI
  totals.actual_cpi = totals.actual_install > 0 ? totals.actual_cost / totals.actual_install : 0;

  return totals;
};

// ============================================================================
// Channel Sorting
// ============================================================================

const CHANNEL_ORDER = ["facebook", "google", "asa", "3rd", "other"];

/**
 * Sort channels by predefined order: facebook, google, asa, 3rd, other.
 * Unknown channels are appended alphabetically at the end.
 */
export const sortChannels = <T extends { channel: string }>(channels: T[]): T[] => {
  return [...channels].sort((a, b) => {
    const aIdx = CHANNEL_ORDER.indexOf(a.channel.toLowerCase());
    const bIdx = CHANNEL_ORDER.indexOf(b.channel.toLowerCase());
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.channel.localeCompare(b.channel);
  });
};

// ============================================================================
// Phase 4 - Reporting Calculations
// ============================================================================

/**
 * Calculate gross profit from revenue and marketing cost
 */
export const calculateGrossProfit = (revenue: number, mkt: number): number => {
  return revenue - mkt;
};

/**
 * Calculate derived performance data (MOM, YOY, ratios)
 */
export const getCalculatedPerformanceData = (item: PerformanceDataBase): CalculatedPerformanceData => {
  // Gross Profit
  const currentGrossProfit = item.currentMonthRevenue - item.currentMonthMkt;
  const prevGrossProfit = item.prevMonthRevenue - item.prevMonthMkt;
  const ytdGrossProfit = item.ytdRevenue - item.ytdMkt;
  const lastYearYtdGrossProfit = item.lastYearYtdRevenue - item.lastYearYtdMkt;

  // MKT/Gross Revenue ratio
  const currentMktGross = item.currentMonthRevenue > 0 ? (item.currentMonthMkt / item.currentMonthRevenue) * 100 : 0;
  const prevMktGross = item.prevMonthRevenue > 0 ? (item.prevMonthMkt / item.prevMonthRevenue) * 100 : 0;
  const ytdMktGross = item.ytdRevenue > 0 ? (item.ytdMkt / item.ytdRevenue) * 100 : 0;

  // MOM (Month over Month)
  const momRevenue =
    item.prevMonthRevenue > 0 ? ((item.currentMonthRevenue - item.prevMonthRevenue) / item.prevMonthRevenue) * 100 : 0;
  const momMkt = item.prevMonthMkt > 0 ? ((item.currentMonthMkt - item.prevMonthMkt) / item.prevMonthMkt) * 100 : 0;
  const momGrossProfit = prevGrossProfit > 0 ? ((currentGrossProfit - prevGrossProfit) / prevGrossProfit) * 100 : 0;

  // YOY (Year over Year)
  const yoyRevenue =
    item.lastYearYtdRevenue > 0 ? ((item.ytdRevenue - item.lastYearYtdRevenue) / item.lastYearYtdRevenue) * 100 : 0;
  const yoyMkt = item.lastYearYtdMkt > 0 ? ((item.ytdMkt - item.lastYearYtdMkt) / item.lastYearYtdMkt) * 100 : 0;
  const yoyGrossProfit =
    lastYearYtdGrossProfit > 0 ? ((ytdGrossProfit - lastYearYtdGrossProfit) / lastYearYtdGrossProfit) * 100 : 0;

  // Actual vs Forecasted Revenue
  const actualVsForecast =
    item.forecastedRevenue > 0
      ? ((item.currentMonthRevenue - item.forecastedRevenue) / item.forecastedRevenue) * 100
      : 0;

  return {
    currentGrossProfit,
    prevGrossProfit,
    ytdGrossProfit,
    currentMktGross,
    prevMktGross,
    ytdMktGross,
    momRevenue,
    momMkt,
    momGrossProfit,
    yoyRevenue,
    yoyMkt,
    yoyGrossProfit,
    actualVsForecast,
  };
};

/**
 * Calculate performance totals from array of performance data
 */
export const calculatePerformanceTotals = (data: PerformanceDataBase[]): PerformanceTotals => {
  return data.reduce(
    (acc, item) => ({
      name: acc.name,
      currentMonthRevenue: acc.currentMonthRevenue + item.currentMonthRevenue,
      prevMonthRevenue: acc.prevMonthRevenue + item.prevMonthRevenue,
      ytdRevenue: acc.ytdRevenue + item.ytdRevenue,
      lastYearYtdRevenue: acc.lastYearYtdRevenue + item.lastYearYtdRevenue,
      currentMonthMkt: acc.currentMonthMkt + item.currentMonthMkt,
      prevMonthMkt: acc.prevMonthMkt + item.prevMonthMkt,
      ytdMkt: acc.ytdMkt + item.ytdMkt,
      lastYearYtdMkt: acc.lastYearYtdMkt + item.lastYearYtdMkt,
      forecastedRevenue: acc.forecastedRevenue + item.forecastedRevenue,
    }),
    {
      name: "Total",
      currentMonthRevenue: 0,
      prevMonthRevenue: 0,
      ytdRevenue: 0,
      lastYearYtdRevenue: 0,
      currentMonthMkt: 0,
      prevMonthMkt: 0,
      ytdMkt: 0,
      lastYearYtdMkt: 0,
      forecastedRevenue: 0,
    },
  );
};

// ============================================================================
// Formatting Utilities
// ============================================================================

/**
 * Format number as currency with K suffix
 */
export const formatCurrencyK = (value: number): string => {
  return `$${(value / 1000).toFixed(0)}K`;
};

/**
 * Format number as currency with M suffix
 */
export const formatCurrencyM = (value: number): string => {
  return `$${(value / 1000000).toFixed(2)}M`;
};

/**
 * Format number as percentage with sign
 */
export const formatPercentageWithSign = (value: number, decimals = 1): string => {
  const sign = value >= 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
};

/**
 * Format number as percentage
 */
export const formatPercentage = (value: number, decimals = 1): string => {
  return `${value.toFixed(decimals)}%`;
};

/**
 * Format installs with K suffix
 */
export const formatInstallsK = (value: number): string => {
  return `${(value / 1000).toFixed(1)}K`;
};
