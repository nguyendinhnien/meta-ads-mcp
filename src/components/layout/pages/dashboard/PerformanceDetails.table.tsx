import { Button } from "@/components/ui/button";
import { TableCell, TableHead } from "@/components/ui/table";
import { UaPerformanceMetricDto } from "@/lib/type-dashboard";
import { ChevronDownIcon, ChevronUpIcon, MinusIcon, PlusIcon } from "lucide-react";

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

const KebabMenuIcon = () => (
  <div className="flex flex-col items-center justify-center gap-0.5">
    <div className="w-1 h-1 rounded-full bg-current" />
    <div className="w-1 h-1 rounded-full bg-current" />
    <div className="w-1 h-1 rounded-full bg-current" />
  </div>
);

const ExternalLinkIcon = () => (
  <div className="relative w-4 h-4">
    <div className="absolute inset-1 border border-current rounded-sm" />
    <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-current" />
  </div>
);

const SettingsIcon = () => (
  <div className="relative w-4 h-4">
    <div className="absolute inset-1 rounded-full border border-current" />
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-1 h-1 rounded-full bg-current" />
    </div>
  </div>
);


export const formatCurrency = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
export const formatPercent = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return `${(num * 100).toFixed(1)}%`;
};
export const formatNumber = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return num.toLocaleString();
};

// Table Headers
export const CpiMetricHeaders = () => (
  <>
    <TableHead className="text-xs text-right">Spending</TableHead>
    <TableHead className="text-xs text-right">CPI</TableHead>
    <TableHead className="text-xs text-right">CPM</TableHead>
    <TableHead className="text-xs text-right">CTR</TableHead>
    <TableHead className="text-xs text-right">CTI</TableHead>
  </>
);

export const RoasMetricHeaders = ({ showSubMetrics }: { showSubMetrics: boolean }) => (
  <>
    <TableHead className="text-xs text-right">Spending</TableHead>
    <TableHead className="text-xs text-right">CPD</TableHead>
    <TableHead className="text-xs text-right">ROAS0</TableHead>
    <TableHead className="text-xs text-right">ROAS1</TableHead>
    <TableHead className="text-xs text-right">ROAS3</TableHead>
    <TableHead className="text-xs text-right">ROAS7</TableHead>
    {showSubMetrics && (
      <>
        <TableHead className="text-xs text-right text-muted-foreground">CPP0</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPP1</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPP3</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPP7</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPPU0</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPPU1</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPPU3</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CPPU7</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CV0</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CV1</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CV3</TableHead>
        <TableHead className="text-xs text-right text-muted-foreground">CV7</TableHead>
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
    <TableCell className="text-xs text-right">{formatCurrency(metric.spend)}</TableCell>
    <TableCell className="text-xs text-right">{formatCurrency(metric.cpi)}</TableCell>
    <TableCell className="text-xs text-right">{formatCurrency(metric.cpm)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.ctr)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.cti)}</TableCell>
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
    <TableCell className="text-xs text-right">{formatCurrency(metric.spend)}</TableCell>
    <TableCell className="text-xs text-right">{formatCurrency(metric.cpd)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.roas_0)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.roas_1)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.roas_3)}</TableCell>
    <TableCell className="text-xs text-right">{formatPercent(metric.roas_7)}</TableCell>
    {showSubMetrics && (
      <>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cpp_0)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cpp_1)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cpp_3)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cpp_7)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cppu_0)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cppu_1)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cppu_3)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(metric.cppu_7)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(metric.cv_0)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(metric.cv_1)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(metric.cv_3)}</TableCell>
        <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(metric.cv_7)}</TableCell>
      </>
    )}
  </>
);
