import { Fragment, useCallback, useEffect, useMemo, useState } from "react";

import {
  AlertCircleIcon,
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FilterIcon,
  InfoIcon,
  Loader2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";

import type { AlertType, TrackingItemExtended } from "../../budget-manage-types";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import {
  calculateTrackingTotals,
  getDaysPassedInMonth,
  sortChannels,
  transformCostToAlertType,
  transformTrackingItemsDataByApp,
} from "../../utils/common-utils";
import { getRoleDescription } from "../../utils/description-helper";
import { exportToExcel, exportToPDF } from "../../utils/export-utils";
import {
  formatPDFNumber,
  formatPageCurrency,
  formatPageCurrencyCost,
  formatPageNumber,
  formatPagePercentage,
  getRunRateBackgroundClass,
} from "../../utils/format-utils";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { RoleBasedAlert } from "../shared/RoleBasedAlert";
import { AlertStatusBadge, StatusBadge } from "../shared/StatusBadge";

export const Phase3Tracking = () => {
  const { role, filters } = useBudgetManage();
  const { getTrackingData, isLoading, isError } = useApiBudgetManage();

  const [trackingData, setTrackingData] = useState<TrackingItemExtended[]>([]);
  const [viewMode, setViewMode] = useState<"overall" | "detail">("detail");
  const [alertFilter, setAlertFilter] = useState<AlertType[]>([]);
  const [showInitialColumns, setShowInitialColumns] = useState(false);
  const [actualCostSort, setActualCostSort] = useState<"asc" | "desc" | null>(null);

  const toggleActualCostSort = () => {
    setActualCostSort((prev) => (prev === "asc" ? "desc" : prev === "desc" ? null : "asc"));
  };

  const ALERT_OPTIONS: { value: AlertType; label: string }[] = [
    { value: "over", label: "Over" },
    { value: "high", label: "High" },
    { value: "normal", label: "Normal" },
  ];

  const toggleAlertFilter = (value: AlertType) => {
    setAlertFilter((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  };

  const trackingDataAppGrouped = useMemo(() => transformTrackingItemsDataByApp(trackingData), [trackingData]);

  const filteredTrackingData = useMemo(() => {
    if (alertFilter.length === 0) return trackingDataAppGrouped;

    if (viewMode === "overall") {
      return trackingDataAppGrouped.filter((appGroup) => {
        const overallAlert = transformCostToAlertType(appGroup.app_total.official_cost, appGroup.app_total.actual_cost);
        return alertFilter.includes(overallAlert);
      });
    }

    return trackingDataAppGrouped
      .map((appGroup) => ({
        ...appGroup,
        app_items: appGroup.app_items
          .map((item) => ({
            ...item,
            channels: item.channels.filter((ch) => alertFilter.includes(ch.alert)),
          }))
          .filter((item) => item.channels.length > 0),
      }))
      .filter((appGroup) => appGroup.app_items.length > 0);
  }, [trackingDataAppGrouped, alertFilter, viewMode]);

  // Fetch tracking data when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getTrackingData(filters);
      if (result.data) {
        setTrackingData(result.data);
      }
    };

    fetchData();
  }, [filters, getTrackingData]);

  // Memoized calculations (performance optimization)
  const daysInMonth = useMemo(() => getDaysPassedInMonth(), []);

  const totals = useMemo(() => calculateTrackingTotals(trackingData), [trackingData]);

  const totalActualMarketing = totals.actual_cost;
  const totalOfficialMarketing = totals.official_cost;

  const gamesOverBudget = useMemo(() => {
    return trackingDataAppGrouped.filter((appGroup) => {
      const plan = appGroup.app_total.official_cost;
      const actual = appGroup.app_total.actual_cost;
      return plan > 0 && actual > 0 && actual > plan;
    }).length;
  }, [trackingDataAppGrouped]);

  // Memoized export handlers (useCallback for performance)
  const handleExportExcel = useCallback(() => {
    const exportData = trackingData.flatMap((item) =>
      item.channels.map((channel) => ({
        AppName: item.app_name,
        Platform: item.platform,
        Channel: channel.channel,
        "Initial Marketing Cost": channel.init_cost,
        "Initial Installs": channel.init_install,
        "Initial CPI": channel.init_cpi.toFixed(2),
        "Adjust Marketing Cost": channel.adjust_cost,
        "Adjust Installs": channel.adjust_install,
        "Adjust CPI": channel.adjust_cpi.toFixed(2),
        "Official Marketing Cost": channel.official_cost,
        "Official Installs": channel.official_install,
        "Official CPI": channel.official_cpi.toFixed(2),
        "Actual Marketing Cost": channel.actual_cost,
        "Actual Installs": channel.actual_install,
        "Actual CPI": channel.actual_cpi.toFixed(2),
        "Run Rate Rev": `${item.rev_plan_run_rate.toFixed(2)}%`,
        "Run Rate Marketing Cost": `${channel.run_rate_cost.toFixed(1)}%`,
        "Run Rate Installs": `${channel.run_rate_install.toFixed(1)}%`,
        Rationale: channel.rationales || "-",
      })),
    );
    exportToExcel(exportData, "Phase3_Budget_Tracking", "Tracking");
  }, [trackingData]);

  const handleExportPDF = useCallback(() => {
    const columns = [
      "AppName",
      "Platform",
      "Channel",
      "Adjust Cost",
      "Adjust Installs",
      "Adjust CPI",
      "Official Cost",
      "Official Installs",
      "Official CPI",
      "Actual Cost",
      "Daily Cost",
      "Actual Installs",
      "Actual CPI",
      "Run Rate Rev",
      "Run Rate Cost",
      "Run Rate Installs",
      "Rationale",
    ];

    const rows = trackingData.flatMap((item) =>
      item.channels.map((channel) => [
        item.app_name,
        item.platform,
        channel.channel,
        formatPDFNumber(channel.init_cost),
        formatPDFNumber(channel.init_install),
        formatPDFNumber(channel.init_cpi),

        formatPDFNumber(channel.official_cost),
        formatPDFNumber(channel.official_install),
        formatPDFNumber(channel.official_cpi),

        formatPDFNumber(channel.actual_cost),
        formatPDFNumber(channel.actual_cost / daysInMonth),
        formatPDFNumber(channel.actual_install),
        formatPDFNumber(channel.actual_cpi),

        formatPagePercentage(item.rev_plan_run_rate),
        formatPagePercentage(channel.run_rate_cost),
        formatPagePercentage(channel.run_rate_install),

        channel.rationales,
      ]),
    );

    exportToPDF(columns, rows, "Phase3_Budget_Tracking", "Budget & Performance Tracking Report");
  }, [daysInMonth, trackingData]);

  // Loading state
  if (isLoading && trackingData.length === 0) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <RoleBasedAlert
        staticContent="Failed to load tracking data. Please try again later."
        icon={AlertCircleIcon}
        variant="destructive"
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Loading indicator for refetch */}
      {isLoading && trackingData.length > 0 && (
        <div className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2Icon className="h-3 w-3 animate-spin" />
          <span>Refreshing data...</span>
        </div>
      )}

      {/* Run-rate explanation */}
      <RoleBasedAlert
        staticContent={
          <>
            <strong>Final Plan Calculation:</strong> {getRoleDescription(role, 3, "role")}.
          </>
        }
        icon={InfoIcon}
        className="border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300"
      />

      {/* Version Layer Filter */}
      {/* <div className="bg-card rounded-xl border p-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <LayersIcon className="h-4 w-4 text-primary" />
            <span className="font-medium text-sm">Approval Version</span>
          </div>
          <Select value={selectedVersion} onValueChange={setSelectedVersion}>
            <SelectTrigger className="w-70 bg-background">
              <SelectValue placeholder="Select Version" />
            </SelectTrigger>
            <SelectContent>
              {APPROVAL_VERSIONS.map((version) => (
                <SelectItem key={version.value} value={version.value}>
                  {version.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            {selectedVersion === "v1"
              ? "Viewing data from first official approval"
              : "Viewing data from revised official approval"}
          </span>
        </div>
      </div> */}

      {/* Summary Stats - Finance Professional Style */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">Official Approved MKT</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{formatPageCurrency(totalOfficialMarketing)}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">Actual Marketing</p>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{formatPageCurrency(totalActualMarketing)}</p>
        </div>
        <div className="rounded-lg border-l-4 border-slate-200 border-l-cyan-500 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">Budget Utilization</p>
          <p className="text-2xl font-bold text-cyan-600">
            {formatPagePercentage((totalActualMarketing / totalOfficialMarketing) * 100)}
          </p>
        </div>
        <div className="rounded-lg border-l-4 border-slate-200 border-l-rose-500 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="mb-1 text-xs font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">Appnames Over Budget</p>
          <p className="text-2xl font-bold text-rose-600">{gamesOverBudget}</p>
        </div>
      </div>

      {/* Detailed Tracking Table */}
      <Card className="overflow-hidden border shadow-sm">
        <CardHeader className="bg-accent border-b">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Budget & Performance Tracking</CardTitle>
              <CardDescription>Run Rate % (Actual vs Final Plan)</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={viewMode}
                onValueChange={(value) => value && setViewMode(value as "overall" | "detail")}
                className="bg-muted rounded-full"
              >
                {(["overall", "detail"] as const).map((mode) => (
                  <ToggleGroupItem
                    key={mode}
                    value={mode}
                    className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=off]:text-muted-foreground font-bold capitalize"
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 border-slate-300 dark:border-slate-600">
                    <DownloadIcon className="h-4 w-4" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleExportExcel} className="cursor-pointer gap-2">
                    <FileSpreadsheetIcon className="h-4 w-4 text-teal-600" />
                    Export to Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportPDF} className="cursor-pointer gap-2">
                    <FileTextIcon className="h-4 w-4 text-red-600" />
                    Export to PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent className="max-h-[80vh] overflow-x-auto overflow-y-auto p-0">
          <Table className="data-table min-w-250" wrapperClassName="">
            <TableHeader className="bg-accent sticky top-0 z-20">
              <TableRow className="border-muted border bg-slate-100 dark:bg-slate-800">
                {/* AppName, Platform, Channel */}
                <TableHead rowSpan={2} className="border-muted w-1/25 border-r align-bottom font-bold text-slate-700 dark:text-slate-300">
                  AppName
                </TableHead>
                <TableHead rowSpan={2} className="border-muted w-1/25 border-r align-bottom font-bold text-slate-700 dark:text-slate-300">
                  Platform
                </TableHead>
                <TableHead rowSpan={2} className="border-muted w-1/25 border-r align-bottom font-bold text-slate-700 dark:text-slate-300">
                  Channel
                </TableHead>
                {/* Init Plan, Adjustment (collapsible), Final Plan */}
                {showInitialColumns && (
                  <TableHead
                    colSpan={3}
                    onClick={() => setShowInitialColumns(false)}
                    className="border-muted w-3/48 cursor-pointer border-r bg-blue-50 text-center font-bold text-blue-800 select-none hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50"
                    title="Click to collapse"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-blue-500">−</span>
                      Initial Plan
                      <span />
                    </div>
                  </TableHead>
                )}
                {showInitialColumns && (
                  <TableHead
                    colSpan={3}
                    onClick={() => setShowInitialColumns(false)}
                    className="border-muted w-3/48 cursor-pointer border-r bg-blue-50 text-center font-bold text-blue-800 select-none hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50"
                    title="Click to collapse"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-blue-500">−</span>
                      Adjustment
                      <span />
                    </div>
                  </TableHead>
                )}
                <TableHead
                  colSpan={3}
                  onClick={() => setShowInitialColumns((p) => !p)}
                  className="border-muted w-3/48 cursor-pointer border-r bg-blue-50 text-center font-bold text-blue-800 select-none hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  title={showInitialColumns ? "Click to collapse" : "Click to expand Initial & Adjustment"}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-blue-500">{showInitialColumns ? "−" : "+"}</span>
                    Final Plan
                    <span />
                  </div>
                </TableHead>
                <TableHead
                  colSpan={4}
                  className="border-muted w-4/48 border-r bg-teal-50 text-center font-bold text-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                >
                  Actual Performance
                </TableHead>
                <TableHead
                  colSpan={3}
                  className="border-muted w-3/48 border-r bg-amber-50 text-center font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  Run Rate % (Actual vs Final)
                </TableHead>
                <TableHead
                  rowSpan={2}
                  hidden
                  className="border-muted w-1/4 border-r align-bottom font-bold text-slate-700 dark:text-slate-300"
                >
                  Rationale
                </TableHead>
                <TableHead
                  rowSpan={2}
                  className="border-muted w-1/25 border-r text-center align-bottom font-bold text-slate-700 dark:text-slate-300"
                >
                  Status
                </TableHead>
                <TableHead
                  rowSpan={2}
                  className="border-muted w-1/25 border-r text-center align-bottom font-bold text-slate-700 dark:text-slate-300"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Alert</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button className="relative focus:outline-none">
                          <FilterIcon
                            className={cn("h-3.5 w-3.5", alertFilter.length > 0 ? "text-primary" : "text-slate-400")}
                          />
                          {alertFilter.length > 0 && (
                            <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold">
                              {alertFilter.length}
                            </span>
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-36 p-2" align="center">
                        <div className="space-y-1.5">
                          {ALERT_OPTIONS.map((opt) => (
                            <label key={opt.value} className="flex cursor-pointer items-center gap-2 py-0.5 text-sm">
                              <Checkbox
                                checked={alertFilter.includes(opt.value)}
                                onCheckedChange={() => toggleAlertFilter(opt.value)}
                              />
                              {opt.label}
                            </label>
                          ))}
                          {alertFilter.length > 0 && (
                            <button
                              onClick={() => setAlertFilter([])}
                              className="text-muted-foreground hover:text-foreground mt-1 w-full border-t pt-1 text-xs"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </TableHead>
              </TableRow>
              <TableRow className="border-muted border bg-slate-100 dark:bg-slate-800">
                {showInitialColumns && (
                  <>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">MKT Cost</TableHead>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">
                      Paid Installs
                    </TableHead>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">CPI</TableHead>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">MKT Cost</TableHead>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">
                      Paid Installs
                    </TableHead>
                    <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">CPI</TableHead>
                  </>
                )}
                <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">MKT Cost</TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">
                  Paid Installs
                </TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-blue-700 dark:text-blue-400">CPI</TableHead>
                <TableHead
                  className="border-muted cursor-pointer border-r text-right font-bold text-teal-700 select-none hover:bg-teal-100 dark:text-teal-400 dark:hover:bg-teal-900/50"
                  onClick={toggleActualCostSort}
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>MKT Cost</span>
                    {actualCostSort === "asc" ? (
                      <ArrowUpIcon className="h-3 w-3" />
                    ) : actualCostSort === "desc" ? (
                      <ArrowDownIcon className="h-3 w-3" />
                    ) : (
                      <ArrowUpDownIcon className="h-3 w-3 opacity-40" />
                    )}
                  </div>
                </TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-teal-700 dark:text-teal-400">Daily Cost</TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-teal-700 dark:text-teal-400">
                  Paid Installs
                </TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-teal-700 dark:text-teal-400">CPI</TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-amber-700 dark:text-amber-400">
                  <div className="flex items-center justify-end gap-2">
                    <span>Rev</span>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <InfoIcon className="h-4 w-4 cursor-help text-amber-700 dark:text-amber-400" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-50 text-center">
                          Rev run rate is updated daily with a 24-hour delay
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-amber-700 dark:text-amber-400">MKT Cost</TableHead>
                <TableHead className="border-muted border-r text-right font-bold text-amber-700 dark:text-amber-400">
                  Paid Installs
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
              {[...filteredTrackingData]
                .sort((a, b) => {
                  if (actualCostSort === "asc") return a.app_total.actual_cost - b.app_total.actual_cost;
                  if (actualCostSort === "desc") return b.app_total.actual_cost - a.app_total.actual_cost;
                  return b.app_total.official_cost - a.app_total.official_cost;
                })
                .map((appGroup, appGroupIndex) => {
                  const appItems = appGroup.app_items;

                  const getVisibleChannels = (channels: (typeof appItems)[0]["channels"]) => {
                    const visible = channels.filter((ch) => !(ch.official_cost === 0 && ch.actual_cost === 0));
                    if (actualCostSort === "asc") return [...visible].sort((a, b) => a.actual_cost - b.actual_cost);
                    if (actualCostSort === "desc") return [...visible].sort((a, b) => b.actual_cost - a.actual_cost);
                    return sortChannels(visible);
                  };

                  const appRowCount =
                    appItems.reduce((acc, item) => acc + getVisibleChannels(item.channels).length, 0) +
                    (viewMode === "overall" ? 1 : 0);

                  const overrallAlert = transformCostToAlertType(
                    appGroup.app_total.official_cost,
                    appGroup.app_total.actual_cost,
                  );

                  return (
                    <Fragment key={`${appGroup.app_name}-${appGroupIndex}`}>
                      {viewMode === "detail" &&
                        appItems.map((item, appIndex) => {
                          const visibleChannels = getVisibleChannels(item.channels);
                          const channelCount = visibleChannels.length;

                          return visibleChannels.map((channel, channelIndex) => (
                            <TableRow key={`${appGroup.app_name}-${item.platform}-${channel.channel}-${channelIndex}`}>
                              {appIndex === 0 && channelIndex === 0 && (
                                <>
                                  <TableCell rowSpan={appRowCount} className="border-r">
                                    {appGroup.app_name}
                                  </TableCell>
                                </>
                              )}
                              {channelIndex === 0 && (
                                <TableCell rowSpan={channelCount} className="border-r">
                                  {item.platform}
                                </TableCell>
                              )}

                              {/* Every row: render channel data */}
                              <TableCell className="border-r border-slate-200 dark:border-slate-700"> {channel.channel}</TableCell>
                              {showInitialColumns && (
                                <>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageCurrencyCost(channel.init_cost)}
                                  </TableCell>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageNumber(channel.init_install)}
                                  </TableCell>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageCurrency(channel.init_cpi)}
                                  </TableCell>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageCurrencyCost(channel.adjust_cost)}
                                  </TableCell>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageNumber(channel.adjust_install)}
                                  </TableCell>
                                  <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                    {formatPageCurrency(channel.adjust_cpi)}
                                  </TableCell>
                                </>
                              )}

                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrencyCost(channel.official_cost)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageNumber(channel.official_install)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrency(channel.official_cpi)}
                              </TableCell>

                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrencyCost(channel.actual_cost)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrencyCost(channel.actual_cost / daysInMonth)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageNumber(channel.actual_install)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrency(channel.actual_cpi)}
                              </TableCell>

                              {/* Run rate % */}
                              {channelIndex === 0 && (
                                <TableCell
                                  rowSpan={channelCount}
                                  className={cn(
                                    "border-r border-slate-200 dark:border-slate-700 text-right",
                                    getRunRateBackgroundClass(item.rev_plan_run_rate, "rev", true),
                                  )}
                                >
                                  {formatPagePercentage(item.rev_plan_run_rate)}
                                </TableCell>
                              )}
                              <TableCell
                                className={cn(
                                  "border-r border-slate-200 dark:border-slate-700 text-right",
                                  getRunRateBackgroundClass(channel.run_rate_cost, "cost", true),
                                )}
                              >
                                {formatPagePercentage(channel.run_rate_cost)}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  "border-r border-slate-200 dark:border-slate-700 text-right",
                                  getRunRateBackgroundClass(channel.run_rate_install, "install", true),
                                )}
                              >
                                {formatPagePercentage(channel.run_rate_install)}
                              </TableCell>
                              <TableCell hidden className="border-r border-slate-200 dark:border-slate-700 align-top">
                                {channel.rationales}
                              </TableCell>
                              {channelIndex === 0 && (
                                <>
                                  <TableCell rowSpan={channelCount} className="border-r border-slate-200 dark:border-slate-700 text-center">
                                    {StatusBadge({ status: item.status })}
                                  </TableCell>
                                </>
                              )}
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-center align-top">
                                {AlertStatusBadge({ status: channel.alert })}
                              </TableCell>
                            </TableRow>
                          ));
                        })}

                      {viewMode === "overall" && (
                        <TableRow className="bg-accent! font-bold!" key={`${appGroup.app_name}-total`}>
                          {viewMode === "overall" ? (
                            <>
                              <TableCell className="border-r">{appGroup.app_name}</TableCell>
                              <TableCell colSpan={2} className="border-r text-center">
                                Total
                              </TableCell>
                            </>
                          ) : (
                            <TableCell colSpan={2} className="border-r text-center">
                              Total
                            </TableCell>
                          )}

                          {showInitialColumns && (
                            <>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrencyCost(appGroup.app_total.init_cost)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageNumber(appGroup.app_total.init_install)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrency(appGroup.app_total.init_cpi)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrencyCost(appGroup.app_total.adjust_cost)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageNumber(appGroup.app_total.adjust_install)}
                              </TableCell>
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                                {formatPageCurrency(appGroup.app_total.adjust_cpi)}
                              </TableCell>
                            </>
                          )}

                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageCurrencyCost(appGroup.app_total.official_cost)}
                          </TableCell>
                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageNumber(appGroup.app_total.official_install)}
                          </TableCell>
                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageCurrency(appGroup.app_total.official_cpi)}
                          </TableCell>

                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageCurrencyCost(appGroup.app_total.actual_cost)}
                          </TableCell>
                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageCurrencyCost(appGroup.app_total.actual_cost / daysInMonth)}
                          </TableCell>
                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageNumber(appGroup.app_total.actual_install)}
                          </TableCell>
                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">
                            {formatPageCurrency(appGroup.app_total.actual_cpi)}
                          </TableCell>

                          <TableCell className="border-r border-slate-200 dark:border-slate-700 text-right">-</TableCell>
                          <TableCell
                            className={cn(
                              "border-r border-slate-200 dark:border-slate-700 text-right",
                              getRunRateBackgroundClass(appGroup.app_total.run_rate_cost, "cost", true),
                            )}
                          >
                            {formatPagePercentage(appGroup.app_total.run_rate_cost)}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "border-r border-slate-200 dark:border-slate-700 text-right",
                              getRunRateBackgroundClass(appGroup.app_total.run_rate_install, "install", true),
                            )}
                          >
                            {formatPagePercentage(appGroup.app_total.run_rate_install)}
                          </TableCell>

                          {viewMode === "overall" ? (
                            <>
                              <TableCell hidden />
                              <TableCell className="border-r border-slate-200 dark:border-slate-700" />
                              <TableCell className="border-r border-slate-200 dark:border-slate-700 text-center">
                                {AlertStatusBadge({ status: overrallAlert })}
                              </TableCell>
                            </>
                          ) : (
                            <TableCell colSpan={3} className="" />
                          )}
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
            </TableBody>
            {/* Totals Row */}
            <TableFooter className="bg-accent sticky bottom-0 z-20">
              <TableRow>
                <TableCell className="text-accent-foreground font-bold" colSpan={3}>
                  Total
                </TableCell>
                {showInitialColumns && (
                  <>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageCurrencyCost(totals.init_cost)}
                    </TableCell>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageNumber(totals.init_install)}
                    </TableCell>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageCurrency(totals.init_cpi)}
                    </TableCell>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageCurrencyCost(totals.adjust_cost)}
                    </TableCell>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageNumber(totals.adjust_install)}
                    </TableCell>
                    <TableCell className="text-accent-foreground text-right font-bold">
                      {formatPageCurrency(totals.adjust_cpi)}
                    </TableCell>
                  </>
                )}
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageCurrencyCost(totals.official_cost)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageNumber(totals.official_install)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageCurrency(totals.official_cpi)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageCurrencyCost(totals.actual_cost)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageCurrencyCost(totals.actual_cost / daysInMonth)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageNumber(totals.actual_install)}
                </TableCell>
                <TableCell className="text-accent-foreground text-right font-bold">
                  {formatPageCurrency(totals.actual_cpi)}
                </TableCell>
                <TableCell colSpan={5} />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Phase3Tracking;
