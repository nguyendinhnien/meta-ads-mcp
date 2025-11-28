export type RunRateSummary = {
    projection: number;
    actual: number;
    forecast: number;
    run_rate: number;
    vs_last_month: number;
};

export type DailyStatisticItem = {
    portal?: string;
    platform?: string;
    country?: string;
    game_group?: string;
    report_day: string;
    actual: number;
    last_month_actual: number | null;
};

export type RunRateDailyData = {
    day: string;
    actual: number;
    last_month_actual: number | null;
    run_rate: number; // Keeping for backward compatibility if needed, but we focus on last_month_actual
};

export type RunRateTableRow = {
    country?: string;
    game_group?: string;
    portal?: string;
    platform?: string;
    projected: number;
    actual: number;
    forecast: number;
    run_rate: number;
    vs_last_month: number;
    last_month_actual: number;
};

export type RunRateResponse = {
    summary: RunRateSummary;
    daily_data: RunRateDailyData[];
    table_data: RunRateTableRow[];
};

// API Request/Response Types
export type RunRateFilters = {
    country?: string[];
    game_group?: string[];
    portal?: string[];
    platform?: string[];
};

export type MonthStatisticParams = {
    report_month: string; // YYYY-MM format
    filters?: RunRateFilters;
    group_by?: ('country' | 'game_group' | 'portal' | 'platform')[];
};

export type DayStatisticParams = {
    from_date: string; // YYYY-MM-DD format
    to_date: string; // YYYY-MM-DD format
    filters?: RunRateFilters;
    group_by?: ('country' | 'game_group' | 'portal' | 'platform')[];
};

// API Response Types (matching backend schema)
export type MonthStatsResponse = {
    portal: string;
    platform: string;
    report_month: string;
    projection: number | null;
    actual: number | null;
    last_month_actual: number | null;
    run_rate: number;
    vs_last_month: number;
};

export type DayStatsResponse = {
    portal: string;
    platform: string;
    report_day: string;
    actual: number | null;
    last_month_actual: number | null;
};

export type MonthStatsListResponse = {
    group_by: string[];
    items: MonthStatsResponse[];
};

export type DayStatsListResponse = {
    group_by: string[];
    items: DayStatsResponse[];
};
