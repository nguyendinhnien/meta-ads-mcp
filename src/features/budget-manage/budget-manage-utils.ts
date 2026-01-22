// Budget Manage Feature Utility Functions
// Pure functions for calculations - easily memoizable

import type {
  TrackingData,
  TrackingTotals,
  TrackingTotalCalc,
  PerformanceDataBase,
  PerformanceTotals,
  CalculatedPerformanceData,
} from "./budget-manage-types";

// ============================================================================
// Phase 3 - Tracking Calculations
// ============================================================================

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

/**
 * Calculate totals from tracking data
 */
export const calculateTrackingTotals = (data: TrackingData[]): TrackingTotals => {
  return data.reduce(
    (acc, item) => ({
      initialGrossRevenue: acc.initialGrossRevenue + item.initialGrossRevenue,
      initialMarketingCost: acc.initialMarketingCost + item.initialMarketingCost,
      initialInstalls: acc.initialInstalls + item.initialInstalls,
      officialGrossRevenue: acc.officialGrossRevenue + item.officialGrossRevenue,
      officialMarketingCost: acc.officialMarketingCost + item.officialMarketingCost,
      officialInstalls: acc.officialInstalls + item.officialInstalls,
      official2GrossRevenue: acc.official2GrossRevenue + item.official2GrossRevenue,
      official2MarketingCost: acc.official2MarketingCost + item.official2MarketingCost,
      official2Installs: acc.official2Installs + item.official2Installs,
      actualGrossRevenue: acc.actualGrossRevenue + item.actualGrossRevenue,
      actualMarketingCost: acc.actualMarketingCost + item.actualMarketingCost,
      actualInstalls: acc.actualInstalls + item.actualInstalls,
    }),
    {
      initialGrossRevenue: 0,
      initialMarketingCost: 0,
      initialInstalls: 0,
      officialGrossRevenue: 0,
      officialMarketingCost: 0,
      officialInstalls: 0,
      official2GrossRevenue: 0,
      official2MarketingCost: 0,
      official2Installs: 0,
      actualGrossRevenue: 0,
      actualMarketingCost: 0,
      actualInstalls: 0,
    }
  );
};

/**
 * Calculate derived totals (ratios, CPI) from tracking totals
 */
export const calculateTrackingTotalCalc = (totals: TrackingTotals): TrackingTotalCalc => {
  return {
    initialMktGross:
      totals.initialGrossRevenue > 0
        ? (totals.initialMarketingCost / totals.initialGrossRevenue) * 100
        : 0,
    initialCPI:
      totals.initialInstalls > 0 ? totals.initialMarketingCost / totals.initialInstalls : 0,
    officialMktGross:
      totals.officialGrossRevenue > 0
        ? (totals.officialMarketingCost / totals.officialGrossRevenue) * 100
        : 0,
    officialCPI:
      totals.officialInstalls > 0 ? totals.officialMarketingCost / totals.officialInstalls : 0,
    official2MktGross:
      totals.official2GrossRevenue > 0
        ? (totals.official2MarketingCost / totals.official2GrossRevenue) * 100
        : 0,
    official2CPI:
      totals.official2Installs > 0 ? totals.official2MarketingCost / totals.official2Installs : 0,
    actualMktGross:
      totals.actualGrossRevenue > 0
        ? (totals.actualMarketingCost / totals.actualGrossRevenue) * 100
        : 0,
    actualCPI:
      totals.actualInstalls > 0 ? totals.actualMarketingCost / totals.actualInstalls : 0,
  };
};

/**
 * Get comparison values based on selected version
 */
export const getVersionComparisonValues = (
  item: TrackingData,
  selectedVersion: string
): {
  comparisonGrossRevenue: number;
  comparisonMarketingCost: number;
  comparisonInstalls: number;
  comparisonCPI: number;
  firstColMarketingCost: number;
  firstColInstalls: number;
  firstColCPI: number;
  secondColMarketingCost: number;
  secondColInstalls: number;
  secondColCPI: number;
} => {
  const isV1 = selectedVersion === "v1";

  return {
    comparisonGrossRevenue: isV1 ? item.officialGrossRevenue : item.official2GrossRevenue,
    comparisonMarketingCost: isV1 ? item.officialMarketingCost : item.official2MarketingCost,
    comparisonInstalls: isV1 ? item.officialInstalls : item.official2Installs,
    comparisonCPI: isV1 ? item.officialCPI : item.official2CPI,
    firstColMarketingCost: isV1 ? item.initialMarketingCost : item.officialMarketingCost,
    firstColInstalls: isV1 ? item.initialInstalls : item.officialInstalls,
    firstColCPI: isV1 ? item.initialCPI : item.officialCPI,
    secondColMarketingCost: isV1 ? item.officialMarketingCost : item.official2MarketingCost,
    secondColInstalls: isV1 ? item.officialInstalls : item.official2Installs,
    secondColCPI: isV1 ? item.officialCPI : item.official2CPI,
  };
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
  const currentMktGross =
    item.currentMonthRevenue > 0
      ? (item.currentMonthMkt / item.currentMonthRevenue) * 100
      : 0;
  const prevMktGross =
    item.prevMonthRevenue > 0 ? (item.prevMonthMkt / item.prevMonthRevenue) * 100 : 0;
  const ytdMktGross = item.ytdRevenue > 0 ? (item.ytdMkt / item.ytdRevenue) * 100 : 0;

  // MOM (Month over Month)
  const momRevenue =
    item.prevMonthRevenue > 0
      ? ((item.currentMonthRevenue - item.prevMonthRevenue) / item.prevMonthRevenue) * 100
      : 0;
  const momMkt =
    item.prevMonthMkt > 0
      ? ((item.currentMonthMkt - item.prevMonthMkt) / item.prevMonthMkt) * 100
      : 0;
  const momGrossProfit =
    prevGrossProfit > 0
      ? ((currentGrossProfit - prevGrossProfit) / prevGrossProfit) * 100
      : 0;

  // YOY (Year over Year)
  const yoyRevenue =
    item.lastYearYtdRevenue > 0
      ? ((item.ytdRevenue - item.lastYearYtdRevenue) / item.lastYearYtdRevenue) * 100
      : 0;
  const yoyMkt =
    item.lastYearYtdMkt > 0
      ? ((item.ytdMkt - item.lastYearYtdMkt) / item.lastYearYtdMkt) * 100
      : 0;
  const yoyGrossProfit =
    lastYearYtdGrossProfit > 0
      ? ((ytdGrossProfit - lastYearYtdGrossProfit) / lastYearYtdGrossProfit) * 100
      : 0;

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
export const calculatePerformanceTotals = (
  data: PerformanceDataBase[]
): PerformanceTotals => {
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
    }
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
