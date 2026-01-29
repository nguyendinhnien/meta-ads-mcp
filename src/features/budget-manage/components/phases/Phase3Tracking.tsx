import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircleIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, InfoIcon, LayersIcon, Loader2Icon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  APPROVAL_VERSIONS,
} from "../../budget-manage-constants";
import type { TrackingItemExtended } from "../../budget-manage-types";
import {
  calculateTrackingTotals,
  getDaysInMonth,
} from "../../budget-manage-utils";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { exportToExcel, exportToPDF } from "../../utils/exportUtils";
import { FilterBar } from "../filters/FilterBar";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";

export const Phase3Tracking = () => {
  const { filters } = useBudgetManage();
  const { getTrackingData, isLoading, isError } = useApiBudgetManage();

  const [selectedVersion, setSelectedVersion] = useState("1");
  const [trackingData, setTrackingData] = useState<TrackingItemExtended[]>([]);

  // Fetch tracking data when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getTrackingData(filters, selectedVersion);
      if (result.data) {
        setTrackingData(result.data);
      }
    };

    fetchData();
  }, [filters, selectedVersion, getTrackingData]);

  // Memoized calculations (performance optimization)
  const daysInMonth = useMemo(() => getDaysInMonth(), []);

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
        'Official Marketing Cost': channel.official_cost,
        'Official Installs': channel.official_install,
        'Official CPI': channel.official_cpi.toFixed(2),
        'Actual Marketing Cost': channel.actual_cost,
        'Actual Installs': channel.actual_install,
        'Actual CPI': channel.actual_cpi.toFixed(2),
        'Run Rate Marketing Cost': `${channel.run_rate_cost.toFixed(1)}%`,
        'Run Rate Installs': `${channel.run_rate_install.toFixed(1)}%`,
        'Alert': channel.alert || '-',
      }))
    );
    exportToExcel(exportData, 'Phase3_Budget_Tracking', 'Tracking');
  }, [trackingData]);

  const handleExportPDF = useCallback(() => {
    const columns = [
      'AppName', 'Platform', 'Channel',
      'Init Cost', 'Init Installs', 'Init CPI',
      'Official Cost', 'Official Installs', 'Official CPI',
      'Actual Cost', 'Actual Installs', 'Actual CPI',
      'Run Rate Cost', 'Run Rate Installs', 'Alert'
    ];

    const rows = trackingData.flatMap(item =>
      item.channels.map(channel => [
        item.app_name,
        item.platform,
        channel.channel,
        `$${(channel.init_cost / 1000).toFixed(0)}K`,
        (channel.init_install / 1000).toFixed(1) + 'K',
        `$${channel.init_cpi.toFixed(2)}`,
        `$${(channel.official_cost / 1000).toFixed(0)}K`,
        (channel.official_install / 1000).toFixed(1) + 'K',
        `$${channel.official_cpi.toFixed(2)}`,
        `$${(channel.actual_cost / 1000).toFixed(0)}K`,
        (channel.actual_install / 1000).toFixed(1) + 'K',
        `$${channel.actual_cpi.toFixed(2)}`,
        `${channel.run_rate_cost.toFixed(1)}%`,
        `${channel.run_rate_install.toFixed(1)}%`,
        channel.alert || '-',
      ])
    );

    exportToPDF(columns, rows, 'Phase3_Budget_Tracking', 'Budget & Performance Tracking Report');
  }, [trackingData]);

  // Loading state
  if (isLoading && trackingData.length === 0) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          Failed to load tracking data. Please try again later.
        </AlertDescription>
      </Alert>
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

      <FilterBar />

      {/* Version Layer Filter */}
      <div className="bg-card rounded-xl border p-4 shadow-sm">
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
      </div>

      {/* Run-rate explanation */}
      <Alert className="border-slate-300 bg-slate-50">
        <InfoIcon className="h-4 w-4 text-slate-600" />
        <AlertDescription className="text-sm text-slate-700">
          <strong>Run-rate Calculation:</strong> Before CEO approval, run-rate is based on initial BD submission.
          After CEO approval, it automatically switches to the latest revised figures.
        </AlertDescription>
      </Alert>

      {/* Summary Stats - Finance Professional Style */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Official Approved MKT</p>
          <p className="text-2xl font-bold text-slate-800">${(totalOfficialMarketing / 1000).toFixed(0)}K</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Actual Marketing</p>
          <p className="text-2xl font-bold text-slate-800">${(totalActualMarketing / 1000).toFixed(0)}K</p>
        </div>
        <div className="bg-white rounded-lg border-l-4 border-l-teal-600 border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Budget Utilization</p>
          <p className="text-2xl font-bold text-teal-700">{((totalActualMarketing / totalOfficialMarketing) * 100).toFixed(1)}%</p>
        </div>
        <div className="bg-white rounded-lg border-l-4 border-l-amber-500 border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Games Over Budget</p>
          <p className="text-2xl font-bold text-amber-600">{gamesOverBudget}</p>
        </div>
      </div>

      {/* Detailed Tracking Table */}
      <Card className="border border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-semibold text-slate-800">Budget & Performance Tracking</CardTitle>
              <CardDescription className="text-slate-500">
                {selectedVersion === "v1"
                  ? "Comprehensive view of Initial, Official, and Actual performance with variance analysis"
                  : "Comprehensive view of Official, Official 2, and Actual performance with variance analysis"}
              </CardDescription>
            </div>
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
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="w-full p-0 overflow-x-auto">
          <Table className="min-w-200">
            <TableHeader>
              <TableRow className="bg-slate-100 border-b border-slate-200">
                {/* AppName, Platform, Channel */}
                <TableHead rowSpan={2} className="w-1/18 align-bottom border-r border-slate-200 font-bold text-slate-700">AppName</TableHead>
                <TableHead rowSpan={2} className="w-1/18 align-bottom border-r border-slate-200 font-bold text-slate-700">Platform</TableHead>
                <TableHead rowSpan={2} className="w-1/18 align-bottom font-bold text-slate-700">Channel</TableHead>
                {/* Init Plan, Official Plan, Actual by channel */}
                <TableHead colSpan={3} className="w-1/6 text-center border-r border-slate-200 bg-blue-50 font-bold text-blue-800">
                  {"Initial Approval"}
                </TableHead>
                <TableHead colSpan={3} className="w-1/6 text-center border-r border-slate-200 bg-blue-50 font-bold text-blue-800">
                  {"Official Approval"}
                </TableHead>
                <TableHead colSpan={4} className="w-1/6 text-center border-r border-slate-200 bg-teal-50 font-bold text-teal-800">Actual Performance</TableHead>
                <TableHead colSpan={3} className="w-1/6 text-center border-r border-slate-200 bg-amber-50 font-bold text-amber-800">
                  Run Rate % (Actual vs Official)
                </TableHead>
                <TableHead rowSpan={2} className="w-1/18 align-bottom font-bold text-slate-700">Rationale</TableHead>
                <TableHead rowSpan={2} className="w-1/18 align-bottom font-bold text-slate-700">Status</TableHead>
                <TableHead rowSpan={2} className="w-1/18 align-bottom font-bold text-slate-700">Alert</TableHead>
              </TableRow>
              <TableRow className="bg-slate-100 border-b border-slate-200">
                <TableHead className="text-right text-xs font-semibold text-slate-600">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-slate-600">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold text-slate-600 border-r border-slate-200">CPI</TableHead>
                <TableHead className="text-right text-xs font-semibold text-blue-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-blue-700">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold text-blue-700 border-r border-slate-200">CPI</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700">Daily MKT</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700 border-r border-slate-200">CPI</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700">Rev</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700 border-r border-slate-200">Installs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trackingData.map((item) => {
                const channelCount = item.channels.length;

                return item.channels.map((channel, channelIndex) => (
                  <TableRow key={`${item.app_name}-${item.platform}-${channelIndex}`}>
                    {channelIndex === 0 && (
                      <>
                        <TableCell rowSpan={channelCount} className="border-r">
                          {item.app_name}
                        </TableCell>
                        <TableCell rowSpan={channelCount} className="border-r">
                          {item.platform}
                        </TableCell>
                      </>
                    )}

                    {/* Every row: render channel data */}
                    <TableCell className="border border-slate-200"> {channel.channel}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.init_cost}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.init_install}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.init_cpi}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.official_cost}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.official_install}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.official_cpi}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.actual_cost}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.actual_cost}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.actual_install}</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.actual_cpi}</TableCell>

                    {/* Run rate % */}
                    {channelIndex === 0 && (
                      <TableCell rowSpan={channelCount} className="border border-slate-200 text-right">{item.rev_plan_run_rate.toFixed(1)}%</TableCell>
                    )}
                    <TableCell className="border border-slate-200 text-right">{channel.run_rate_cost.toFixed(1)}%</TableCell>
                    <TableCell className="border border-slate-200 text-right">{channel.run_rate_install.toFixed(1)}%</TableCell>

                    <TableCell className="border border-slate-200 align-top">
                      {item.status}
                    </TableCell>
                    {channelIndex === 0 && (
                      <>
                        <TableCell rowSpan={channelCount} className="border border-slate-200">
                          {item.status}
                        </TableCell>
                      </>
                    )}
                    <TableCell className="border border-slate-200 align-top">
                      {channel.alert}
                    </TableCell>
                  </TableRow>
                ));
              })}

              {/* Totals Row */}
              {(() => {

                return (
                  <TableRow className="bg-slate-100 font-bold border-t-2 border-slate-300">
                    <TableCell className="border-r border-slate-200 text-slate-800" colSpan={3}>Total</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">${(totals.init_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">{(totals.init_install / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-600">${totals.init_cpi.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-700">${(totals.official_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-700">{(totals.official_install / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-700">${totals.official_cpi.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-800">${(totals.actual_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-800">${(totals.actual_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">${(totals.actual_cost / daysInMonth / 1000).toFixed(2)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-700">{(totals.actual_cpi / 1000).toFixed(2)}</TableCell>
                  </TableRow>
                );
              })()}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Phase3Tracking;

