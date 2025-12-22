"use client";

import { useEffect, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../../components/budget-filter";
import { MonthStatisticParams, MonthStatsListResponse, RunRateMonthItemStats, RunRateMonthSummaryStats } from "../run-rate-types";
import { RunRateSummaryCards } from "./run-rate-summary-cards";
import { RunRateSummaryTable } from "./run-rate-summary-table";

interface RunRateSummarySectionProps {
    getSummaryData: (params: MonthStatisticParams) => Promise<MonthStatsListResponse>;
    filterOptions: BudgetFilterOptions;
}

export function RunRateSummarySection({
    getSummaryData,
    filterOptions
}: RunRateSummarySectionProps) {
    const [filters, setFilters] = useState<BudgetFilterState>(createDefaultFilters);
    const [showFilters, setShowFilters] = useState(true);
    const [loading, setLoading] = useState(false);
    const [summaryData, setSummaryData] = useState<RunRateMonthSummaryStats & { forecast: number } | null>(null);
    const [tableData, setTableData] = useState<RunRateMonthItemStats[]>([]);
    const [groupBy, setGroupBy] = useState<string[]>([]);
    const enabledFilters: BudgetFilterType[] = ['month', 'groupBy', 'country', 'gameGroup', 'portal', 'platform', 'channel'];

    const handleFiltersChange = (newFilters: BudgetFilterState) => {
        setFilters(newFilters);
    };

    // Fetch data when filters change
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const params: MonthStatisticParams = {
                    report_month: filters.month,
                    filters: {
                        country: filters.country.length > 0 ? filters.country : undefined,
                        game_group: filters.gameGroup.length > 0 ? filters.gameGroup : undefined,
                        portal: filters.portal.length > 0 ? filters.portal : undefined,
                        platform: filters.platform.length > 0 ? filters.platform : undefined,
                        channel: filters.channel.length > 0 ? filters.channel : undefined,
                    },
                    group_by: filters.groupBy.length > 0 ? filters.groupBy as any : undefined,
                };

                const response = await getSummaryData(params);

                // Use summary from API response
                const summary = response.summary;

                // Calculate forecast for summary
                const [year, month] = filters.month.split('-').map(Number);
                const daysInMonth = new Date(year, month, 0).getDate();
                const currentDay = new Date().getDate();
                const forecast = currentDay > 0 ? (summary.actual / currentDay) * daysInMonth : 0;

                // Convert percentages from API (decimal) to display format (percentage)
                const summaryWithForecast = {
                    ...summary,
                    forecast,
                    run_rate: summary.run_rate,
                    vs_last_month: summary.vs_last_month,
                };

                setSummaryData(summaryWithForecast);

                // Transform API response to table data
                const transformedTableData: RunRateMonthItemStats[] = response.items.map(item => {
                    return {
                        country: item.country,
                        game_group: item.game_group,
                        portal: item.portal,
                        platform: item.platform,
                        channel: item.channel,
                        report_month: item.report_month,
                        projection: item.projection,
                        actual: item.actual,
                        last_month_actual: item.last_month_actual,
                        run_rate: item.run_rate,
                        vs_last_month: item.vs_last_month,
                    };
                });

                setTableData(transformedTableData);
                setGroupBy(response.group_by);
            } catch (error) {
                console.error("Failed to fetch summary data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [filters, getSummaryData]);

    if (loading) {
        return <div className="p-6">Loading summary data...</div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold mb-2">Summary Filters</h2>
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

            {summaryData && <RunRateSummaryCards data={summaryData} month={filters.month} />}

            <div className="mt-6">
                <h3 className="text-lg font-semibold mb-4">Summary Data</h3>
                <RunRateSummaryTable data={tableData} groupBy={groupBy} month={filters.month} />
            </div>
        </div>
    );
}
