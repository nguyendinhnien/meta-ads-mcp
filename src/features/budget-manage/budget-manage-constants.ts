// Budget Manage Feature Constants

import type {
  AppNamesData,
  ApprovalVersion,
  CurrentPerformanceData,
  DashboardKPIs,
  FilterOptions,
  MonthlyTrendData,
  PendingApprovalItem,
  PreviousMonthData,
  UniversalAppNamesData,
} from "./budget-manage-types";

// Phase labels for navigation
export const PHASE_LABELS = [
  "Initial Approval",
  "Official Approval",
  "Tracking",
  "Reporting",
] as const;

// Phase descriptions
export const PHASE_DESCRIPTIONS = {
  1: "Submit monthly budget requests for next month's marketing spend",
  2: "Review and revise budgets based on current performance",
  3: "Monitor run-rate and track budget utilization with alerts",
  4: "View consolidated reports and performance summaries",
} as const;

// Approval versions for Phase 3
export const APPROVAL_VERSIONS: ApprovalVersion[] = [
  { value: "1", label: "Version 1 - Official Approval" },
  { value: "2", label: "Version 2 - Official Approval 2" },
];

// Channel options
export const CHANNELS = ["Facebook", "Google", "3rd Parties", "TikTok"] as const;

// Platform options
export const PLATFORMS = ["iOS", "Android"] as const;

// Role labels mapping
export const ROLE_LABELS = {
  requester: "Requester (PM)",
  finance: "Finance",
  ceo: "CEO",
} as const;

// ============================================================================
// MOCK DATA - Replace with API calls when backend is ready
// ============================================================================

// Phase 4 - Monthly Trend Data (mock)
export const MOCK_MONTHLY_TREND_DATA: MonthlyTrendData[] = [
  { month: "Jan", revenue: 320000, mktCost: 102000, grossProfit: 218000, mktRatio: 31.9 },
  { month: "Feb", revenue: 335000, mktCost: 105000, grossProfit: 230000, mktRatio: 31.3 },
  { month: "Mar", revenue: 358000, mktCost: 112000, grossProfit: 246000, mktRatio: 31.3 },
  { month: "Apr", revenue: 342000, mktCost: 108000, grossProfit: 234000, mktRatio: 31.6 },
  { month: "May", revenue: 365000, mktCost: 115000, grossProfit: 250000, mktRatio: 31.5 },
  { month: "Jun", revenue: 378000, mktCost: 118000, grossProfit: 260000, mktRatio: 31.2 },
  { month: "Jul", revenue: 382000, mktCost: 120000, grossProfit: 262000, mktRatio: 31.4 },
  { month: "Aug", revenue: 395000, mktCost: 123000, grossProfit: 272000, mktRatio: 31.1 },
  { month: "Sep", revenue: 388000, mktCost: 121000, grossProfit: 267000, mktRatio: 31.2 },
  { month: "Oct", revenue: 402000, mktCost: 126000, grossProfit: 276000, mktRatio: 31.3 },
  { month: "Nov", revenue: 375000, mktCost: 121500, grossProfit: 253500, mktRatio: 32.4 },
  { month: "Dec", revenue: 406000, mktCost: 129400, grossProfit: 276600, mktRatio: 31.9 },
];

// Phase 4 - Dashboard KPIs (mock)
export const MOCK_DASHBOARD_KPIS: DashboardKPIs = {
  forecastedRevenue: 400000,
  actualRevenue: 406000,
  forecastedMkt: 125000,
  actualMkt: 129400,
  ytdRevenueBudget: 2600000,
  ytdActualRevenue: 2450000,
  ytdMktBudget: 800000,
  ytdActualMkt: 773000,
};

// Phase 4 - Universal App Names Data (mock)
export const MOCK_UNIVERSAL_APP_NAMES_DATA: UniversalAppNamesData[] = [
  {
    name: "Casual Apps",
    appNames: ["Puzzle Quest", "Farm Heroes"],
    currentMonthRevenue: 184000,
    prevMonthRevenue: 164000,
    ytdRevenue: 1120000,
    lastYearYtdRevenue: 945000,
    currentMonthMkt: 59000,
    prevMonthMkt: 52000,
    ytdMkt: 355000,
    lastYearYtdMkt: 298000,
    forecastedRevenue: 175000,
  },
  {
    name: "Mid-Core Apps",
    appNames: ["Dragon Strike", "Space Wars"],
    currentMonthRevenue: 183000,
    prevMonthRevenue: 170000,
    ytdRevenue: 1050000,
    lastYearYtdRevenue: 859000,
    currentMonthMkt: 56200,
    prevMonthMkt: 54000,
    ytdMkt: 320000,
    lastYearYtdMkt: 275000,
    forecastedRevenue: 160000,
  },
  {
    name: "Racing Apps",
    appNames: ["Racing Rivals"],
    currentMonthRevenue: 39000,
    prevMonthRevenue: 41000,
    ytdRevenue: 280000,
    lastYearYtdRevenue: 266000,
    currentMonthMkt: 14200,
    prevMonthMkt: 15500,
    ytdMkt: 98000,
    lastYearYtdMkt: 92000,
    forecastedRevenue: 40000,
  },
];

// Phase 4 - Individual App Names Data (mock)
export const MOCK_APP_NAMES_DATA: AppNamesData[] = [
  {
    name: "Puzzle Quest",
    channel: "Facebook",
    platform: "iOS",
    currentMonthRevenue: 118000,
    prevMonthRevenue: 105000,
    ytdRevenue: 720000,
    lastYearYtdRevenue: 610000,
    currentMonthMkt: 38000,
    prevMonthMkt: 34000,
    ytdMkt: 228000,
    lastYearYtdMkt: 192000,
    forecastedRevenue: 115000,
  },
  {
    name: "Farm Heroes",
    channel: "Facebook",
    platform: "Android",
    currentMonthRevenue: 66000,
    prevMonthRevenue: 59000,
    ytdRevenue: 400000,
    lastYearYtdRevenue: 335000,
    currentMonthMkt: 21000,
    prevMonthMkt: 18000,
    ytdMkt: 127000,
    lastYearYtdMkt: 106000,
    forecastedRevenue: 60000,
  },
  {
    name: "Dragon Strike",
    channel: "Google",
    platform: "Android",
    currentMonthRevenue: 98000,
    prevMonthRevenue: 92000,
    ytdRevenue: 580000,
    lastYearYtdRevenue: 478000,
    currentMonthMkt: 32000,
    prevMonthMkt: 31000,
    ytdMkt: 185000,
    lastYearYtdMkt: 160000,
    forecastedRevenue: 85000,
  },
  {
    name: "Space Wars",
    channel: "3rd Parties",
    platform: "iOS",
    currentMonthRevenue: 85000,
    prevMonthRevenue: 78000,
    ytdRevenue: 470000,
    lastYearYtdRevenue: 381000,
    currentMonthMkt: 24200,
    prevMonthMkt: 23000,
    ytdMkt: 135000,
    lastYearYtdMkt: 115000,
    forecastedRevenue: 75000,
  },
  {
    name: "Racing Rivals",
    channel: "TikTok",
    platform: "iOS",
    currentMonthRevenue: 39000,
    prevMonthRevenue: 41000,
    ytdRevenue: 280000,
    lastYearYtdRevenue: 266000,
    currentMonthMkt: 14200,
    prevMonthMkt: 15500,
    ytdMkt: 98000,
    lastYearYtdMkt: 92000,
    forecastedRevenue: 40000,
  },
];

// Summary table columns for Phase 4
export const SUMMARY_TABLE_COLUMNS = [
  "Name",
  "Curr Rev",
  "Prev Rev",
  "YTD Rev",
  "Curr MKT",
  "Prev MKT",
  "YTD MKT",
  "MOM Rev",
  "MOM MKT",
  "YOY Rev",
  "YOY MKT",
] as const;

// Phase 1 - Previous month data for comparison
export const MOCK_PREVIOUS_MONTH_DATA: PreviousMonthData = {
  report_month: "2025-12",
  total_cost: 42000,
  total_install: 35000,
  total_cpi: 1.2,
};

// Phase 2 - Current performance data with initial approval data
export const MOCK_CURRENT_PERFORMANCE_DATA: CurrentPerformanceData[] = [
  {
    appName: "Puzzle Quest",
    channel: "Facebook",
    platform: "iOS",
    initialGrossRevenue: 60000,
    initialMarketingCost: 20000,
    initialMktGross: 33.3,
    initialInstalls: 16667,
    initialCPI: 1.2,
    actualGrossRevenue: 52000,
    actualMarketingCost: 15000,
    actualMktGross: 28.8,
    actualInstalls: 13000,
    actualCPI: 1.15,
    status: "approved",
    hasRevision: true,
    revisedMarketingCost: 18000,
    revisedForecast: 55000,
    revisionStatus: "pending_finance",
    submittedBy: "John PM",
    submittedAt: "2025-01-15 14:30",
  },
  {
    appName: "Dragon Strike",
    channel: "Google",
    platform: "Android",
    initialGrossRevenue: 45000,
    initialMarketingCost: 15000,
    initialMktGross: 33.3,
    initialInstalls: 12500,
    initialCPI: 1.2,
    actualGrossRevenue: 28000,
    actualMarketingCost: 12000,
    actualMktGross: 42.9,
    actualInstalls: 8000,
    actualCPI: 1.5,
    status: "pending",
    hasRevision: true,
    revisedMarketingCost: 14000,
    revisedForecast: 32000,
    revisionStatus: "pending_ceo",
    submittedBy: "Sarah PM",
    submittedAt: "2025-01-15 10:00",
  },
  {
    appName: "Farm Heroes",
    channel: "Facebook",
    platform: "Android",
    initialGrossRevenue: 25000,
    initialMarketingCost: 10000,
    initialMktGross: 40.0,
    initialInstalls: 8333,
    initialCPI: 1.2,
    actualGrossRevenue: 12000,
    actualMarketingCost: 8000,
    actualMktGross: 66.7,
    actualInstalls: 4000,
    actualCPI: 2.0,
    status: "pending",
    hasRevision: false,
    revisedMarketingCost: 0,
    revisedForecast: 0,
    revisionStatus: "none",
    submittedBy: "",
    submittedAt: "",
  },
  {
    appName: "Space Wars",
    channel: "3rd Parties",
    platform: "iOS",
    initialGrossRevenue: 24000,
    initialMarketingCost: 8000,
    initialMktGross: 33.3,
    initialInstalls: 8000,
    initialCPI: 1.0,
    actualGrossRevenue: 18000,
    actualMarketingCost: 5000,
    actualMktGross: 27.8,
    actualInstalls: 6000,
    actualCPI: 0.83,
    status: "approved",
    hasRevision: false,
    revisedMarketingCost: 0,
    revisedForecast: 0,
    revisionStatus: "none",
    submittedBy: "",
    submittedAt: "",
  },
];

// Pending approval items for Phase 1
export const MOCK_PENDING_APPROVALS_DATA: PendingApprovalItem[] = [];

// Filter options for FilterBar
export const MOCK_FILTER_OPTIONS: FilterOptions = {
  months: ["2026-01", "2025-12", "2025-11"],
  appNames: ["Puzzle Quest", "Dragon Strike", "Farm Heroes", "Space Wars", "Racing Rivals"],
  channels: ["Facebook", "Google", "3rd Parties"],
  platforms: ["iOS", "Android"],
};
