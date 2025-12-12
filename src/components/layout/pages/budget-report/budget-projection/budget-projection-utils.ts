import { BudgetMetadata } from "./budget-projection-types";
import { format } from "date-fns";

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
 * Get all unique mkt_fields across all months
 * Used for Run Rate Analysis to show all available channels
 * @param metadata - Budget metadata containing month-based mkt_fields
 * @returns Flat Record<string, string> merging all months (later months override duplicate keys)
 */
export function getAllUniqueMktFields(metadata: BudgetMetadata): Record<string, string> {
  if (!metadata?.mkt_fields) {
    return {};
  }

  const allFields: Record<string, string> = {};

  // Sort months to ensure deterministic merge (later months override)
  const months = Object.keys(metadata.mkt_fields).sort();

  for (const month of months) {
    const monthFields = metadata.mkt_fields[month];
    Object.assign(allFields, monthFields);
  }

  return allFields;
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
