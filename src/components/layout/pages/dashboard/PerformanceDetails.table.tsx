import { Button } from "@/components/ui/button";
import { TableCell, TableHead } from "@/components/ui/table";
import { UaPerformanceMetricDto } from "@/lib/type-dashboard";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, ChevronUpIcon, MinusIcon, PlusIcon } from "lucide-react";
import { formatPageCurrency, formatPageNumber, formatPagePercentage } from "./utils/format-utils";
import { Badge } from "@/components/ui/badge";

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
export const CpiMetricHeaders = () => (
  <>
    <MetricTableHead>Spending</MetricTableHead>
    <MetricTableHead>CPI</MetricTableHead>
    <MetricTableHead>CPM</MetricTableHead>
    <MetricTableHead>CTR</MetricTableHead>
    <MetricTableHead>CTI</MetricTableHead>
  </>
);

export const RoasMetricHeaders = ({ showSubMetrics }: { showSubMetrics: boolean }) => (
  <>
    <MetricTableHead>Spending</MetricTableHead>
    <MetricTableHead>CPD</MetricTableHead>
    <MetricTableHead>ROAS0</MetricTableHead>
    <MetricTableHead>ROAS1</MetricTableHead>
    <MetricTableHead>ROAS3</MetricTableHead>
    <MetricTableHead>ROAS7</MetricTableHead>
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