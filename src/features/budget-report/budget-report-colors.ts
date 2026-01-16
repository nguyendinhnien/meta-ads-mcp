/**
 * Budget Report Color Utilities
 * Centralized conditional text color logic for the budget-report module.
 * All functions return Tailwind CSS class strings compatible with dark mode.
 */

// ============================================
// CONSTANTS - Thresholds and color definitions
// ============================================

/**
 * Threshold for forecast warnings
 * When forecast exceeds projection by this factor, show warning color
 */
export const FORECAST_WARNING_THRESHOLD = 1.2;

/**
 * Threshold for run rate warnings
 * When run rate exceeds expected progress by this factor, show warning color
 */
export const RUN_RATE_WARNING_THRESHOLD = 1.2;

/**
 * Reusable color class constants
 */
export const COLOR_CLASSES = {
  RED: "text-red-500",
  RED_DARK: "text-red-600 dark:text-red-400",
  GREEN: "text-green-500",
  GREEN_DARK: "text-green-600 dark:text-green-400",
  YELLOW_BG: "bg-yellow-100 dark:bg-yellow-900/30",
  DEFAULT: "text-black dark:text-white",
} as const;

/**
 * Status badge color configurations
 */
export const STATUS_BADGE_COLORS = {
  approved: {
    badge: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    dot: "bg-green-600 dark:bg-green-400",
  },
  pending: {
    badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    dot: "bg-yellow-600 dark:bg-yellow-400",
  },
} as const;

/**
 * Action icon color configurations
 */
export const ICON_COLORS = {
  accept: "text-green-600 dark:text-green-400",
  reject: "text-red-600 dark:text-red-400",
  delete: "text-red-600 dark:text-red-400",
  add: "text-green-600 dark:text-green-400",
  edit: "text-muted-foreground",
  info: "text-muted-foreground",
} as const;

/**
 * Row state colors
 */
export const ROW_STATE_COLORS = {
  editing: "border-2 border-blue-500 bg-blue-50 dark:bg-blue-950",
  selected: "bg-blue-50 dark:bg-blue-950",
} as const;

// ============================================
// RUN-RATE ANALYSIS - Metric Color Functions
// ============================================

/**
 * Get color class for forecast value based on projection threshold
 * RED if forecast > projection * 1.2, DEFAULT otherwise
 *
 * @param forecast - The calculated forecast value
 * @param projection - The projection value to compare against
 * @returns Tailwind color class string
 */
export function getForecastColorClass(forecast: number, projection: number): string {
  return forecast > projection * FORECAST_WARNING_THRESHOLD
    ? COLOR_CLASSES.RED
    : COLOR_CLASSES.DEFAULT;
}

/**
 * Get color class for run rate based on expected progress threshold
 * RED if run_rate > expectedProgress * 1.2, DEFAULT otherwise
 *
 * @param runRate - The current run rate percentage (0-1)
 * @param expectedProgress - The expected progress percentage based on days elapsed
 * @returns Tailwind color class string
 */
export function getRunRateColorClass(runRate: number, expectedProgress: number): string {
  return runRate > expectedProgress * RUN_RATE_WARNING_THRESHOLD
    ? COLOR_CLASSES.RED
    : COLOR_CLASSES.DEFAULT;
}

// ============================================
// BUDGET PROJECTION - Percentage & Status Colors
// ============================================

/**
 * Get color class for percentage difference
 * GREEN if >= 0 (positive change), RED if < 0 (negative change)
 *
 * @param percentDiff - The percentage difference value
 * @returns Tailwind color class string with dark mode support
 */
export function getPercentDiffColorClass(percentDiff: number): string {
  return percentDiff >= 0 ? COLOR_CLASSES.GREEN_DARK : COLOR_CLASSES.RED_DARK;
}

/**
 * Get status badge color classes for approved/pending status
 *
 * @param status - The report status ("approved" | "pending")
 * @returns Object with badge and dot color classes
 */
export function getStatusBadgeColors(status: "approved" | "pending"): {
  badge: string;
  dot: string;
} {
  return STATUS_BADGE_COLORS[status];
}

// ============================================
// TABLE ACTIONS - Icon Colors
// ============================================

/**
 * Get icon color class for action buttons
 *
 * @param actionType - The type of action ("accept" | "reject" | "delete" | "add" | "edit" | "info")
 * @returns Tailwind color class string
 */
export function getActionIconColorClass(
  actionType: "accept" | "reject" | "delete" | "add" | "edit" | "info",
): string {
  return ICON_COLORS[actionType];
}

// ============================================
// TABLE ROWS - State Colors
// ============================================

/**
 * Get row state color classes for editing/selected states
 *
 * @param state - The row state ("editing" | "selected")
 * @returns Tailwind class string for the row state
 */
export function getRowStateColorClasses(state: "editing" | "selected"): string {
  return ROW_STATE_COLORS[state];
}

// ============================================
// HELPER FUNCTIONS - Calculation Utilities
// ============================================

/**
 * Calculate expected progress percentage based on current day in month
 *
 * @param month - Month string in "YYYY-MM" format
 * @returns Expected progress percentage (0-1)
 */
export function calculateExpectedProgress(month: string): number {
  const [year, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const currentDay = new Date().getDate();
  return currentDay / daysInMonth;
}

/**
 * Calculate forecast value for a month based on actual spending and current day
 *
 * @param actual - Actual spending to date
 * @param month - Month string in "YYYY-MM" format
 * @returns Forecasted total for the month
 */
export function calculateForecast(actual: number, month: string): number {
  const [year, monthNum] = month.split("-").map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const currentDay = new Date().getDate();
  return currentDay > 0 ? (actual / currentDay) * daysInMonth : 0;
}

/**
 * Check if forecast exceeds projection threshold
 * Convenience function combining calculation and comparison
 *
 * @param actual - Actual spending to date
 * @param projection - Projected total for the month
 * @param month - Month string in "YYYY-MM" format
 * @returns True if forecast is high (exceeds threshold)
 */
export function isForecastHigh(actual: number, projection: number, month: string): boolean {
  const forecast = calculateForecast(actual, month);
  return forecast > projection * FORECAST_WARNING_THRESHOLD;
}

/**
 * Check if run rate exceeds expected progress threshold
 * Convenience function combining calculation and comparison
 *
 * @param runRate - Current run rate percentage
 * @param month - Month string in "YYYY-MM" format
 * @returns True if run rate is high (exceeds threshold)
 */
export function isRunRateHigh(runRate: number, month: string): boolean {
  const expectedProgress = calculateExpectedProgress(month);
  return runRate > expectedProgress * RUN_RATE_WARNING_THRESHOLD;
}
