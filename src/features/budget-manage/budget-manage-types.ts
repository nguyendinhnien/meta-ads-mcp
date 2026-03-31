// Budget Manage Feature Types

export type UserRole = "requester" | "finance" | "ceo";
export type RevisionStatus = "none" | "pending_finance" | "pending_ceo" | "approved" | "pending";
export type AlertType = "over" | "high" | "under" | "normal" | null;
export type PhaseNumber = 1 | 2 | 3;

// Filter state for the feature
export interface FilterState {
  month?: string;
  appName?: string;
  platform?: string;
  channel?: string;
}

// All phase metadata
export type BudgetManageMetadata = {
  report_months: string[];
  app_names: Array<{
    key: string;
    display_name: string;
  }>;
  platforms: Array<{
    key: string;
    display_name: string;
  }>;
  channels: Array<{
    key: string;
    display_name: string;
  }>;
  official_versions_by_month: Record<string, string[]>;
};

// Phase 1, 2, 3 - Previous month data for Phase 2
export interface BudgetManageFilterOption {
  value: string;
  label: string;
}

export interface BudgetManageFilterOptions {
  report_months: BudgetManageFilterOption[];
  app_names: BudgetManageFilterOption[];
  platforms: BudgetManageFilterOption[];
  channels: BudgetManageFilterOption[];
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

// Phase 1- Previous month data for Phase 1
export interface PreviousMonthData {
  report_month: string;
  total_cost: number;
  total_install: number;
  total_cpi: number;
}

// Phase 1, 2 - Pending approval channel item
export interface PendingApprovalChannelItem {
  channel: string;
  plan_cost: number;
  plan_install: number;
  plan_cpi: number;
  last_month_mkt_cost: number; // actual mkt cost last month for this channel
  rationales: string[];
}

// Phase 1, 2 - Pending approval item
export interface PendingApprovalItem {
  id: number;
  report_month: string;
  app_name: string;
  platform: string;
  version: number;
  is_init: boolean;
  // user submit
  created_by: string;
  created_at: string;
  // plan data
  plan_total_cost: number;
  plan_rev: number;
  plan_rev_diff: number;
  plan_total_install: number;
  plan_total_cpi: number;
  plan_channels: PendingApprovalChannelItem[];
  // approval data
  approval_status: string;
  approved_by: string;
  approved_at: string;
  reject_reason: string;
}

// Phase 1, 2 - Approve Response
export interface ApproveResponse {
  success: boolean;
  message: string;
  update_item?: PendingApprovalItem;
}

// Phase 2 - Current Performance Data
export interface MonthChannelOverviewData {
  channel: string;
  run_rate: number;
  init_cost: number;
  actual_cost: number;
  actual_install: number;
  actual_cpi: number;
}

export interface MonthOverviewData {
  report_month: string;
  app_name: string;
  platform: string;
  channels: MonthChannelOverviewData[];
}

// Phase 1 - Last Month Overview Totals
export interface MonthOverviewTotals {
  init_cost: number;
  actual_cost: number;
  actual_install: number;
  actual_cpi: number;
}

// Phase 3 - Tracking channel item (merged data from init, official, and actual)
export interface TrackingChannelItem {
  channel: string; // Marketing channel (facebook/google/3rd/other)
  // Init plan data
  init_cost: number;
  init_install: number;
  init_cpi: number;
  // Official plan data
  official_cost: number;
  official_install: number;
  official_cpi: number;
  // Actual data
  actual_cost: number;
  actual_install: number;
  actual_cpi: number;
  // Rationale
  rationales: string;
}

// Phase 3 - Tracking item (merged data from init, official, and actual)
export interface TrackingChannelItemExtended extends TrackingChannelItem {
  adjust_cost: number;
  adjust_install: number;
  adjust_cpi: number;
  alert: AlertType;
  run_rate_cost: number;
  run_rate_install: number;
}

export interface TrackingItem {
  report_month: string; // Report month in YYYY-MM format
  app_name: string; // Tracker app name
  platform: string; // Platform
  version: number; // Version number (from official or init plan)
  rev_plan_run_rate: number; // Revenue plan run rate
  channels: TrackingChannelItem[]; // Merged channel data from init, official, and actual
  status: string; // Plan status (from official plan, or 'no_plan' if no plan exists)
}

export interface TrackingItemExtended extends Omit<TrackingItem, "channels"> {
  channels: TrackingChannelItemExtended[];
  paltform_total: TrackingTotals;
}

export interface TrackingAppExtended {
  report_month: string; // Report month in YYYY-MM format
  app_name: string; // Tracker app name
  app_items: TrackingItemExtended[];
  app_total: TrackingTotals;
}

// Phase 3 - Tracking Totals
export interface TrackingTotals {
  init_cost: number;
  init_install: number;
  init_cpi: number;
  adjust_cost: number;
  adjust_install: number;
  adjust_cpi: number;
  official_cost: number;
  official_install: number;
  official_cpi: number;
  actual_cost: number;
  actual_install: number;
  actual_cpi: number;
  run_rate_cost: number;
  run_rate_install: number;
}
