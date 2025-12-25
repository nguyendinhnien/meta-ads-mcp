import { capitalizeFirstLetter, cn, formatCurrency } from "@/lib/utils";
import { getPercentDiffColorClass, getStatusBadgeColors } from "../budget-report-colors";
import type { BudgetMetadata, ReportIdentifier, ReportResponse } from "./budget-projection-types";

// Column group configuration
export interface ColumnGroup {
  label: string;
  color: string | null;
  width?: string;
  columns: Array<{
    key: string;
    label: string;
    format?: "currency" | "percentage-diff" | "percentage-ratio" | "status" | "actions";
    width?: string;
    groupKey?: string;
  }>;
}

// Static data columns (always present)
export const STATIC_DATA_COLUMNS = [
  { key: "gross_rev", label: "Gross Rev", format: "currency" as const },
  { key: "net_rev", label: "Net Rev", format: "currency" as const },
];

// Format mkt field names to display labels
// Example: "fb_app_install" → "Fb App Install"
function formatMktFieldLabel(field: string): string {
  return field
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Build dynamic mkt columns from metadata
export function buildMktColumns(mktFields: Record<string, string>) {
  if (!mktFields) return [];

  // Define the desired order for mkt fields (by key)
  const desiredOrder = [
    "fb_app_install",
    "fb_boost_post",
    "google",
    "apple",
    "avow",
    "mobupps",
    "native_x"
  ];

  // Sort entries based on the desired order
  const sortedEntries = Object.entries(mktFields).sort(([fieldA], [fieldB]) => {
    const indexA = desiredOrder.indexOf(fieldA);
    const indexB = desiredOrder.indexOf(fieldB);

    // If both are in the desired order, sort by their position
    if (indexA !== -1 && indexB !== -1) {
      return indexA - indexB;
    }
    // If only A is in the order, A comes first
    if (indexA !== -1) return -1;
    // If only B is in the order, B comes first
    if (indexB !== -1) return 1;
    // If neither is in the order, sort alphabetically
    return fieldA.localeCompare(fieldB);
  });

  return sortedEntries.map(([field, label]) => ({
    key: `mkt.${field}`,
    label,
    format: "currency" as const,
  }));
}

// Build complete data columns (static + dynamic)
export function buildDataColumns(metadata: BudgetMetadata, currentMonth: string) {
  return [
    ...STATIC_DATA_COLUMNS,
    ...buildMktColumns(metadata.mkt_fields[currentMonth]),
  ];
}

// Get complete column groups with dynamic data columns
export function getColumnGroups(metadata: BudgetMetadata, currentMonth: string): Record<string, ColumnGroup> {
  return {
    ...COLUMN_GROUPS,
    data: {
      ...COLUMN_GROUPS.data,
      columns: buildDataColumns(metadata, currentMonth),
    },
  };
}

export const COLUMN_GROUPS: Record<string, ColumnGroup> = {
  grouping: {
    label: "Grouping",
    color: "blue",
    columns: [
      { key: "country", label: "Country", groupKey: "country" },
      { key: "game_group", label: "Game Group", groupKey: "game_group" },
      { key: "portal", label: "Portal", groupKey: "portal" },
      { key: "platform", label: "Platform", groupKey: "platform" },
    ],
  },
  data: {
    label: "Data",
    color: "purple",
    width: "min-w-[120px]",
    columns: [
      // Note: This is now a placeholder. Use getColumnGroups(metadata) for dynamic columns
      { key: "gross_rev", label: "Gross Rev", format: "currency" },
      { key: "net_rev", label: "Net Rev", format: "currency" },
    ],
  },
  calculated: {
    label: "Calculated",
    color: "emerald",
    columns: [
      { key: "total_mkt", label: "Total MKT", format: "currency" },
      { key: "pct_diff_last_month", label: "% Diff Last Month", format: "percentage-diff" },
      { key: "mkt_net_rev_ratio", label: "MKT / Net Rev", format: "percentage-ratio" },
      { key: "profit", label: "Profit", format: "currency" },
      { key: "status", label: "Status", format: "status" },
    ],
  },
  action: {
    label: "Action",
    color: null,
    columns: [
      { key: "action", label: "Actions", format: "actions" },
    ],
  },
} as const;

// Fixed column widths for sticky positioning (in pixels)
export const COLUMN_WIDTHS = {
  checkbox: 40,
  country: 60,
  game_group: 60,
  portal: 60,
  platform: 60,
  action: 80,
} as const;

// Color class mappings for Tailwind (must be complete class names for JIT compilation)
export const BG_COLOR_CLASSES = {
  blue: {
    header: "bg-blue-50 dark:bg-blue-950",
    cell: "bg-blue-50 dark:bg-blue-950",
  },
  purple: {
    header: "bg-purple-50 dark:bg-purple-950",
    cell: "bg-purple-50 dark:bg-purple-950",
  },
  emerald: {
    header: "bg-emerald-50 dark:bg-emerald-950",
    cell: "bg-emerald-50 dark:bg-emerald-950",
  },
} as const;

// Utility function to get unique row identifier
export const getRowId = (row: ReportResponse): string => {
  // New identifier format: portal-platform-month-version
  // Portal format: {country}_{gamegroup} (country and game_group are encoded in portal)
  return `${row.portal}-${row.platform}-${row.country}-${row.game_group}-${row.report_month}-${row.version}`;
};

// Helper to extract report identifier from report response
export const getReportIdentifier = (row: ReportResponse): ReportIdentifier => ({
  portal: row.portal,
  platform: row.platform,
  report_month: row.report_month,
  version: row.version
});

// Helper to calculate cumulative left offset for sticky columns
export const calculateStickyLeft = (columnKey: string, visibleColumns: string[]): number => {
  const columnOrder = ['country', 'game_group', 'portal', 'platform'];
  const index = columnOrder.indexOf(columnKey);
  if (index === -1) return 0;

  let offset = 0;
  for (let i = 0; i < index; i++) {
    const col = columnOrder[i];
    if (visibleColumns.includes(col)) {
      offset += COLUMN_WIDTHS[col as keyof typeof COLUMN_WIDTHS];
    }
  }
  return offset;
};

// Generate Tailwind classes for column groups
export const getColumnClasses = (groupColor: string | null, isHeader: boolean) => {
  if (!groupColor || !(groupColor in BG_COLOR_CLASSES)) return "whitespace-nowrap";

  const colorType = groupColor as keyof typeof BG_COLOR_CLASSES;
  const variant = isHeader ? "header" : "cell";
  const classes = BG_COLOR_CLASSES[colorType][variant];

  return cn("whitespace-nowrap", classes);
};

// Format currency for page display
export function formatPageCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined || isNaN(Number(value)) || value === 0) return "-";
  // *100 to divide in format
  const number = formatCurrency(value as number * 100, true, "en-US", "VND");
  const numberPart = number
    .replace(/[^\d,.-]/g, '')
    .trim();
  const vndSymbol = '₫';
  return `${numberPart}${vndSymbol}`;
}

// Parse formatted currency string back to raw number
export function parsePageCurrency(value: string | number | null | undefined): number {
  // Already a number - return as is
  if (typeof value === 'number') return value;

  // Null/undefined/empty - return 0
  if (value === null || value === undefined || value === '') return 0;

  // Convert to string and clean
  const cleaned = String(value)
    .replace(/[,\s₫]/g, '') // Remove commas, spaces, VND symbol
    .replace(/[^\d.-]/g, '') // Keep only digits, decimal, negative sign
    .trim();

  // Parse to number
  const parsed = parseFloat(cleaned);

  // Return 0 if NaN, otherwise return parsed value (with decimals)
  return isNaN(parsed) ? 0 : parsed;
}

// Format input value while typing - preserves trailing dots and partial decimals
export function formatInputWhileTyping(value: string): string {
  if (!value) return '';

  // Remove existing commas for parsing
  const cleaned = value
    .replace(/[^0-9.-]/g, '')       // 1. Remove everything except digits, dots, and dashes
    .replace(/(?!^)-/g, '')         // 2. Remove any dash that is NOT at the start
    .replace(/(\..*)\./g, '$1');    // 3. (Optional) Remove subsequent decimal points

  // Check for trailing dot
  const hasTrailingDot = cleaned.endsWith('.');

  // If it's not a valid number (except for trailing dot), return as-is
  const testValue = hasTrailingDot ? cleaned.slice(0, -1) : cleaned;
  if (testValue && isNaN(parseFloat(testValue))) return value;

  // Split into integer and decimal parts
  const parts = cleaned.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];

  // Format integer part with thousand separators
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Reconstruct the value
  if (hasTrailingDot) {
    return formattedInteger + '.';
  } else if (decimalPart !== undefined) {
    return formattedInteger + '.' + decimalPart;
  } else {
    return formattedInteger;
  }
}

// Format percentage values
export function formatPagePercentage(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "-";
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  const percentNum = numValue * 100;
  //const sign = numValue >= 0 ? "+" : "";
  return `${percentNum.toFixed(2)}%`;
}

// Format cell value based on type
export const formatCellValue = (row: ReportResponse, column: any) => {
  // Handle nested mkt fields
  let value: any;
  if (column.key.startsWith('mkt.')) {
    const mktKey = column.key.split('.')[1];
    value = row.mkt?.[mktKey];
  } else {
    value = row[column.key as keyof ReportResponse];
  }

  if (column.key === "game_group") {
    value = capitalizeFirstLetter(value as string);
  }

  switch (column.format) {
    case "currency":
      return formatPageCurrency(value || 0);
    case "percentage-diff":
      return value ? (
        <span className={getPercentDiffColorClass(value as number)}>
          {formatPagePercentage(value as number)}
        </span>
      ) : "-";
    case "percentage-ratio":
      return value ? formatPagePercentage((value as number)) : "-";
    case "status": {
      const statusColors = getStatusBadgeColors(value as "approved" | "pending");
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize",
            statusColors.badge
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", statusColors.dot)} />
          {value}
        </span>
      );
    }
    default:
      return value;
  }
};