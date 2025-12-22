// API Request Types
export type RunRateFilters = {
  country?: string[];
  game_group?: string[];
  portal?: string[];
  platform?: string[];
  channel?: string[];
};
export type MonthStatisticParams = {
  report_month: string; // YYYY-MM format
  filters?: RunRateFilters;
  group_by?: ("country" | "game_group" | "portal" | "platform" | "channel")[];
};

export type DayStatisticParams = {
  from_date: string; // YYYY-MM-DD format
  to_date: string; // YYYY-MM-DD format
  filters?: RunRateFilters;
  group_by?: ("country" | "game_group" | "portal" | "platform" | "channel")[];
};

// API Response Types
export type RunRateMonthSummaryStats = {
  projection: number;
  actual: number;
  last_month_actual: number;
  run_rate: number;
  vs_last_month: number;
};

export type RunRateMonthItemStats = {
  report_month: string;
  country?: string;
  game_group?: string;
  portal?: string;
  platform?: string;
  channel?: string;
  projection: number | null;
  actual: number | null;
  last_month_actual: number | null;
  run_rate: number;
  vs_last_month: number;
};

export type MonthStatsListResponse = {
  group_by: string[];
  summary: RunRateMonthSummaryStats;
  items: RunRateMonthItemStats[];
};

export type RunRateDayItemStats = {
  report_day: string;
  portal?: string;
  platform?: string;
  country?: string;
  game_group?: string;
  channel?: string;
  actual: number | null;
  last_month_actual: number | null;
  last_period_actual: number | null;
  vs_last_month: number;
  vs_last_period: number;
};

export type DayStatsListResponse = {
  group_by: string[];
  items: RunRateDayItemStats[];
  aggregated: RunRateDayItemStats[];
};
