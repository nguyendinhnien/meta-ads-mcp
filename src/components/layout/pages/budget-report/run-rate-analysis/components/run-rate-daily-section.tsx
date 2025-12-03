"use client";

import { format, startOfMonth } from "date-fns";
import { useEffect, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../../components/budget-filter";
import { DayStatisticParams, DayStatsListResponse, RunRateDayItemStats } from "../run-rate-types";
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
    const [dailyData, setDailyData] = useState<RunRateDayItemStats[]>([]);
    const [tableData, setTableData] = useState<RunRateDayItemStats[]>([]);
    const [groupBy, setGroupBy] = useState<string[]>([]);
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

                // Use response items directly for chart data
                setDailyData(response.items);

                // Transform API response to table data
                const transformedTableData: RunRateDayItemStats[] = response.items.map(item => ({
                    report_day: item.report_day,
                    portal: item.portal,
                    platform: item.platform,
                    country: item.country,
                    game_group: item.game_group,
                    actual: item.actual,
                    last_month_actual: item.last_month_actual,
                    vs_last_month: item.vs_last_month * 100, // Convert to percentage
                }));

                setTableData(transformedTableData);
                setGroupBy(response.group_by);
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

            <RunRateDailyTable data={tableData} dateRange={filters.dateRange} groupBy={groupBy} />
        </div>
    );
}
