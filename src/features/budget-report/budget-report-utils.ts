/**
 * Shared utility functions for budget report components
 */

import axios from "axios";
import { format } from "date-fns";
import { BudgetMetadata } from "./budget-projection/budget-projection-types";

/**
 * Interface for objects that can be sorted by budget dimensions
 */
export interface BudgetSortableItem {
  portal?: string;
  platform?: string;
  country?: string;
  game_group?: string;
}

/**
 * Sort budget data by portal, country, game_group, and platform
 * Ensures "other" values always appear last in any of these fields
 *
 * @param data - Array of items to sort
 * @param createCopy - Whether to create a copy before sorting (default: true)
 * @returns Sorted array
 *
 * @example
 * const sorted = sortByBudgetDimensions(reports);
 * const sortedInPlace = sortByBudgetDimensions(reports, false);
 */
export function sortByBudgetDimensions<T extends BudgetSortableItem>(
  data: T[],
  createCopy: boolean = true,
): T[] {
  const arrayToSort = createCopy ? [...data] : data;

  return arrayToSort.sort((a, b) => {
    // Ensure "other" values always come last
    const hasOtherA =
      a.portal === "other" ||
      a.platform === "other" ||
      a.country === "other" ||
      a.game_group === "other";
    const hasOtherB =
      b.portal === "other" ||
      b.platform === "other" ||
      b.country === "other" ||
      b.game_group === "other";

    if (hasOtherA) return 1;
    if (hasOtherB) return -1;

    // Secondary alphabetical sorting: portal → country → game_group → platform
    const portalCompare = (a.portal || "").localeCompare(b.portal || "");
    if (portalCompare !== 0) return portalCompare;

    const countryCompare = (a.country || "").localeCompare(b.country || "");
    if (countryCompare !== 0) return countryCompare;

    const gameGroupCompare = (a.game_group || "").localeCompare(b.game_group || "");
    if (gameGroupCompare !== 0) return gameGroupCompare;

    return (a.platform || "").localeCompare(b.platform || "");
  });
}

/**
 * Extract mkt_fields for a specific month from metadata
 * @param metadata - Budget metadata containing month-based mkt_fields
 * @param month - Month in yyyy-MM format (e.g., "2025-11")
 * @returns Flat Record<string, string> of mkt_fields for the specified month, or empty object if month doesn't exist
 */
export function getMktFieldsForMonth(
  metadata: BudgetMetadata,
  month: string,
): Record<string, string> {
  if (!metadata?.mkt_fields || !month) {
    return {};
  }

  return metadata.mkt_fields[month] || {};
}

/**
 * Filter mkt object to only include valid fields for a specific month
 * @param mkt - The mkt object from the form (Record<string, number>)
 * @param metadata - Budget metadata containing valid mkt_fields per month
 * @param reportMonth - The report month in yyyy-MM format
 * @returns Filtered mkt object with only valid fields
 */
export function filterValidMktFields(
  mkt: Record<string, number>,
  metadata: BudgetMetadata,
  reportMonth: string,
): Record<string, number> {
  // Edge case: metadata not loaded
  if (!metadata?.mkt_fields || !reportMonth) {
    console.warn("[MKT Filter] Metadata or reportMonth missing, returning mkt as-is");
    return mkt;
  }

  // Get valid field keys for this month
  const validFieldKeys = Object.keys(metadata.mkt_fields[reportMonth] || {});

  // Edge case: no valid fields defined for this month
  if (validFieldKeys.length === 0) {
    console.warn(`[MKT Filter] No valid mkt_fields defined for month ${reportMonth}`);
    return {};
  }

  // Filter mkt to only include valid keys
  const filteredMkt: Record<string, number> = {};
  Object.entries(mkt).forEach(([key, value]) => {
    if (validFieldKeys.includes(key)) {
      filteredMkt[key] = value;
    }
  });

  return filteredMkt;
}

/**
 * Get current month in yyyy-MM format
 * @returns Current month string (e.g., "2025-12")
 */
export function getCurrentMonth(): string {
  return format(new Date(), "yyyy-MM");
}

/**
 * Check if a month string matches the current month
 * @param month - Month in yyyy-MM format
 * @returns True if the month is the current month
 */
export function isCurrentMonth(month: string): boolean {
  return month === getCurrentMonth();
}

/**
 * Check if field management (create/delete) is allowed for a month
 * Only allows management for the current month
 * @param metadata - Budget metadata (reserved for future use)
 * @param month - Month in yyyy-MM format
 * @returns True if field management is allowed (only for current month)
 */
export function canManageFieldsForMonth(metadata: BudgetMetadata, month: string): boolean {
  return isCurrentMonth(month);
}

// Format version from yyyymmdd.x to yyyy.mm.dd.x
export const formatVersion = (version: string): string => {
  // Expected format: yyyymmdd.x (e.g., "20250112.1")
  // Target format: yyyy.mm.dd.x (e.g., "2025.01.12.1")
  const match = version.match(/^(\d{4})(\d{2})(\d{2})\.(.+)$/);
  if (match) {
    const [, year, month, day, versionNum] = match;
    return `v${day}.${month}.${year}.${versionNum}`;
  }
  return version; // Return as-is if format doesn't match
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
