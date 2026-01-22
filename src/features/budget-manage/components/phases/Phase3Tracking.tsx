import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AlertCircleIcon, AlertTriangleIcon, CheckCircle2Icon, ClockIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, InfoIcon, LayersIcon, Loader2Icon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  APPROVAL_VERSIONS,
} from "../../budget-manage-constants";
import type { TrackingData } from "../../budget-manage-types";
import {
  calculateTrackingTotalCalc,
  calculateTrackingTotals,
  getDaysInMonth,
  getRunRate,
} from "../../budget-manage-utils";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { exportToExcel } from "../../utils/exportUtils";
import { FilterBar } from "../filters/FilterBar";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";

export const Phase3Tracking = () => {
  const { filters } = useBudgetManage();
  const { getTrackingData, isLoading, isError } = useApiBudgetManage();

  const [selectedVersion, setSelectedVersion] = useState("v1");
  const [trackingData, setTrackingData] = useState<TrackingData[]>([]);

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
  const daysInMonth = useMemo(() => getDaysInMonth(), []);

  const totals = useMemo(() => calculateTrackingTotals(trackingData), []);

  const totalCalc = useMemo(() => calculateTrackingTotalCalc(totals), [totals]);

  const totalActualMarketing = totals.actualMarketingCost;
  const totalOfficialMarketing = totals.officialMarketingCost;

  const gamesOverBudget = useMemo(
    () => trackingData.filter((d) => d.alert === "over").length,
    []
  );

  // Memoized export handlers (useCallback for performance)
  const handleExportExcel = useCallback(() => {
    const exportData = trackingData.map(item => {
      const runRateGrossRevenue = getRunRate(item.actualGrossRevenue, item.officialGrossRevenue);
      const runRateMarketingCost = getRunRate(item.actualMarketingCost, item.officialMarketingCost);
      const runRateInstalls = getRunRate(item.actualInstalls, item.officialInstalls);

      return {
        'AppName': item.appName,
        'Channel': item.channel,
        'Platform': item.platform,
        'Initial Marketing Cost': item.initialMarketingCost,
        'Initial Installs': item.initialInstalls,
        'Initial CPI': item.initialCPI.toFixed(2),
        'Official Marketing Cost': item.officialMarketingCost,
        'Official Installs': item.officialInstalls,
        'Official CPI': item.officialCPI.toFixed(2),
        'Actual Marketing Cost': item.actualMarketingCost,
        'Actual Installs': item.actualInstalls,
        'Actual CPI': item.actualCPI.toFixed(2),
        'Run Rate Gross Revenue': `${runRateGrossRevenue.toFixed(1)}%`,
        'Run Rate Marketing Cost': `${runRateMarketingCost.toFixed(1)}%`,
        'Run Rate Installs': `${runRateInstalls.toFixed(1)}%`,
        'Rationale': item.rationaleForAdjustment,
        'Revise Status': item.reviseStatus,
        'Alert': item.alert || '-',
      };
    });
    exportToExcel(exportData, 'Phase3_Budget_Tracking', 'Tracking');
  }, []);

  const handleExportPDF = useCallback(() => {
    const columns = [
      'AppName', 'Channel', 'Platform',
      'Official MKT', 'Actual MKT', 'Run Rate MKT',
      'Actual CPI', 'Run Rate Installs',
      'Revise Status', 'Alert'
    ];
    const rows = trackingData.map(item => {
      const runRateMarketingCost = getRunRate(item.actualMarketingCost, item.officialMarketingCost);
      const runRateInstalls = getRunRate(item.actualInstalls, item.officialInstalls);

      return [
        item.appName,
        item.channel,
        item.platform,
        `$${(item.officialMarketingCost / 1000).toFixed(0)}K`,
        `$${(item.actualMarketingCost / 1000).toFixed(0)}K`,
        `${runRateMarketingCost.toFixed(1)}%`,
        `$${item.actualCPI.toFixed(2)}`,
        `${runRateInstalls.toFixed(1)}%`,
        item.reviseStatus === 'approved' ? 'Approved' : 'Pending',
        item.alert || '-',
      ];
    });
    //exportToPDF(columns, rows, 'Phase3_Budget_Tracking', 'Budget & Performance Tracking Report');
  }, []);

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
            <SelectTrigger className="w-[280px] bg-background">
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
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[2600px]">
            <TableHeader>
              <TableRow className="bg-slate-100 border-b border-slate-200">
                <TableHead rowSpan={2} className="align-bottom border-r border-slate-200 font-bold text-slate-700">AppName</TableHead>
                <TableHead rowSpan={2} className="align-bottom font-bold text-slate-700">Channel</TableHead>
                <TableHead rowSpan={2} className="align-bottom border-r border-slate-200 font-bold text-slate-700">Platform</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-slate-200/50 font-bold text-slate-700">
                  {selectedVersion === "v1" ? "Initial Approval" : "Official Approval"}
                </TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-blue-50 font-bold text-blue-800">
                  {selectedVersion === "v1" ? "Official Approval" : "Official Approval 2"}
                </TableHead>
                <TableHead colSpan={4} className="text-center border-r border-slate-200 bg-teal-50 font-bold text-teal-800">Actual Performance</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-amber-50 font-bold text-amber-800">
                  Run Rate % (Actual vs {selectedVersion === "v1" ? "Official" : "Official 2"})
                </TableHead>
                <TableHead rowSpan={2} className="align-bottom font-bold text-slate-700 max-w-[150px]">Rationale</TableHead>
                <TableHead rowSpan={2} className="align-bottom font-bold text-slate-700">Status</TableHead>
                <TableHead rowSpan={2} className="align-bottom font-bold text-slate-700">Alert</TableHead>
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
                <TableHead className="text-right text-xs font-semibold text-amber-700">Gross Rev</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700 border-r border-slate-200">Installs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trackingData.map((item, index) => {
                // Get comparison values based on version
                const comparisonGrossRevenue = selectedVersion === "v1" ? item.officialGrossRevenue : item.official2GrossRevenue;
                const comparisonMarketingCost = selectedVersion === "v1" ? item.officialMarketingCost : item.official2MarketingCost;
                const comparisonInstalls = selectedVersion === "v1" ? item.officialInstalls : item.official2Installs;
                const comparisonCPI = selectedVersion === "v1" ? item.officialCPI : item.official2CPI;

                // First column data (Initial for v1, Official for v2)
                const firstColMarketingCost = selectedVersion === "v1" ? item.initialMarketingCost : item.officialMarketingCost;
                const firstColInstalls = selectedVersion === "v1" ? item.initialInstalls : item.officialInstalls;
                const firstColCPI = selectedVersion === "v1" ? item.initialCPI : item.officialCPI;

                // Second column data (Official for v1, Official2 for v2)
                const secondColMarketingCost = selectedVersion === "v1" ? item.officialMarketingCost : item.official2MarketingCost;
                const secondColInstalls = selectedVersion === "v1" ? item.officialInstalls : item.official2Installs;
                const secondColCPI = selectedVersion === "v1" ? item.officialCPI : item.official2CPI;

                const runRateGrossRevenue = getRunRate(item.actualGrossRevenue, comparisonGrossRevenue);
                const runRateMarketingCost = getRunRate(item.actualMarketingCost, comparisonMarketingCost);
                const runRateInstalls = getRunRate(item.actualInstalls, comparisonInstalls);

                return (
                  <TableRow
                    key={index}
                    className={cn(
                      "border-b border-slate-100 hover:bg-slate-50/50",
                      item.alert === "over" && "bg-red-50/40",
                      item.alert === "under" && "bg-teal-50/30"
                    )}
                  >
                    <TableCell className="font-medium border-r border-slate-100 text-slate-800">{item.appName}</TableCell>
                    <TableCell className="text-slate-600">{item.channel}</TableCell>
                    <TableCell className="border-r border-slate-100 text-slate-600">{item.platform}</TableCell>
                    {/* First Approval Column (Initial for v1, Official for v2) */}
                    <TableCell className="text-right font-mono text-xs text-slate-400">${(firstColMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-400">{(firstColInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-400 border-r border-slate-100">${firstColCPI.toFixed(2)}</TableCell>
                    {/* Second Approval Column (Official for v1, Official2 for v2) */}
                    <TableCell className="text-right font-mono text-xs text-slate-600">${(secondColMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">{(secondColInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600 border-r border-slate-100">${secondColCPI.toFixed(2)}</TableCell>
                    {/* Actual Performance */}
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-800">${(item.actualMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-600">${(item.actualMarketingCost / daysInMonth / 1000).toFixed(2)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-800">{(item.actualInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right border-r border-slate-100">
                      <span className={cn(
                        "font-semibold text-xs font-mono",
                        item.actualCPI <= 1.2 && "text-teal-700",
                        item.actualCPI > 1.5 && "text-red-600"
                      )}>
                        ${item.actualCPI.toFixed(2)}
                      </span>
                    </TableCell>
                    {/* Run Rate */}
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        runRateGrossRevenue >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {runRateGrossRevenue.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        runRateMarketingCost <= 100 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {runRateMarketingCost.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right border-r border-slate-100">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        runRateInstalls >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {runRateInstalls.toFixed(1)}%
                      </span>
                    </TableCell>
                    {/* Rationale */}
                    <TableCell className="text-xs max-w-[150px] truncate text-slate-600" title={item.rationaleForAdjustment}>
                      {item.rationaleForAdjustment}
                    </TableCell>
                    {/* Status - Shows whether budget revision is approved or pending */}
                    <TableCell>
                      <span className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full",
                        item.reviseStatus === "approved" && "bg-teal-100 text-teal-700",
                        item.reviseStatus === "pending" && "bg-amber-100 text-amber-700"
                      )}>
                        {item.reviseStatus === "approved" ? (
                          <CheckCircle2Icon className="h-3 w-3" />
                        ) : (
                          <ClockIcon className="h-3 w-3" />
                        )}
                        {item.reviseStatus === "approved" ? "Approved" : "Pending"}
                      </span>
                    </TableCell>
                    {/* Alert */}
                    <TableCell>
                      {item.alert && (
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
                          item.alert === "over" && "bg-red-100 text-red-700",
                          item.alert === "under" && "bg-amber-100 text-amber-700"
                        )}>
                          <AlertTriangleIcon className="h-3 w-3" />
                          {item.alert === "over" ? "Over" : "Under"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {/* Totals Row */}
              {(() => {
                // Get totals comparison values based on version
                const totalCompGross = selectedVersion === "v1" ? totals.officialGrossRevenue : totals.official2GrossRevenue;
                const totalCompMkt = selectedVersion === "v1" ? totals.officialMarketingCost : totals.official2MarketingCost;
                const totalCompInstalls = selectedVersion === "v1" ? totals.officialInstalls : totals.official2Installs;
                const totalCompCPI = selectedVersion === "v1" ? totalCalc.officialCPI : totalCalc.official2CPI;

                // First column totals
                const firstColTotalMkt = selectedVersion === "v1" ? totals.initialMarketingCost : totals.officialMarketingCost;
                const firstColTotalInstalls = selectedVersion === "v1" ? totals.initialInstalls : totals.officialInstalls;
                const firstColTotalCPI = selectedVersion === "v1" ? totalCalc.initialCPI : totalCalc.officialCPI;

                // Second column totals
                const secondColTotalMkt = selectedVersion === "v1" ? totals.officialMarketingCost : totals.official2MarketingCost;
                const secondColTotalInstalls = selectedVersion === "v1" ? totals.officialInstalls : totals.official2Installs;
                const secondColTotalCPI = selectedVersion === "v1" ? totalCalc.officialCPI : totalCalc.official2CPI;

                return (
                  <TableRow className="bg-slate-100 font-bold border-t-2 border-slate-300">
                    <TableCell className="border-r border-slate-200 text-slate-800" colSpan={3}>Total</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">${(firstColTotalMkt / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">{(firstColTotalInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-600">${firstColTotalCPI.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-700">${(secondColTotalMkt / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-700">{(secondColTotalInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-700">${secondColTotalCPI.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-800">${(totals.actualMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">${(totals.actualMarketingCost / daysInMonth / 1000).toFixed(2)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-800">{(totals.actualInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-xs border-r border-slate-200 text-slate-800">${totalCalc.actualCPI.toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        getRunRate(totals.actualGrossRevenue, totalCompGross) >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {getRunRate(totals.actualGrossRevenue, totalCompGross).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        getRunRate(totals.actualMarketingCost, totalCompMkt) <= 100 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {getRunRate(totals.actualMarketingCost, totalCompMkt).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right border-r border-slate-200">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        getRunRate(totals.actualInstalls, totalCompInstalls) >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {getRunRate(totals.actualInstalls, totalCompInstalls).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell colSpan={3}></TableCell>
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

