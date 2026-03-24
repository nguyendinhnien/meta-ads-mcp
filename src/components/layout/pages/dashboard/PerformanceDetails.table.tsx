import React from "react";

import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Columns3Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TableCell } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { UaPerformanceMetricDto } from "@/lib/type-dashboard";
import { cn } from "@/lib/utils";

import { formatPageCurrency, formatPageNumber, formatPagePercentage } from "./utils/format-utils";

export type SortOrder = "asc" | "desc" | null;

export interface SortState {
  column: string | null;
  order: SortOrder;
}

// ─── Column Definitions ───────────────────────────────────────────────────────

export const ROAS_ALL_COLS = [
  { id: "spend_roas", label: "Spend ROAS" },
  { id: "cpd", label: "CPD" },
  { id: "roas_0", label: "ROAS0" },
  { id: "roas_1", label: "ROAS1" },
  { id: "roas_3", label: "ROAS3" },
  { id: "roas_7", label: "ROAS7" },
  { id: "cpp_0", label: "CPP0" },
  { id: "cpp_1", label: "CPP1" },
  { id: "cpp_3", label: "CPP3" },
  { id: "cpp_7", label: "CPP7" },
  { id: "cppu_0", label: "CPPU0" },
  { id: "cppu_1", label: "CPPU1" },
  { id: "cppu_3", label: "CPPU3" },
  { id: "cppu_7", label: "CPPU7" },
  { id: "cv_0", label: "CV0" },
  { id: "cv_1", label: "CV1" },
  { id: "cv_3", label: "CV3" },
  { id: "cv_7", label: "CV7" },
] as const;

export const DEFAULT_ROAS_VISIBLE = new Set(["spend_roas", "cpd", "roas_0", "roas_1", "roas_3", "roas_7"]);

export const CPI_ALL_COLS = [
  { id: "spend_cpi", label: "Spend CPI" },
  { id: "cpi", label: "CPI" },
  { id: "cpm", label: "CPM" },
  { id: "ctr", label: "CTR" },
  { id: "cti", label: "CTI" },
] as const;

export const DEFAULT_CPI_VISIBLE = new Set(["spend_cpi", "cpi", "cpm", "ctr", "cti"]);

// ─── Default column widths ────────────────────────────────────────────────────

export const DEFAULT_COL_WIDTHS: Record<string, number> = {
  spend_cpi: 90,
  spend_roas: 90,
  cpi: 90,
  cpm: 90,
  ctr: 80,
  cti: 80,
  cpd: 90,
  roas_0: 80,
  roas_1: 80,
  roas_3: 80,
  roas_7: 80,
  cpp_0: 80,
  cpp_1: 80,
  cpp_3: 80,
  cpp_7: 80,
  cppu_0: 90,
  cppu_1: 90,
  cppu_3: 90,
  cppu_7: 90,
  cv_0: 80,
  cv_1: 80,
  cv_3: 80,
  cv_7: 80,
};

// ─── Truncated text with tooltip ─────────────────────────────────────────────

export const TruncatedText = ({ text, rtl = false }: { text: string | null | undefined; rtl?: boolean }) => {
  const str = text ?? "-";
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className="block overflow-hidden text-ellipsis whitespace-nowrap"
            style={rtl ? { direction: "rtl" } : undefined}
          >
            {str}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs wrap-break-word">
          {str}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// ─── Column Picker ────────────────────────────────────────────────────────────

export const ColumnPicker = ({
  cols,
  visibleCols,
  onChange,
}: {
  cols: ReadonlyArray<{ id: string; label: string }>;
  visibleCols: Set<string>;
  onChange: (cols: Set<string>) => void;
}) => (
  <Popover>
    <PopoverTrigger asChild>
      <Button variant="outline" size="sm" className="h-8 gap-1 px-2 text-xs">
        <Columns3Icon className="h-3.5 w-3.5" />
        Columns
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" className="w-44 p-2">
      <p className="text-muted-foreground mb-2 px-1 text-xs font-medium">Show / hide columns</p>
      <div className="flex flex-col gap-1">
        {cols.map((col) => (
          <label
            key={col.id}
            className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs"
          >
            <Checkbox
              checked={visibleCols.has(col.id)}
              onCheckedChange={(checked) => {
                const next = new Set(visibleCols);
                if (checked) next.add(col.id);
                else next.delete(col.id);
                onChange(next);
              }}
              className="h-3.5 w-3.5"
            />
            {col.label}
          </label>
        ))}
      </div>
    </PopoverContent>
  </Popover>
);

// ─── Collapsible metrics button (legacy - used in CreativeAnalysis) ───────────

export const CollapsibleMetricsButton = ({
  showSubMetrics,
  onToggle,
}: {
  showSubMetrics: boolean;
  onToggle: () => void;
}) => (
  <Button
    variant="ghost"
    size="sm"
    className="h-6 w-6 p-0"
    onClick={onToggle}
    title={showSubMetrics ? "Hide sub-metrics" : "Show sub-metrics"}
  >
    {showSubMetrics ? <ChevronUpIcon className="h-3.5 w-3.5" /> : <ChevronDownIcon className="h-3.5 w-3.5" />}
  </Button>
);

// ─── Row expand button ────────────────────────────────────────────────────────

export const RowExpandedButton = ({
  toggleRow,
  isRowExpanded,
  itemId,
}: {
  toggleRow: (id: string) => void;
  isRowExpanded: boolean;
  itemId: string;
}) => (
  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => toggleRow(itemId)}>
    {isRowExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
  </Button>
);

// ─── Formatters ───────────────────────────────────────────────────────────────

export const formatCurrency = (num: number | null | undefined, isCeil: boolean = false) => {
  if (num == undefined && num == null) return "-";
  return formatPageCurrency(isCeil ? Math.ceil(num) : num);
};
export const formatPercent = (num: number | null | undefined) => {
  if (num == undefined && num == null) return "-";
  return formatPagePercentage(num);
};
export const formatNumber = (num: number | null | undefined) => {
  if (num == undefined && num == null) return "-";
  return formatPageNumber(num);
};

// ─── Base cell/head components ────────────────────────────────────────────────

const MetricTableCell = ({ children, className, ...props }: React.ComponentProps<"td">) => (
  <TableCell className={cn("text-right text-xs", className)} {...props}>
    {children}
  </TableCell>
);

const MetricHead = ({
  id,
  label,
  colWidths,
  sortState,
  onSort,
}: {
  id: string;
  label: string;
  colWidths?: Record<string, number>;
  sortState?: SortState;
  onSort?: (col: string) => void;
}) => {
  const w = colWidths?.[id] ?? DEFAULT_COL_WIDTHS[id] ?? 90;
  const isActive = sortState?.column === id;
  const sortable = sortState && onSort;

  return (
    <th
      onClick={sortable ? () => onSort!(id) : undefined}
      className={cn(
        "text-muted-foreground h-10 px-2 text-right align-middle text-xs font-medium select-none",
        sortable && "hover:bg-muted cursor-pointer transition-colors",
      )}
      style={{ width: w, minWidth: w, maxWidth: w }}
    >
      <div className="flex items-center justify-end gap-1 overflow-hidden">
        <span className="truncate">{label}</span>
        {sortable && !isActive && <ArrowUpDownIcon className="text-muted-foreground h-3 w-3 shrink-0" />}
        {isActive && sortState.order === "asc" && <ArrowUpIcon className="text-primary h-3 w-3 shrink-0" />}
        {isActive && sortState.order === "desc" && <ArrowDownIcon className="text-primary h-3 w-3 shrink-0" />}
      </div>
    </th>
  );
};

// ─── CPI Headers / Cells ──────────────────────────────────────────────────────

export const CpiMetricHeaders = ({
  visibleCols,
  sortState,
  onSort,
  colWidths,
  onColWidthChange,
}: {
  visibleCols?: Set<string>;
  sortState?: SortState;
  onSort?: (column: string) => void;
  colWidths?: Record<string, number>;
  onColWidthChange?: (id: string, w: number) => void;
}) => {
  const show = (id: string) => !visibleCols || visibleCols.has(id);
  const head = (id: string, label: string) => (
    <MetricHead key={id} id={id} label={label} colWidths={colWidths} sortState={sortState} onSort={onSort} />
  );
  return (
    <>
      {show("spend_cpi") && head("spend_cpi", "Spend CPI")}
      {show("cpi") && head("cpi", "CPI")}
      {show("cpm") && head("cpm", "CPM")}
      {show("ctr") && head("ctr", "CTR")}
      {show("cti") && head("cti", "CTI")}
    </>
  );
};

export const CpiMetricCells = ({
  metric,
  visibleCols,
  colWidths,
}: {
  metric: UaPerformanceMetricDto;
  visibleCols?: Set<string>;
  colWidths?: Record<string, number>;
}) => {
  const show = (id: string) => !visibleCols || visibleCols.has(id);
  const w = (id: string) => colWidths?.[id] ?? DEFAULT_COL_WIDTHS[id] ?? 90;
  const cell = (id: string, content: string) => (
    <MetricTableCell key={id} style={{ width: w(id), minWidth: w(id), maxWidth: w(id) }}>
      <TruncatedText text={content} />
    </MetricTableCell>
  );
  return (
    <>
      {show("spend_cpi") && cell("spend_cpi", formatCurrency(metric.spend_cpi, true))}
      {show("cpi") && cell("cpi", formatCurrency(metric.cpi))}
      {show("cpm") && cell("cpm", formatCurrency(metric.cpm))}
      {show("ctr") && cell("ctr", formatPercent(metric.ctr))}
      {show("cti") && cell("cti", formatPercent(metric.cti))}
    </>
  );
};

// ─── ROAS Headers / Cells ─────────────────────────────────────────────────────

export const RoasMetricHeaders = ({
  visibleCols,
  sortState,
  onSort,
  colWidths,
  onColWidthChange,
}: {
  visibleCols: Set<string>;
  sortState?: SortState;
  onSort?: (column: string) => void;
  colWidths?: Record<string, number>;
  onColWidthChange?: (id: string, w: number) => void;
}) => {
  const show = (id: string) => visibleCols.has(id);
  const head = (id: string, label: string) => (
    <MetricHead key={id} id={id} label={label} colWidths={colWidths} sortState={sortState} onSort={onSort} />
  );
  return (
    <>
      {show("spend_roas") && head("spend_roas", "Spend ROAS")}
      {show("cpd") && head("cpd", "CPD")}
      {show("roas_0") && head("roas_0", "ROAS0")}
      {show("roas_1") && head("roas_1", "ROAS1")}
      {show("roas_3") && head("roas_3", "ROAS3")}
      {show("roas_7") && head("roas_7", "ROAS7")}
      {show("cpp_0") && head("cpp_0", "CPP0")}
      {show("cpp_1") && head("cpp_1", "CPP1")}
      {show("cpp_3") && head("cpp_3", "CPP3")}
      {show("cpp_7") && head("cpp_7", "CPP7")}
      {show("cppu_0") && head("cppu_0", "CPPU0")}
      {show("cppu_1") && head("cppu_1", "CPPU1")}
      {show("cppu_3") && head("cppu_3", "CPPU3")}
      {show("cppu_7") && head("cppu_7", "CPPU7")}
      {show("cv_0") && head("cv_0", "CV0")}
      {show("cv_1") && head("cv_1", "CV1")}
      {show("cv_3") && head("cv_3", "CV3")}
      {show("cv_7") && head("cv_7", "CV7")}
    </>
  );
};

export const RoasMetricCells = ({
  metric,
  visibleCols,
  colWidths,
}: {
  metric: UaPerformanceMetricDto;
  visibleCols: Set<string>;
  colWidths?: Record<string, number>;
}) => {
  const show = (id: string) => visibleCols.has(id);
  const w = (id: string) => colWidths?.[id] ?? DEFAULT_COL_WIDTHS[id] ?? 90;
  const cell = (id: string, content: string, dim = false) => (
    <MetricTableCell
      key={id}
      className={dim ? "text-muted-foreground" : undefined}
      style={{ width: w(id), minWidth: w(id), maxWidth: w(id) }}
    >
      <TruncatedText text={content} />
    </MetricTableCell>
  );

  const isNoData = (metric.spend_roas ?? 0) <= 0;

  if (isNoData) {
    const totalWidth = ROAS_ALL_COLS.filter(({ id }) => visibleCols.has(id)).reduce((sum, { id }) => sum + w(id), 0);

    if (totalWidth === 0) return null;

    return (
      <MetricTableCell
        className="text-muted-foreground text-center"
        colSpan={visibleCols.size}
        style={{ width: totalWidth, minWidth: totalWidth, maxWidth: totalWidth }}
      >
        No ROAS data
      </MetricTableCell>
    );
  }

  return (
    <>
      {show("spend_roas") && cell("spend_roas", formatCurrency(metric.spend_roas, true))}
      {show("cpd") && cell("cpd", formatCurrency(metric.cpd))}
      {show("roas_0") && cell("roas_0", formatPercent(metric.roas_0))}
      {show("roas_1") && cell("roas_1", formatPercent(metric.roas_1))}
      {show("roas_3") && cell("roas_3", formatPercent(metric.roas_3))}
      {show("roas_7") && cell("roas_7", formatPercent(metric.roas_7))}
      {show("cpp_0") && cell("cpp_0", formatCurrency(metric.cpp_0), true)}
      {show("cpp_1") && cell("cpp_1", formatCurrency(metric.cpp_1), true)}
      {show("cpp_3") && cell("cpp_3", formatCurrency(metric.cpp_3), true)}
      {show("cpp_7") && cell("cpp_7", formatCurrency(metric.cpp_7), true)}
      {show("cppu_0") && cell("cppu_0", formatCurrency(metric.cppu_0), true)}
      {show("cppu_1") && cell("cppu_1", formatCurrency(metric.cppu_1), true)}
      {show("cppu_3") && cell("cppu_3", formatCurrency(metric.cppu_3), true)}
      {show("cppu_7") && cell("cppu_7", formatCurrency(metric.cppu_7), true)}
      {show("cv_0") && cell("cv_0", formatPercent(metric.cv_0), true)}
      {show("cv_1") && cell("cv_1", formatPercent(metric.cv_1), true)}
      {show("cv_3") && cell("cv_3", formatPercent(metric.cv_3), true)}
      {show("cv_7") && cell("cv_7", formatPercent(metric.cv_7), true)}
    </>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────

export const getStatusBadge = (status: string) => {
  if (!status || status == null || status == undefined) {
    return <Badge variant="outline">Unknown</Badge>;
  }
  switch (status.toLowerCase()) {
    case "active":
      return <Badge className="border-emerald-500/30 bg-emerald-500/20 text-emerald-400">Active</Badge>;
    case "paused":
      return <Badge variant="secondary">Paused</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

// ─── Resizable name column header ─────────────────────────────────────────────

export const ResizableNameHeader = ({
  label,
  width,
  onWidthChange,
  align = "left",
  className,
  children,
  column,
  sortState,
  onSort,
  style,
}: {
  label?: string;
  width: number;
  onWidthChange: (w: number) => void;
  align?: "left" | "right";
  className?: string;
  children?: React.ReactNode;
  column?: string;
  sortState?: SortState;
  onSort?: (column: string) => void;
  style?: React.CSSProperties;
}) => {
  const startX = React.useRef(0);
  const startW = React.useRef(0);

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    startX.current = e.clientX;
    startW.current = width;

    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX.current;
      onWidthChange(Math.min(600, Math.max(100, startW.current + delta)));
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const sortable = column && sortState && onSort;
  const isActive = sortable && sortState.column === column;

  return (
    <th
      onClick={sortable ? () => onSort!(column!) : undefined}
      className={cn(
        "text-muted-foreground relative h-10 px-2 align-middle text-xs font-medium select-none",
        sortable && "hover:bg-muted cursor-pointer transition-colors",
        align === "right" ? "text-right" : "text-left",
        className,
      )}
      style={{ width, minWidth: width, maxWidth: width, ...style }}
    >
      <div className={cn("flex items-center gap-1", align === "right" ? "justify-end" : "justify-start")}>
        <span>{children ?? label}</span>
        {sortable && !isActive && <ArrowUpDownIcon className="text-muted-foreground h-3 w-3 shrink-0" />}
        {isActive && sortState.order === "asc" && <ArrowUpIcon className="text-primary h-3 w-3 shrink-0" />}
        {isActive && sortState.order === "desc" && <ArrowDownIcon className="text-primary h-3 w-3 shrink-0" />}
      </div>
      <div
        onMouseDown={onMouseDown}
        onClick={(e) => e.stopPropagation()}
        className="hover:bg-primary/30 absolute top-0 right-0 z-10 h-full w-2 cursor-col-resize"
      />
    </th>
  );
};
