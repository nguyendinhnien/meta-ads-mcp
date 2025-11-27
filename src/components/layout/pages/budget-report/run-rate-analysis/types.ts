export type RunRateSummary = {
    projection: number;
    actual: number;
    forecast: number;
    run_rate: number;
    vs_last_month: number;
};

export type RunRateDailyData = {
    day: number;
    actual: number;
    run_rate: number;
};

export type RunRateTableRow = {
    country: string;
    game_group: string;
    portal: string;
    platform: string;
    projected: number;
    actual: number;
    forecast: number;
    run_rate: number;
    vs_last_month: number;
};

export type RunRateResponse = {
    summary: RunRateSummary;
    daily_data: RunRateDailyData[];
    table_data: RunRateTableRow[];
};
