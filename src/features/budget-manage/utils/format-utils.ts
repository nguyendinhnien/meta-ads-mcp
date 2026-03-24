/**
 * Budget-specific formatting helper functions
 * These utilities provide human-friendly formatting for budget management displays
 */
import axios from "axios";

export function formatPageNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value)) || value === 0) return "0";
  const numValue = Number(value);

  const isCompact = Math.abs(numValue) >= 1_000_000;
  const isWhole = Number.isInteger(numValue) && Math.abs(numValue) < 1_000_000;
  const minFrac = !isWhole ? 2 : 0;
  const maxFrac = !isWhole ? 2 : 0;

  return new Intl.NumberFormat("en-US", {
    style: "decimal",
    notation: isCompact ? "compact" : "standard",
    compactDisplay: "short",
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(value as number);
}

// Format currency for page display
export function formatPageCurrency(value: number | string | null | undefined): string {
  const numValue = Number(value);
  const isNegative = !isNaN(numValue) && numValue < 0;
  const numberPart = formatPageNumber(Math.abs(numValue));
  // const vndSymbol = "₫";
  const usdSymbol = "$";
  return isNegative ? `-${usdSymbol}${numberPart}` : `${usdSymbol}${numberPart}`;
}

// Format currency always showing 2 decimal places (for Cost and Daily Cost columns)
export function formatPageCurrencyCost(value: number | string | null | undefined): string {
  const numValue = Number(value);

  const isCompact = Math.abs(numValue) >= 1_000_000;
  const minFrac = isCompact ? 2 : 0;
  const maxFrac = isCompact ? 2 : 0;

  return new Intl.NumberFormat("en-US", {
    style: "decimal",
    notation: isCompact ? "compact" : "standard",
    compactDisplay: "short",
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(value as number);
}

export function formatPDFNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value)) || value === 0) return "0";
  const numValue = Number(value);

  return new Intl.NumberFormat("en-US", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numValue);
}

// Format percentage values
export function formatPagePercentage(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "-";
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  const percentNum = numValue * 1;
  //const sign = numValue >= 0 ? "+" : "";
  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(percentNum);
  return `${formattedNumber}%`;
}

/**
 * Formats a date string in YYYY-MM format to date string
 */
export const formatMonthLabel = (month: string): string => {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(`${month}-01`));
};

/**
 * @deprecated
 * Formats version number with contextual label
 */
export const formatVersionLabel = (version: number, is_init: boolean): string => {
  if (is_init) {
    return "Initial Budget";
  }
  return `Revision v${version}`;
};

/**
 * Extracts a user-friendly error message from various error types.
 * Handles AxiosError, Error instances, strings, and unknown error types.
 */
export function extractErrorMessage(error: unknown, prefix?: string, fallback?: string): string {
  // Helper to format message with optional prefix
  const formatMessage = (msg: string) => (prefix ? `${prefix}: ${msg}` : msg);

  // Handle AxiosError
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    // Handle array of validation errors (Pydantic/FastAPI validation)
    if (Array.isArray(detail) && detail.length > 0) {
      const firstError = detail[0];
      if (firstError.msg) {
        return formatMessage(firstError.msg);
      }
    }

    // FastAPI standard format: { detail: "error message" }
    if (detail && typeof detail === "string") {
      return formatMessage(String(detail));
    }

    // Alternative API format: { message: "error message" }
    if (error.response?.data?.message) {
      return formatMessage(String(error.response.data.message));
    }

    // UA-Booster format: { error: { description: "error message" } }
    if (error.response?.data?.error?.description) {
      return formatMessage(String(error.response.data.error.description));
    }

    // Generic axios error message
    if (error.message) {
      return formatMessage(error.message);
    }
  }

  // Handle Error instances
  if (error instanceof Error) {
    return formatMessage(error.message);
  }

  // Handle string errors
  if (typeof error === "string") {
    return formatMessage(error);
  }

  // Handle objects with message property
  if (error && typeof error === "object" && "message" in error) {
    return formatMessage(String(error.message));
  }

  // Fallback
  return formatMessage(fallback || "An unexpected error occurred");
}

// Returns green/red text class for delta % columns (>0 green, <0 red)
export function getDeltaColorClass(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value) || value === 0) return "";
  return value > 0 ? "font-bold text-emerald-500" : "font-bold text-rose-500";
}

/**
 * Get text color classes for run rate based on performance thresholds
 */
export function getRunRateBackgroundClass(
  runRate: number | null | undefined,
  type: "rev" | "cost" | "install",
  isPercent: boolean = true,
): string {
  if (runRate === null || runRate === undefined || isNaN(runRate)) {
    return "";
  }

  if (!isPercent) {
    runRate = runRate * 100;
  }

  const redAlerClass = "text-bold text-rose-500";
  const yellowAlertClass = "text-bold text-amber-500";
  const greenSuccessClass = "text-bold text-emerald-500";

  switch (type) {
    case "cost":
      // Higher cost is usually "bad" (Red)
      if (runRate >= 100) return redAlerClass;
      if (runRate >= 80) return yellowAlertClass;
      return greenSuccessClass;

    case "rev":
      // Higher revenue is usually "good" (Green)
      if (runRate >= 80) return greenSuccessClass;
      if (runRate >= 50) return yellowAlertClass;
      return redAlerClass;

    case "install":
      // Higher revenue is usually "good" (Green)
      if (runRate >= 80) return greenSuccessClass;
      if (runRate >= 50) return yellowAlertClass;
      return redAlerClass;

    default:
      return "";
  }
}
