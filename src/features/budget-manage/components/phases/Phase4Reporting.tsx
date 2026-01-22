import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AlertCircleIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, Loader2Icon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AppNamesData,
  DashboardKPIs,
  MonthlyTrendData,
  UniversalAppNamesData,
} from "../../budget-manage-types";
import {
  calculateGrossProfit,
  calculatePerformanceTotals,
  getCalculatedPerformanceData,
} from "../../budget-manage-utils";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { exportToExcel } from "../../utils/exportUtils";
import { FilterBar } from "../filters/FilterBar";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const Phase4Reporting = () => {
  const {
    getMonthlyTrendData,
    getDashboardKPIs,
    getUniversalAppNamesData,
    getAppNamesData,
    isLoading,
    isError
  } = useApiBudgetManage();

  const [showByAppNames, setShowByAppNames] = useState(false);
  const [monthlyTrendData, setMonthlyTrendData] = useState<MonthlyTrendData[]>([]);
  const [dashboardKPIs, setDashboardKPIs] = useState<DashboardKPIs | null>(null);
  const [universalAppNamesData, setUniversalAppNamesData] = useState<UniversalAppNamesData[]>([]);
  const [appNamesData, setAppNamesData] = useState<AppNamesData[]>([]);

  // Fetch all data in parallel on mount
  useEffect(() => {
    const fetchAllData = async () => {
      const [trendResult, kpisResult, universalResult, appsResult] = await Promise.all([
        getMonthlyTrendData(),
        getDashboardKPIs(),
        getUniversalAppNamesData(),
        getAppNamesData()
      ]);

      if (trendResult.data) setMonthlyTrendData(trendResult.data);
      if (kpisResult.data) setDashboardKPIs(kpisResult.data);
      if (universalResult.data) setUniversalAppNamesData(universalResult.data);
      if (appsResult.data) setAppNamesData(appsResult.data);
    };

    fetchAllData();
  }, [getMonthlyTrendData, getDashboardKPIs, getUniversalAppNamesData, getAppNamesData]);

  // Memoized data selection based on view toggle
  const displayData = useMemo(
    () => (showByAppNames ? appNamesData : universalAppNamesData),
    [showByAppNames]
  );

  // Memoized totals calculation
  const totals = useMemo(
    () => calculatePerformanceTotals(displayData),
    [displayData]
  );

  // Memoized total calculations
  const totalCalc = useMemo(
    () => getCalculatedPerformanceData(totals),
    [totals]
  );

  // Memoized achievement calculations
  const kpiCalculations = useMemo(() => {
    if (!dashboardKPIs) {
      return {
        actualVsForecastRevenue: 0,
        actualVsForecastMkt: 0,
        actualGrossProfit: 0,
        actualVsForecastGrossProfit: 0,
        ytdRevenueAchievement: 0,
        ytdMktAchievement: 0,
        ytdActualGrossProfit: 0,
        ytdGrossProfitAchievement: 0,
      };
    }

    const actualVsForecastRevenue =
      ((dashboardKPIs.actualRevenue - dashboardKPIs.forecastedRevenue) /
        dashboardKPIs.forecastedRevenue) *
      100;
    const actualVsForecastMkt =
      ((dashboardKPIs.actualMkt - dashboardKPIs.forecastedMkt) /
        dashboardKPIs.forecastedMkt) *
      100;
    const actualGrossProfit = calculateGrossProfit(
      dashboardKPIs.actualRevenue,
      dashboardKPIs.actualMkt
    );
    const forecastedGrossProfit = calculateGrossProfit(
      dashboardKPIs.forecastedRevenue,
      dashboardKPIs.forecastedMkt
    );
    const actualVsForecastGrossProfit =
      ((actualGrossProfit - forecastedGrossProfit) / forecastedGrossProfit) * 100;

    const ytdRevenueAchievement =
      (dashboardKPIs.ytdActualRevenue / dashboardKPIs.ytdRevenueBudget) * 100;
    const ytdMktAchievement =
      (dashboardKPIs.ytdActualMkt / dashboardKPIs.ytdMktBudget) * 100;
    const ytdActualGrossProfit = calculateGrossProfit(
      dashboardKPIs.ytdActualRevenue,
      dashboardKPIs.ytdActualMkt
    );
    const ytdBudgetGrossProfit = calculateGrossProfit(
      dashboardKPIs.ytdRevenueBudget,
      dashboardKPIs.ytdMktBudget
    );
    const ytdGrossProfitAchievement =
      (ytdActualGrossProfit / ytdBudgetGrossProfit) * 100;

    return {
      actualVsForecastRevenue,
      actualVsForecastMkt,
      actualGrossProfit,
      actualVsForecastGrossProfit,
      ytdRevenueAchievement,
      ytdMktAchievement,
      ytdActualGrossProfit,
      ytdGrossProfitAchievement,
    };
  }, [dashboardKPIs]);

  // Destructure for cleaner template usage
  const {
    actualVsForecastRevenue,
    actualVsForecastMkt,
    actualGrossProfit,
    actualVsForecastGrossProfit,
    ytdRevenueAchievement,
    ytdMktAchievement,
    ytdActualGrossProfit,
    ytdGrossProfitAchievement,
  } = kpiCalculations;

  // Memoized export handlers
  const handleExportExcel = useCallback(() => {
    const exportData = displayData.map((item) => {
      const calc = getCalculatedPerformanceData(item);
      return {
        'Name': item.name,
        ...('channel' in item && { 'Channel': item.channel }),
        ...('platform' in item && { 'Platform': item.platform }),
        'Current Month Revenue': item.currentMonthRevenue,
        'Prev Month Revenue': item.prevMonthRevenue,
        'YTD Revenue': item.ytdRevenue,
        'Current Month MKT': item.currentMonthMkt,
        'Prev Month MKT': item.prevMonthMkt,
        'YTD MKT': item.ytdMkt,
        'Current Gross Profit': calc.currentGrossProfit,
        'Prev Gross Profit': calc.prevGrossProfit,
        'YTD Gross Profit': calc.ytdGrossProfit,
        'MOM Revenue': `${calc.momRevenue.toFixed(1)}%`,
        'MOM MKT': `${calc.momMkt.toFixed(1)}%`,
        'MOM Gross Profit': `${calc.momGrossProfit.toFixed(1)}%`,
        'YOY Revenue': `${calc.yoyRevenue.toFixed(1)}%`,
        'YOY MKT': `${calc.yoyMkt.toFixed(1)}%`,
        'YOY Gross Profit': `${calc.yoyGrossProfit.toFixed(1)}%`,
      };
    });
    exportToExcel(exportData, 'Phase4_Summary_Report', 'Report');
  }, [displayData]);

  const handleExportPDF = useCallback(() => {
    const columns = [
      'Name',
      'Curr Rev', 'Prev Rev', 'YTD Rev',
      'Curr MKT', 'Prev MKT', 'YTD MKT',
      'MOM Rev', 'MOM MKT',
      'YOY Rev', 'YOY MKT'
    ];
    const rows = displayData.map((item) => {
      const calc = getCalculatedPerformanceData(item);
      return [
        item.name,
        `$${(item.currentMonthRevenue / 1000).toFixed(0)}K`,
        `$${(item.prevMonthRevenue / 1000).toFixed(0)}K`,
        `$${(item.ytdRevenue / 1000).toFixed(0)}K`,
        `$${(item.currentMonthMkt / 1000).toFixed(0)}K`,
        `$${(item.prevMonthMkt / 1000).toFixed(0)}K`,
        `$${(item.ytdMkt / 1000).toFixed(0)}K`,
        `${calc.momRevenue >= 0 ? '+' : ''}${calc.momRevenue.toFixed(1)}%`,
        `${calc.momMkt >= 0 ? '+' : ''}${calc.momMkt.toFixed(1)}%`,
        `${calc.yoyRevenue >= 0 ? '+' : ''}${calc.yoyRevenue.toFixed(1)}%`,
        `${calc.yoyMkt >= 0 ? '+' : ''}${calc.yoyMkt.toFixed(1)}%`,
      ];
    });
    //exportToPDF(columns, rows, 'Phase4_Summary_Report', 'Marketing Budget Summary Report');
  }, [displayData]);

  // Loading state
  if (isLoading && (!dashboardKPIs || monthlyTrendData.length === 0)) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          Failed to load reporting data. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  // No data state
  if (!dashboardKPIs) {
    return (
      <Alert>
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          No dashboard data available for the selected period.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <FilterBar />

      {/* KPI Dashboard - 6 Cards Layout as per template */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Actual Gross Revenue Card */}
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Actual Gross Revenue</p>
          <p className="text-3xl font-bold text-slate-800">${(dashboardKPIs.actualRevenue / 1000).toFixed(0)}K</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              actualVsForecastRevenue >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
            )}>
              {actualVsForecastRevenue >= 0 ? <TrendingUpIcon className="h-3.5 w-3.5" /> : <TrendingDownIcon className="h-3.5 w-3.5" />}
              {actualVsForecastRevenue >= 0 ? "+" : ""}{actualVsForecastRevenue.toFixed(1)}% vs Forecasted
            </span>
          </div>
        </div>

        {/* Actual Marketing Cost Card */}
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Actual Marketing Cost</p>
          <p className="text-3xl font-bold text-slate-800">${(dashboardKPIs.actualMkt / 1000).toFixed(0)}K</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              actualVsForecastMkt <= 0 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
            )}>
              {actualVsForecastMkt <= 0 ? <TrendingDownIcon className="h-3.5 w-3.5" /> : <TrendingUpIcon className="h-3.5 w-3.5" />}
              {actualVsForecastMkt >= 0 ? "+" : ""}{actualVsForecastMkt.toFixed(1)}% vs Forecasted
            </span>
          </div>
        </div>

        {/* Actual Gross Profit Card */}
        <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Actual Gross Profit</p>
          <p className="text-3xl font-bold text-slate-800">${(actualGrossProfit / 1000).toFixed(0)}K</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              actualVsForecastGrossProfit >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
            )}>
              {actualVsForecastGrossProfit >= 0 ? <TrendingUpIcon className="h-3.5 w-3.5" /> : <TrendingDownIcon className="h-3.5 w-3.5" />}
              {actualVsForecastGrossProfit >= 0 ? "+" : ""}{actualVsForecastGrossProfit.toFixed(1)}% vs Forecasted
            </span>
          </div>
        </div>

        {/* YTD Gross Revenue Card */}
        <div className="bg-white rounded-lg border-l-4 border-l-blue-600 border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">YTD Gross Revenue</p>
          <p className="text-3xl font-bold text-slate-800">${(dashboardKPIs.ytdActualRevenue / 1000000).toFixed(2)}M</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              ytdRevenueAchievement >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
            )}>
              Achieved {ytdRevenueAchievement.toFixed(1)}% vs Budget
            </span>
          </div>
        </div>

        {/* YTD Marketing Cost Card */}
        <div className="bg-white rounded-lg border-l-4 border-l-orange-500 border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">YTD Marketing Cost</p>
          <p className="text-3xl font-bold text-slate-800">${(dashboardKPIs.ytdActualMkt / 1000).toFixed(0)}K</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              ytdMktAchievement <= 100 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
            )}>
              Achieved {ytdMktAchievement.toFixed(1)}% vs Budget
            </span>
          </div>
        </div>

        {/* YTD Gross Profit Card */}
        <div className="bg-white rounded-lg border-l-4 border-l-teal-600 border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">YTD Gross Profit</p>
          <p className="text-3xl font-bold text-slate-800">${(ytdActualGrossProfit / 1000000).toFixed(2)}M</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn(
              "inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full",
              ytdGrossProfitAchievement >= 100 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
            )}>
              Achieved {ytdGrossProfitAchievement.toFixed(1)}% vs Budget
            </span>
          </div>
        </div>
      </div>

      {/* 12-Month Trend Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend Chart */}
        <Card className="border border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50 to-white pb-4">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              Revenue Trend (12 Months)
            </CardTitle>
            <CardDescription className="text-slate-500 text-sm">
              Gross Revenue trend over the last 12 months
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={(value: number) => `$${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                    formatter={(value: number) => [`$${(value / 1000).toFixed(0)}K`, 'Revenue']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Marketing Cost Trend Chart */}
        <Card className="border border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-orange-50 to-white pb-4">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-500"></div>
              Marketing Cost Trend (12 Months)
            </CardTitle>
            <CardDescription className="text-slate-500 text-sm">
              Marketing Cost trend over the last 12 months
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorMkt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={(value: number) => `$${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                    formatter={(value: number) => [`$${(value / 1000).toFixed(0)}K`, 'MKT Cost']}
                  />
                  <Area
                    type="monotone"
                    dataKey="mktCost"
                    stroke="#f97316"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorMkt)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Gross Profit Trend Chart */}
        <Card className="border border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-teal-50 to-white pb-4">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-teal-500"></div>
              Gross Profit Trend (12 Months)
            </CardTitle>
            <CardDescription className="text-slate-500 text-sm">
              Gross Profit trend over the last 12 months
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={(value: number) => `$${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                    formatter={(value: number) => [`$${(value / 1000).toFixed(0)}K`, 'Gross Profit']}
                  />
                  <Area
                    type="monotone"
                    dataKey="grossProfit"
                    stroke="#14b8a6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorProfit)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* MKT/Gross Revenue Ratio Trend Chart */}
        <Card className="border border-slate-200 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-purple-50 to-white pb-4">
            <CardTitle className="text-base font-semibold text-slate-800 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500"></div>
              MKT/Gross Revenue Ratio Trend (12 Months)
            </CardTitle>
            <CardDescription className="text-slate-500 text-sm">
              Marketing cost ratio to revenue trend
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={(value: number) => `${value}%`}
                    domain={[28, 35]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)}%`, 'MKT/Revenue Ratio']}
                  />
                  <Line
                    type="monotone"
                    dataKey="mktRatio"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, fill: '#8b5cf6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Report Table */}
      <Card className="border border-slate-200 shadow-sm">
        <CardHeader className="border-b border-slate-200 bg-slate-50">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-semibold text-slate-800">Summary Report</CardTitle>
              <CardDescription className="text-slate-500">
                Gross Revenue, MKT Cost, Gross Profit with MOM & YOY comparisons
              </CardDescription>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                <Label htmlFor="view-toggle" className={cn("text-sm transition-colors", !showByAppNames ? "text-slate-800 font-medium" : "text-slate-400")}>
                  Universal AppNames
                </Label>
                <Switch
                  id="view-toggle"
                  checked={showByAppNames}
                  onCheckedChange={setShowByAppNames}
                />
                <Label htmlFor="view-toggle" className={cn("text-sm transition-colors", showByAppNames ? "text-slate-800 font-medium" : "text-slate-400")}>
                  AppNames
                </Label>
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
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[1800px]">
            <TableHeader>
              <TableRow className="bg-slate-100 border-b border-slate-200">
                <TableHead rowSpan={2} className="align-bottom border-r border-slate-200 font-bold text-slate-700">{showByAppNames ? "AppName" : "Universal"}</TableHead>
                {showByAppNames && <TableHead rowSpan={2} className="align-bottom font-bold text-slate-700">Channel</TableHead>}
                {showByAppNames && <TableHead rowSpan={2} className="align-bottom border-r border-slate-200 font-bold text-slate-700">Platform</TableHead>}
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-blue-50 font-bold text-blue-800">Gross Revenue</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-orange-50 font-bold text-orange-800">MKT Cost</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-teal-50 font-bold text-teal-800">Gross Profit</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-purple-50 font-bold text-purple-800">MKT/Gross Revenue</TableHead>
                <TableHead colSpan={3} className="text-center border-r border-slate-200 bg-amber-50 font-bold text-amber-800">MOM</TableHead>
                <TableHead colSpan={3} className="text-center bg-pink-50 font-bold text-pink-800">YOY</TableHead>
              </TableRow>
              <TableRow className="bg-slate-100 border-b border-slate-200">
                <TableHead className="text-right text-xs font-semibold text-blue-700">Current Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-blue-700">Previous Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-blue-700 border-r border-slate-200">YTD</TableHead>
                <TableHead className="text-right text-xs font-semibold text-orange-700">Current Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-orange-700">Previous Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-orange-700 border-r border-slate-200">YTD</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700">Actual</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700">Previous Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-teal-700 border-r border-slate-200">YTD</TableHead>
                <TableHead className="text-right text-xs font-semibold text-purple-700">Current Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-purple-700">Previous Month</TableHead>
                <TableHead className="text-right text-xs font-semibold text-purple-700 border-r border-slate-200">YTD</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700">Gross Revenue</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-amber-700 border-r border-slate-200">Gross Profit</TableHead>
                <TableHead className="text-right text-xs font-semibold text-pink-700">Gross Revenue</TableHead>
                <TableHead className="text-right text-xs font-semibold text-pink-700">MKT Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold text-pink-700">Gross Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.map((item, index) => {
                const calc = getCalculatedPerformanceData(item);
                const isGameData = 'channel' in item;
                return (
                  <TableRow key={index} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <TableCell className={showByAppNames ? "border-r border-slate-100" : "border-r border-slate-100"}>
                      <div>
                        <p className="font-semibold text-slate-800">{item.name}</p>
                        {!showByAppNames && 'appNames' in item && (
                          <p className="text-xs text-slate-400">{item.appNames.join(", ")}</p>
                        )}
                      </div>
                    </TableCell>
                    {isGameData && 'channel' in item && (
                      <>
                        <TableCell className="text-sm text-slate-600">{(item as typeof appNamesData[0]).channel}</TableCell>
                        <TableCell className="border-r border-slate-100 text-sm text-slate-600">{(item as typeof appNamesData[0]).platform}</TableCell>
                      </>
                    )}
                    {/* Gross Revenue */}
                    <TableCell className="text-right font-mono text-sm text-slate-800">${(item.currentMonthRevenue / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-400">${(item.prevMonthRevenue / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm border-r border-slate-100 text-slate-600">${(item.ytdRevenue / 1000).toFixed(0)}K</TableCell>
                    {/* MKT Cost */}
                    <TableCell className="text-right font-mono text-sm text-slate-800">${(item.currentMonthMkt / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-400">${(item.prevMonthMkt / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm border-r border-slate-100 text-slate-600">${(item.ytdMkt / 1000).toFixed(0)}K</TableCell>
                    {/* Gross Profit */}
                    <TableCell className="text-right font-mono text-sm font-semibold text-slate-800">${(calc.currentGrossProfit / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-400">${(calc.prevGrossProfit / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm border-r border-slate-100 text-slate-600">${(calc.ytdGrossProfit / 1000).toFixed(0)}K</TableCell>
                    {/* MKT/Gross Revenue */}
                    <TableCell className="text-right font-mono text-sm text-slate-800">{calc.currentMktGross.toFixed(1)}%</TableCell>
                    <TableCell className="text-right font-mono text-sm text-slate-400">{calc.prevMktGross.toFixed(1)}%</TableCell>
                    <TableCell className="text-right font-mono text-sm border-r border-slate-100 text-slate-600">{calc.ytdMktGross.toFixed(1)}%</TableCell>
                    {/* MOM */}
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.momRevenue >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {calc.momRevenue >= 0 ? "+" : ""}{calc.momRevenue.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.momMkt <= 0 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {calc.momMkt >= 0 ? "+" : ""}{calc.momMkt.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right border-r border-slate-100">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.momGrossProfit >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {calc.momGrossProfit >= 0 ? "+" : ""}{calc.momGrossProfit.toFixed(1)}%
                      </span>
                    </TableCell>
                    {/* YOY */}
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.yoyRevenue >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {calc.yoyRevenue >= 0 ? "+" : ""}{calc.yoyRevenue.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.yoyMkt <= 15 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {calc.yoyMkt >= 0 ? "+" : ""}{calc.yoyMkt.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-2 py-0.5 rounded-full",
                        calc.yoyGrossProfit >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                      )}>
                        {calc.yoyGrossProfit >= 0 ? "+" : ""}{calc.yoyGrossProfit.toFixed(1)}%
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
              {/* Totals Row */}
              <TableRow className="bg-slate-100 font-bold border-t-2 border-slate-300">
                <TableCell className={showByAppNames ? "border-r border-slate-200 text-slate-800" : "border-r border-slate-200 text-slate-800"} colSpan={showByAppNames ? 3 : 1}>Total</TableCell>
                {/* Gross Revenue */}
                <TableCell className="text-right font-mono text-slate-800">${(totals.currentMonthRevenue / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono text-slate-500">${(totals.prevMonthRevenue / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono border-r border-slate-200 text-slate-700">${(totals.ytdRevenue / 1000).toFixed(0)}K</TableCell>
                {/* MKT Cost */}
                <TableCell className="text-right font-mono text-slate-800">${(totals.currentMonthMkt / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono text-slate-500">${(totals.prevMonthMkt / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono border-r border-slate-200 text-slate-700">${(totals.ytdMkt / 1000).toFixed(0)}K</TableCell>
                {/* Gross Profit */}
                <TableCell className="text-right font-mono text-slate-800">${(totalCalc.currentGrossProfit / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono text-slate-500">${(totalCalc.prevGrossProfit / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono border-r border-slate-200 text-slate-700">${(totalCalc.ytdGrossProfit / 1000).toFixed(0)}K</TableCell>
                {/* MKT/Gross Revenue */}
                <TableCell className="text-right font-mono text-slate-800">{totalCalc.currentMktGross.toFixed(1)}%</TableCell>
                <TableCell className="text-right font-mono text-slate-500">{totalCalc.prevMktGross.toFixed(1)}%</TableCell>
                <TableCell className="text-right font-mono border-r border-slate-200 text-slate-700">{totalCalc.ytdMktGross.toFixed(1)}%</TableCell>
                {/* MOM */}
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.momRevenue >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                  )}>
                    {totalCalc.momRevenue >= 0 ? "+" : ""}{totalCalc.momRevenue.toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.momMkt <= 0 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                  )}>
                    {totalCalc.momMkt >= 0 ? "+" : ""}{totalCalc.momMkt.toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right border-r border-slate-200">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.momGrossProfit >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                  )}>
                    {totalCalc.momGrossProfit >= 0 ? "+" : ""}{totalCalc.momGrossProfit.toFixed(1)}%
                  </span>
                </TableCell>
                {/* YOY */}
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.yoyRevenue >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                  )}>
                    {totalCalc.yoyRevenue >= 0 ? "+" : ""}{totalCalc.yoyRevenue.toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.yoyMkt <= 15 ? "bg-teal-100 text-teal-700" : "bg-amber-100 text-amber-700"
                  )}>
                    {totalCalc.yoyMkt >= 0 ? "+" : ""}{totalCalc.yoyMkt.toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full",
                    totalCalc.yoyGrossProfit >= 0 ? "bg-teal-100 text-teal-700" : "bg-red-100 text-red-700"
                  )}>
                    {totalCalc.yoyGrossProfit >= 0 ? "+" : ""}{totalCalc.yoyGrossProfit.toFixed(1)}%
                  </span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Phase4Reporting;

