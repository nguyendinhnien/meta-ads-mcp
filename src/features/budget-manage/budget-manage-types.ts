// Budget Manage Feature Types

export type UserRole = "requester" | "finance" | "ceo";
export type RevisionStatus = "none" | "pending_finance" | "pending_ceo" | "approved" | "pending";
export type AlertType = "over" | "under" | null;
export type PhaseNumber = 1 | 2 | 3 | 4;

// Filter state for the feature
export interface FilterState {
  month: string;
  appName: string;
  channel: string;
  platform: string;
}

// Phase 1 - Initial Approval Form Data
export interface Phase1FormData {
  appName: string;
  channel: string;
  platform: string;
  expectedGrossRevenue: string;
  marketingCost: string;
  installs: string;
  justification: string;
}

// Phase 3 - Tracking Data
export interface TrackingData {
  appName: string;
  channel: string;
  platform: string;
  // Initial Approval
  initialGrossRevenue: number;
  initialMarketingCost: number;
  initialMktGross: number;
  initialInstalls: number;
  initialCPI: number;
  // Official Approval
  officialGrossRevenue: number;
  officialMarketingCost: number;
  officialMktGross: number;
  officialInstalls: number;
  officialCPI: number;
  // Official Approval 2 (revised)
  official2GrossRevenue: number;
  official2MarketingCost: number;
  official2MktGross: number;
  official2Installs: number;
  official2CPI: number;
  // Actual Performance
  actualGrossRevenue: number;
  actualMarketingCost: number;
  actualMktGross: number;
  actualInstalls: number;
  actualCPI: number;
  rationaleForAdjustment: string;
  reviseStatus: "approved" | "pending";
  alert: AlertType;
}

// Phase 3 - Tracking Totals
export interface TrackingTotals {
  initialGrossRevenue: number;
  initialMarketingCost: number;
  initialInstalls: number;
  officialGrossRevenue: number;
  officialMarketingCost: number;
  officialInstalls: number;
  official2GrossRevenue: number;
  official2MarketingCost: number;
  official2Installs: number;
  actualGrossRevenue: number;
  actualMarketingCost: number;
  actualInstalls: number;
}

// Phase 3 - Tracking Total Calculations
export interface TrackingTotalCalc {
  initialMktGross: number;
  initialCPI: number;
  officialMktGross: number;
  officialCPI: number;
  official2MktGross: number;
  official2CPI: number;
  actualMktGross: number;
  actualCPI: number;
}

// Phase 4 - Monthly Trend Data
export interface MonthlyTrendData {
  month: string;
  revenue: number;
  mktCost: number;
  grossProfit: number;
  mktRatio: number;
}

// Phase 4 - Dashboard KPIs
export interface DashboardKPIs {
  forecastedRevenue: number;
  actualRevenue: number;
  forecastedMkt: number;
  actualMkt: number;
  ytdRevenueBudget: number;
  ytdActualRevenue: number;
  ytdMktBudget: number;
  ytdActualMkt: number;
}

// Phase 4 - Performance Data (base interface)
export interface PerformanceDataBase {
  name: string;
  currentMonthRevenue: number;
  prevMonthRevenue: number;
  ytdRevenue: number;
  lastYearYtdRevenue: number;
  currentMonthMkt: number;
  prevMonthMkt: number;
  ytdMkt: number;
  lastYearYtdMkt: number;
  forecastedRevenue: number;
}

// Phase 4 - Universal App Names Data
export interface UniversalAppNamesData extends PerformanceDataBase {
  appNames: string[];
}

// Phase 4 - Individual App Names Data
export interface AppNamesData extends PerformanceDataBase {
  channel: string;
  platform: string;
}

// Phase 4 - Calculated Data for performance items
export interface CalculatedPerformanceData {
  currentGrossProfit: number;
  prevGrossProfit: number;
  ytdGrossProfit: number;
  currentMktGross: number;
  prevMktGross: number;
  ytdMktGross: number;
  momRevenue: number;
  momMkt: number;
  momGrossProfit: number;
  yoyRevenue: number;
  yoyMkt: number;
  yoyGrossProfit: number;
  actualVsForecast: number;
}

// Phase 4 - Performance Totals
export interface PerformanceTotals {
  name: string;
  currentMonthRevenue: number;
  prevMonthRevenue: number;
  ytdRevenue: number;
  lastYearYtdRevenue: number;
  currentMonthMkt: number;
  prevMonthMkt: number;
  ytdMkt: number;
  lastYearYtdMkt: number;
  forecastedRevenue: number;
}

// Approval Version
export interface ApprovalVersion {
  value: string;
  label: string;
}

// API Response wrapper
export interface ApiBudgetManageResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

// Previous month data for Phase 1
export interface PreviousMonthData {
  revenue: number;
  mktSpending: number;
  installs: number;
  cpi: number;
  mktGrossRev: number;
}

// Current performance data for Phase 2
export interface CurrentPerformanceData {
  appName: string;
  channel: string;
  platform: string;
  initialGrossRevenue: number;
  initialMarketingCost: number;
  initialMktGross: number;
  initialInstalls: number;
  initialCPI: number;
  actualGrossRevenue: number;
  actualMarketingCost: number;
  actualMktGross: number;
  actualInstalls: number;
  actualCPI: number;
  status: "approved" | "pending";
  hasRevision: boolean;
  revisedMarketingCost: number;
  revisedForecast: number;
  revisionStatus: RevisionStatus;
  submittedBy: string;
  submittedAt: string;
}

// Filter options response
export interface FilterOptions {
  months: string[];
  appNames: string[];
  channels: string[];
  platforms: string[];
}

// Pending approval item
export interface PendingApprovalItem {
  id: string;
  appName: string;
  channel: string;
  platform: string;
  marketingCost: number;
  forecastedRevenue: number;
  installs: number;
  submittedBy: string;
  submittedAt: string;
  status: "pending_finance" | "pending_ceo";
}
