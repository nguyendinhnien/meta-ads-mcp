"use client";

import { format, startOfMonth } from "date-fns";
import { useEffect, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../../components/budget-filter";
import { DayStatisticParams, DayStatsListResponse, RunRateDailyData, RunRateTableRow } from "../types";
import { RunRateDailyChart } from "./run-rate-daily-chart";
import { RunRateDailyTable } from "./run-rate-daily-table";

interface RunRateDailySectionProps {
    getDailyData: (params: DayStatisticParams) => Promise<DayStatsListResponse>;
    filterOptions: BudgetFilterOptions;
}

export function RunRateDailySection({
    getDailyData,
    filterOptions
}: RunRateDailySectionProps) {
    const [filters, setFilters] = useState<BudgetFilterState>(() => createDefaultFilters({
        dateRange: {
            from: startOfMonth(new Date()),
            to: new Date()
        }
    }));
    const [showFilters, setShowFilters] = useState(true);
    const [loading, setLoading] = useState(false);
    const [dailyData, setDailyData] = useState<RunRateDailyData[]>([]);
    const [tableData, setTableData] = useState<RunRateTableRow[]>([]);
    const enabledFilters: BudgetFilterType[] = ['dateRange', 'groupBy', 'country', 'gameGroup', 'portal', 'platform'];

    const handleFiltersChange = (newFilters: BudgetFilterState) => {
        setFilters(newFilters);
    };

    // Fetch data when filters change
    useEffect(() => {
        const fetchData = async () => {
            if (!filters.dateRange?.from || !filters.dateRange?.to) {
                return;
            }

            setLoading(true);
            try {
                const params: DayStatisticParams = {
                    from_date: format(filters.dateRange.from, 'yyyy-MM-dd'),
                    to_date: format(filters.dateRange.to, 'yyyy-MM-dd'),
                    filters: {
                        country: filters.country.length > 0 ? filters.country : undefined,
                        game_group: filters.gameGroup.length > 0 ? filters.gameGroup : undefined,
                        portal: filters.portal.length > 0 ? filters.portal : undefined,
                        platform: filters.platform.length > 0 ? filters.platform : undefined,
                    },
                    group_by: filters.groupBy.length > 0 ? filters.groupBy as any : undefined,
                };

                const response = await getDailyData(params);

                // Transform API response to chart data
                const transformedDailyData: RunRateDailyData[] = response.items.map(item => ({
                    day: item.report_day,
                    actual: item.actual || 0,
                    last_month_actual: item.last_month_actual,
                    run_rate: 0, // Not provided by API for daily data
                }));

                setDailyData(transformedDailyData);

                // For table, we can aggregate by portal/platform if needed
                // For now, just transform the daily data to table format
                const transformedTableData: RunRateTableRow[] = response.items.map(item => ({
                    portal: item.portal,
                    platform: item.platform,
                    projected: 0, // Not available in daily data
                    actual: item.actual || 0,
                    forecast: 0, // Not available in daily data
                    run_rate: 0, // Not available in daily data
                    vs_last_month: item.last_month_actual
                        ? ((item.actual || 0) - item.last_month_actual) / item.last_month_actual * 100
                        : 0,
                    last_month_actual: item.last_month_actual || 0,
                }));

                setTableData(transformedTableData);
            } catch (error) {
                console.error("Failed to fetch daily data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [filters, getDailyData]);

    if (loading) {
        return <div className="p-6">Loading daily data...</div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold mb-2">Chart & Table Filters</h2>
                <BudgetFilterGroup
                    filters={filters}
                    onFiltersChange={handleFiltersChange}
                    enabledFilters={enabledFilters}
                    filterOptions={filterOptions}
                    isVisible={showFilters}
                    onToggleVisibility={() => setShowFilters(!showFilters)}
                    className="mb-6"
                />
            </div>

            <RunRateDailyChart data={dailyData} dateRange={filters.dateRange} />

            <RunRateDailyTable data={tableData} dateRange={filters.dateRange} />
        </div>
    );
}
