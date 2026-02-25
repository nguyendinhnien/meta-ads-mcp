import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AlertCircleIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, FilterIcon, InfoIcon, Loader2Icon } from "lucide-react";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import type { AlertType, TrackingItemExtended } from "../../budget-manage-types";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import {
  calculateTrackingTotals,
  getDaysPassedInMonth,
  transformTrackingItemsDataByApp,
} from "../../utils/common-utils";
import { getRoleDescription } from "../../utils/description-helper";
import { exportToExcel, exportToPDF } from "../../utils/export-utils";
import { formatPageCurrency, formatPageCurrencyCost, formatPageNumber, formatPagePercentage, formatPDFNumber, getRunRateBackgroundClass } from "../../utils/format-utils";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { RoleBasedAlert } from "../shared/RoleBasedAlert";
import { AlertStatusBadge, StatusBadge } from "../shared/StatusBadge";

export const Phase3Tracking = () => {
  const { role, filters } = useBudgetManage();
  const { getTrackingData, isLoading, isError } = useApiBudgetManage();

  const [trackingData, setTrackingData] = useState<TrackingItemExtended[]>([]);
  const [viewMode, setViewMode] = useState<'overall' | 'detail'>('detail');
  const [alertFilter, setAlertFilter] = useState<AlertType[]>([]);

  const ALERT_OPTIONS: { value: AlertType; label: string }[] = [
    { value: "over", label: "Over" },
    { value: "high", label: "High" },
    { value: "under", label: "Under" },
    { value: "normal", label: "Normal" },
  ];

  const toggleAlertFilter = (value: AlertType) => {
    setAlertFilter(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  };

  const trackingDataAppGrouped = useMemo(() => transformTrackingItemsDataByApp(trackingData), [trackingData]);

  const filteredTrackingData = useMemo(() => {
    if (alertFilter.length === 0) return trackingDataAppGrouped;
    return trackingDataAppGrouped
      .map(appGroup => ({
        ...appGroup,
        app_items: appGroup.app_items
          .map(item => ({
            ...item,
            channels: item.channels.filter(ch => alertFilter.includes(ch.alert)),
          }))
          .filter(item => item.channels.length > 0),
      }))
      .filter(appGroup => appGroup.app_items.length > 0);
  }, [trackingDataAppGrouped, alertFilter]);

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

  const gamesOverBudget = useMemo(
    () => trackingData.filter((d) => d.channels.some((c) => c.alert === "over")).length,
    [trackingData]
  );

  // Memoized export handlers (useCallback for performance)
  const handleExportExcel = useCallback(() => {
    const exportData = trackingData.flatMap(item =>
      item.channels.map(channel => ({
        'AppName': item.app_name,
        'Platform': item.platform,
        'Channel': channel.channel,
        'Initial Marketing Cost': channel.init_cost,
        'Initial Installs': channel.init_install,
        'Initial CPI': channel.init_cpi.toFixed(2),
        'Adjust Marketing Cost': channel.adjust_cost,
        'Adjust Installs': channel.adjust_install,
        'Adjust CPI': channel.adjust_cpi.toFixed(2),
        'Official Marketing Cost': channel.official_cost,
        'Official Installs': channel.official_install,
        'Official CPI': channel.official_cpi.toFixed(2),
        'Actual Marketing Cost': channel.actual_cost,
        'Actual Installs': channel.actual_install,
        'Actual CPI': channel.actual_cpi.toFixed(2),
        'Run Rate Rev': `${item.rev_plan_run_rate.toFixed(2)}%`,
        'Run Rate Marketing Cost': `${channel.run_rate_cost.toFixed(1)}%`,
        'Run Rate Installs': `${channel.run_rate_install.toFixed(1)}%`,
        'Rationale': channel.rationales || '-',
      }))
    );
    exportToExcel(exportData, 'Phase3_Budget_Tracking', 'Tracking');
  }, [trackingData]);

  const handleExportPDF = useCallback(() => {
    const columns = [
      'AppName', 'Platform', 'Channel',
      'Adjust Cost', 'Adjust Installs', 'Adjust CPI',
      'Official Cost', 'Official Installs', 'Official CPI',
      'Actual Cost', 'Daily MKT', 'Actual Installs', 'Actual CPI',
      'Run Rate Rev', 'Run Rate Cost', 'Run Rate Installs', 'Rationale'

    ];

    const rows = trackingData.flatMap(item =>
      item.channels.map(channel => [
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
      ])
    );

    exportToPDF(columns, rows, 'Phase3_Budget_Tracking', 'Budget & Performance Tracking Report');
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
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="h-3 w-3 animate-spin" />
          <span>Refreshing data...</span>
        </div>
      )}

      {/* Run-rate explanation */}
      <RoleBasedAlert
        staticContent={
          <>
            <strong>Final Plan Calculation:</strong>  {getRoleDescription(role, 3, "role")}.
          </>
        }
        icon={InfoIcon}
        className="bg-cyan-50 border-cyan-200 text-cyan-800"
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Official Approved MKT</p>
          <p className="text-2xl font-bold text-slate-800">{formatPageCurrency(totalOfficialMarketing)}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Actual Marketing</p>
          <p className="text-2xl font-bold text-slate-800">{formatPageCurrency(totalActualMarketing)}</p>
        </div>
        <div className="bg-white rounded-lg border-l-4 border-l-cyan-500 border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Budget Utilization</p>
          <p className="text-2xl font-bold text-cyan-600">{formatPagePercentage((totalActualMarketing / totalOfficialMarketing) * 100)}</p>
        </div>
        <div className="bg-white rounded-lg border-l-4 border-l-rose-500 border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Appnames Over Budget</p>
          <p className="text-2xl font-bold text-rose-600">{gamesOverBudget}</p>
        </div>
      </div>

      {/* Detailed Tracking Table */}
      <Card className="border overflow-hidden shadow-sm">
        <CardHeader className="border-b bg-accent">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg ">Budget & Performance Tracking</CardTitle>
              <CardDescription>Run Rate % (Actual vs Final Plan)</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={viewMode}
                onValueChange={(value) => value && setViewMode(value as 'overall' | 'detail')}
                className="bg-muted rounded-full"
              >
                {(['overall', 'detail'] as const).map((mode) => (
                  <ToggleGroupItem
                    key={mode}
                    value={mode}
                    className="font-bold capitalize data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=off]:text-muted-foreground"

                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 border-slate-300">
                    <DownloadIcon className="h-4 w-4" />
                    Export
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleExportExcel} className="gap-2 cursor-pointer">
                    <FileSpreadsheetIcon className="h-4 w-4 text-teal-600" />
                    Export to Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportPDF} className="gap-2 cursor-pointer">
                    <FileTextIcon className="h-4 w-4 text-red-600" />
                    Export to PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu></div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto max-h-[80vh] overflow-y-auto">
          <Table className="data-table min-w-250" wrapperClassName="">
            <TableHeader className="bg-accent sticky top-0 z-20">
              <TableRow className="border border-muted bg-slate-100">
                {/* AppName, Platform, Channel */}
                <TableHead rowSpan={2} className="w-1/25 align-bottom font-bold text-slate-700 border-r border-muted">AppName</TableHead>
                <TableHead rowSpan={2} className="w-1/25 align-bottom font-bold text-slate-700 border-r border-muted">Platform</TableHead>
                <TableHead rowSpan={2} className="w-1/25 align-bottom font-bold text-slate-700 border-r border-muted">Channel</TableHead>
                {/* Init Plan, Official Plan, Actual by channel */}
                <TableHead colSpan={3} className="w-3/48 text-center border-r border-muted bg-blue-50 font-bold text-blue-800">
                  {"Initial Plan"}
                </TableHead>
                <TableHead colSpan={3} className="w-3/48 text-center border-r border-muted bg-blue-50 font-bold text-blue-800">
                  {"Adjustment"}
                </TableHead>
                <TableHead colSpan={3} className="w-3/48 text-center border-r border-muted bg-blue-50 font-bold text-blue-800">
                  {"Final Plan"}
                </TableHead>
                <TableHead colSpan={4} className="w-4/48 text-center border-r border-muted bg-teal-50 font-bold text-teal-800">
                  Actual Performance
                </TableHead>
                <TableHead colSpan={3} className="w-3/48 text-center border-r border-muted bg-amber-50 font-bold text-amber-800">
                  Run Rate % (Actual vs Final)
                </TableHead>
                <TableHead rowSpan={2} hidden className="w-1/4 align-bottom border-r border-muted font-bold text-slate-700">Rationale</TableHead>
                <TableHead rowSpan={2} className="w-1/25 align-bottom text-center border-r border-muted font-bold text-slate-700">Status</TableHead>
                <TableHead rowSpan={2} className="w-1/25 align-bottom text-center border-r border-muted font-bold text-slate-700">
                  <div className="flex items-center justify-center gap-1">
                    <span>Alert</span>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button className="relative focus:outline-none">
                          <FilterIcon className={cn("w-3.5 h-3.5", alertFilter.length > 0 ? "text-primary" : "text-slate-400")} />
                          {alertFilter.length > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-primary text-primary-foreground text-[9px] font-bold rounded-full w-3.5 h-3.5 flex items-center justify-center">
                              {alertFilter.length}
                            </span>
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-36 p-2" align="center">
                        <div className="space-y-1.5">
                          {ALERT_OPTIONS.map(opt => (
                            <label key={opt.value} className="flex items-center gap-2 cursor-pointer text-sm py-0.5">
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
                              className="w-full text-xs text-muted-foreground hover:text-foreground mt-1 pt-1 border-t"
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
              <TableRow className="border border-muted bg-slate-100">
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Cost</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Installs</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">CPI</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Cost</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Installs</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">CPI</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Cost</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">Installs</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-blue-700">CPI</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-teal-700">Cost</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-teal-700">Daily MKT</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-teal-700">Installs</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-teal-700">CPI</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-amber-700">
                  <div className="flex items-center justify-end gap-2">
                    <span>Rev</span>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <InfoIcon className="w-4 h-4 cursor-help text-amber-700" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-50 text-center">
                          Rev run rate is updated daily with a 24-hour delay
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider></div>
                </TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-amber-700">Cost</TableHead>
                <TableHead className="text-right border-r border-muted font-bold text-amber-700">Installs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
              {filteredTrackingData
                .sort((a, b) => b.app_total.official_cost - a.app_total.official_cost)
                .map((appGroup, appGroupIndex) => {
                  const appItems = appGroup.app_items;

                  const appRowCount = appItems.reduce((acc, item) => acc + item.channels.length, 0) + 1;

                  const alertPriority: Record<string, number> = { normal: 0, high: 1, over: 2 };
                  const highestAlert = appItems
                    .flatMap((item) => item.channels)
                    .reduce<AlertType>((highest, ch) => {
                      const cp = alertPriority[ch.alert ?? "normal"] ?? 0;
                      const hp = alertPriority[highest ?? "normal"] ?? 0;
                      return cp > hp ? ch.alert : highest;
                    }, "normal");

                  return (
                    <Fragment key={`${appGroup.app_name}-${appGroupIndex}`}>
                      {viewMode === 'detail' && appItems.map((item, appIndex) => {
                        const channelCount = item.channels.length;

                        return item.channels.map((channel, channelIndex) => (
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
                            <TableCell className="border-r border-slate-200"> {channel.channel}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(channel.init_cost)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(channel.init_install)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(channel.init_cpi)}</TableCell>

                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(channel.adjust_cost)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(channel.adjust_install)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(channel.adjust_cpi)}</TableCell>

                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(channel.official_cost)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(channel.official_install)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(channel.official_cpi)}</TableCell>

                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(channel.actual_cost)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(channel.actual_cost / daysInMonth)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(channel.actual_install)}</TableCell>
                            <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(channel.actual_cpi)}</TableCell>

                            {/* Run rate % */}
                            {channelIndex === 0 && (
                              <TableCell rowSpan={channelCount} className={cn("border-r border-slate-200 text-right", getRunRateBackgroundClass(item.rev_plan_run_rate))}>
                                {formatPagePercentage(item.rev_plan_run_rate)}
                              </TableCell>
                            )}
                            <TableCell className={cn("border-r border-slate-200 text-right", getRunRateBackgroundClass(channel.run_rate_cost, true, true))}>
                              {formatPagePercentage(channel.run_rate_cost)}
                            </TableCell>
                            <TableCell className={cn("border-r border-slate-200 text-right", getRunRateBackgroundClass(channel.run_rate_install))}>
                              {formatPagePercentage(channel.run_rate_install)}
                            </TableCell>
                            <TableCell hidden className="border-r border-slate-200 align-top">
                              {channel.rationales}
                            </TableCell>
                            {channelIndex === 0 && (
                              <>
                                <TableCell rowSpan={channelCount} className="border-r border-slate-200 text-center">
                                  {StatusBadge({ status: item.status })}
                                </TableCell>
                              </>
                            )}
                            <TableCell className="border-r border-slate-200 align-top text-center">
                              {AlertStatusBadge({ status: channel.alert })}
                            </TableCell>
                          </TableRow>
                        ));
                      })}

                      <TableRow className="bg-accent! font-bold!" key={`${appGroup.app_name}-total`}>
                        {viewMode === 'overall' ? (
                          <>
                            <TableCell className="border-r">{appGroup.app_name}</TableCell>
                            <TableCell colSpan={2} className="border-r text-center">Total</TableCell>
                          </>
                        ) : (
                          <TableCell colSpan={2} className="border-r text-center">
                            Total
                          </TableCell>
                        )}

                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(appGroup.app_total.init_cost)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(appGroup.app_total.init_install)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(appGroup.app_total.init_cpi)}</TableCell>

                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(appGroup.app_total.adjust_cost)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(appGroup.app_total.adjust_install)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(appGroup.app_total.adjust_cpi)}</TableCell>

                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(appGroup.app_total.official_cost)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(appGroup.app_total.official_install)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(appGroup.app_total.official_cpi)}</TableCell>

                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(appGroup.app_total.actual_cost)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrencyCost(appGroup.app_total.actual_cost / daysInMonth)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageNumber(appGroup.app_total.actual_install)}</TableCell>
                        <TableCell className="border-r border-slate-200 text-right">{formatPageCurrency(appGroup.app_total.actual_cpi)}</TableCell>

                        <TableCell className="border-r border-slate-200 text-right">
                          -
                        </TableCell>
                        <TableCell className={cn("border-r border-slate-200 text-right", getRunRateBackgroundClass(appGroup.app_total.run_rate_cost, true, true))}>
                          {formatPagePercentage(appGroup.app_total.run_rate_cost)}
                        </TableCell>
                        <TableCell className={cn("border-r border-slate-200 text-right", getRunRateBackgroundClass(appGroup.app_total.run_rate_install))}>
                          {formatPagePercentage(appGroup.app_total.run_rate_install)}
                        </TableCell>

                        {viewMode === 'overall' ? (
                          <>
                            <TableCell hidden />
                            <TableCell className="border-r border-slate-200" />
                            <TableCell className="border-r border-slate-200 text-center">
                              {AlertStatusBadge({ status: highestAlert })}
                            </TableCell>
                          </>
                        ) : (
                          <TableCell colSpan={3} className="" />
                        )}
                      </TableRow>

                    </Fragment>
                  )
                })}

            </TableBody>
            {/* Totals Row */}
            <TableFooter className="bg-accent sticky bottom-0 z-20">
              <TableRow>
                <TableCell className="font-bold text-accent-foreground" colSpan={3}>Total</TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrencyCost(totals.init_cost)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageNumber(totals.init_install)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrency(totals.init_cpi)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrencyCost(totals.adjust_cost)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageNumber(totals.adjust_install)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrency(totals.adjust_cpi)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrencyCost(totals.official_cost)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageNumber(totals.official_install)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrency(totals.official_cpi)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrencyCost(totals.actual_cost)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageCurrencyCost(totals.actual_cost / daysInMonth)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
                  {formatPageNumber(totals.actual_install)}
                </TableCell>
                <TableCell className="font-bold text-accent-foreground text-right">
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

