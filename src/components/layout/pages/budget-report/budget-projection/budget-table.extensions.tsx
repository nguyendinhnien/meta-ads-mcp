import { capitalizeFirstLetter, cn, formatCurrency } from "@/lib/utils";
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
  return mktFields ? Object.entries(mktFields).map(([field, label]) => ({
    key: `mkt.${field}`,
    label,
    format: "currency" as const,
  })) : [];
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
export function formatPageCurrency(value: number | string): string {
  if (isNaN(Number(value)) || value === 0) return "";
  // *100 to divide in format
  const number = formatCurrency(value as number * 100, true, "en-US", "VND");
  const numberPart = number
    .replace(/[^\d,.]/g, '')
    .trim();
  const vndSymbol = '₫';
  return `${numberPart}${vndSymbol}`;
}

// Format percentage values
export function formatPagePercentage(value: number | string): string {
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
        <span
          className={cn(
            (value as number) >= 0
              ? "text-green-600 dark:text-green-400"
              : "text-red-600 dark:text-red-400"
          )}
        >
          {formatPagePercentage(value as number)}
        </span>
      ) : "-";
    case "percentage-ratio":
      return value ? formatPagePercentage((value as number)) : "-";
    case "status":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize",
            value === "approved"
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
              : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              value === "approved"
                ? "bg-green-600 dark:bg-green-400"
                : "bg-yellow-600 dark:bg-yellow-400"
            )}
          />
          {value}
        </span>
      );
    default:
      return value;
  }
};