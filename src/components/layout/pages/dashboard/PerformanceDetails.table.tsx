import { Button } from "@/components/ui/button";
import { TableCell, TableHead } from "@/components/ui/table";
import { UaPerformanceMetricDto } from "@/lib/type-dashboard";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, ChevronUpIcon, MinusIcon, PlusIcon, ArrowUpIcon, ArrowDownIcon, ArrowUpDownIcon } from "lucide-react";
import { formatPageCurrency, formatPageNumber, formatPagePercentage } from "./utils/format-utils";
import { Badge } from "@/components/ui/badge";

export type SortOrder = 'asc' | 'desc' | null;

export interface SortState {
  column: string | null;
  order: SortOrder;
}

export const CollapsibleMetricsButton = ({ showSubMetrics, onToggle }: { showSubMetrics: boolean; onToggle: () => void }) => (
  <Button
    variant="ghost"
    size="sm"
    className="h-6 w-6 p-0"
    onClick={onToggle}
  >
    {showSubMetrics ? (
      <MinusIcon className="w-4 h-4" />
    ) : (
      <PlusIcon className="w-4 h-4" />
    )}
  </Button>
);

export const RowExpandedButton = ({ toggleRow, isRowExpanded, itemId }: { toggleRow: (id: string) => void; isRowExpanded: boolean; itemId: string }) => (
  <Button
    variant="ghost"
    size="sm"
    className="h-6 w-6 p-0"
    onClick={() => toggleRow(itemId)}
  >
    {isRowExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
  </Button>
);


export const formatCurrency = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPageCurrency(num);
};
export const formatPercent = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPagePercentage(num);
};
export const formatNumber = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPageNumber(num);
};

const MetricTableHead = ({
  children,
  className,
  ...props
}: React.ComponentProps<"th">) => (
  <TableHead className={cn("text-xs text-right", className)} {...props}>
    {children}
  </TableHead>
);

const SortableMetricTableHead = ({
  label,
  column,
  sortState,
  onSort,
  className,
  ...props
}: React.ComponentProps<"th"> & {
  label: string;
  column: string;
  sortState: SortState;
  onSort: (column: string) => void;
}) => {
  const isActive = sortState.column === column;

  return (
    <TableHead
      onClick={() => onSort(column)}
      className={cn("text-xs text-right cursor-pointer select-none hover:bg-muted/50 transition-colors", className)}
      {...props}
    >
      <div className="flex items-center justify-end gap-2">
        <span>{label}</span>
        {!isActive && <ArrowUpDownIcon className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
        {isActive && sortState.order === 'asc' && <ArrowUpIcon className="w-3 h-3 text-primary flex-shrink-0" />}
        {isActive && sortState.order === 'desc' && <ArrowDownIcon className="w-3 h-3 text-primary flex-shrink-0" />}
      </div>
    </TableHead>
  );
};

const MetricTableHeadHidden = ({
  children,
  className,
  ...props
}: React.ComponentProps<"th">) => (
  <TableHead className={cn("text-xs text-right text-muted-foreground", className)} {...props}>
    {children}
  </TableHead>
);
const MetricTableCell = ({
  children,
  className,
  ...props
}: React.ComponentProps<"td">) => (
  <TableCell className={cn("text-xs text-right", className)} {...props}>
    {children}
  </TableCell>
);

const MetricTableCellHidden = ({
  children,
  className,
  ...props
}: React.ComponentProps<"td">) => (
  <TableCell className={cn("text-xs text-right text-muted-foreground", className)} {...props}>
    {children}
  </TableCell>
);


// Table Headers
export const CpiMetricHeaders = ({ sortState, onSort }: { sortState?: SortState; onSort?: (column: string) => void }) => {
  if (!sortState || !onSort) {
    // Non-sortable version
    return (
      <>
        <MetricTableHead>Spending</MetricTableHead>
        <MetricTableHead>CPI</MetricTableHead>
        <MetricTableHead>CPM</MetricTableHead>
        <MetricTableHead>CTR</MetricTableHead>
        <MetricTableHead>CTI</MetricTableHead>
      </>
    );
  }

  // Sortable version
  return (
    <>
      <SortableMetricTableHead label="Spending" column="spend" sortState={sortState} onSort={onSort} />
      <SortableMetricTableHead label="CPI" column="cpi" sortState={sortState} onSort={onSort} />
      <SortableMetricTableHead label="CPM" column="cpm" sortState={sortState} onSort={onSort} />
      <SortableMetricTableHead label="CTR" column="ctr" sortState={sortState} onSort={onSort} />
      <SortableMetricTableHead label="CTI" column="cti" sortState={sortState} onSort={onSort} />
    </>
  );
};

export const RoasMetricHeaders = ({ showSubMetrics, sortState, onSort }: { showSubMetrics: boolean; sortState?: SortState; onSort?: (column: string) => void }) => {
  const sortable = sortState && onSort;

  return (
    <>
      {sortable ? (
        <SortableMetricTableHead label="Spending" column="spend" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>Spending</MetricTableHead>
      )}
      {sortable ? (
        <SortableMetricTableHead label="CPD" column="cpd" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>CPD</MetricTableHead>
      )}
      {sortable ? (
        <SortableMetricTableHead label="ROAS0" column="roas0" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>ROAS0</MetricTableHead>
      )}
      {sortable ? (
        <SortableMetricTableHead label="ROAS1" column="roas1" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>ROAS1</MetricTableHead>
      )}
      {sortable ? (
        <SortableMetricTableHead label="ROAS3" column="roas3" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>ROAS3</MetricTableHead>
      )}
      {sortable ? (
        <SortableMetricTableHead label="ROAS7" column="roas7" sortState={sortState} onSort={onSort} />
      ) : (
        <MetricTableHead>ROAS7</MetricTableHead>
      )}
      {showSubMetrics && (
        <>
          <MetricTableHeadHidden>CPP0</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPP1</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPP3</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPP7</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPPU0</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPPU1</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPPU3</MetricTableHeadHidden>
          <MetricTableHeadHidden>CPPU7</MetricTableHeadHidden>
          <MetricTableHeadHidden>CV0</MetricTableHeadHidden>
          <MetricTableHeadHidden>CV1</MetricTableHeadHidden>
          <MetricTableHeadHidden>CV3</MetricTableHeadHidden>
          <MetricTableHeadHidden>CV7</MetricTableHeadHidden>
        </>
      )}
    </>
  );
};

// Table Cells
export const CpiMetricCells = ({
  metric,
}: {
  metric: UaPerformanceMetricDto;
}) => (
  <>
    <MetricTableCell>{formatCurrency(metric.spend)}</MetricTableCell>
    <MetricTableCell>{formatCurrency(metric.cpi)}</MetricTableCell>
    <MetricTableCell>{formatCurrency(metric.cpm)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.ctr)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.cti)}</MetricTableCell>
  </>
);

export const RoasMetricCells = ({
  metric,
  showSubMetrics,
}: {
  metric: UaPerformanceMetricDto;
  showSubMetrics: boolean;
}) => (
  <>
    <MetricTableCell>{formatCurrency(metric.spend)}</MetricTableCell>
    <MetricTableCell>{formatCurrency(metric.cpd)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.roas_0)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.roas_1)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.roas_3)}</MetricTableCell>
    <MetricTableCell>{formatPercent(metric.roas_7)}</MetricTableCell>
    {showSubMetrics && (
      <>
        <MetricTableCellHidden>{formatCurrency(metric.cpp_0)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cpp_1)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cpp_3)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cpp_7)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cppu_0)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cppu_1)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cppu_3)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatCurrency(metric.cppu_7)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatNumber(metric.cv_0)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatNumber(metric.cv_1)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatNumber(metric.cv_3)}</MetricTableCellHidden>
        <MetricTableCellHidden>{formatNumber(metric.cv_7)}</MetricTableCellHidden>
      </>
    )}
  </>
);


export const getStatusBadge = (status: string) => {
  if (!status || status == null || status == undefined) {
    return <Badge variant="outline">Unknown</Badge>;
  }
  switch (status.toLowerCase()) {
    case 'active':
      return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Active</Badge>;
    case 'paused':
      return <Badge variant="secondary">Paused</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};