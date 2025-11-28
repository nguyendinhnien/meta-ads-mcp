"use client";

import { useEffect, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../../components/budget-filter";
import { RunRateSummaryCards } from "./run-rate-summary-cards";
import { RunRateSummaryTable } from "./run-rate-summary-table";
import { MonthStatisticParams, MonthStatsListResponse, RunRateSummary, RunRateTableRow } from "../types";
import { DateRange } from "react-day-picker";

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
    const [summaryData, setSummaryData] = useState<RunRateSummary | null>(null);
    const [tableData, setTableData] = useState<RunRateTableRow[]>([]);
    const enabledFilters: BudgetFilterType[] = ['month', 'groupBy', 'country', 'gameGroup', 'portal', 'platform'];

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
                    },
                    group_by: filters.groupBy.length > 0 ? filters.groupBy as any : undefined,
                };

                const response = await getSummaryData(params);

                // Aggregate data for summary cards
                const aggregated = response.items.reduce((acc, item) => ({
                    projection: (acc.projection || 0) + (item.projection || 0),
                    actual: (acc.actual || 0) + (item.actual || 0),
                    last_month_actual: (acc.last_month_actual || 0) + (item.last_month_actual || 0),
                    run_rate: 0, // Will be calculated
                    vs_last_month: 0, // Will be calculated
                    forecast: 0, // Will be calculated
                }), { projection: 0, actual: 0, last_month_actual: 0, run_rate: 0, vs_last_month: 0, forecast: 0 });

                // Calculate derived values
                if (aggregated.projection && aggregated.projection > 0) {
                    aggregated.run_rate = (aggregated.actual / aggregated.projection) * 100;
                }
                if (aggregated.last_month_actual && aggregated.last_month_actual > 0) {
                    aggregated.vs_last_month = ((aggregated.actual - aggregated.last_month_actual) / aggregated.last_month_actual) * 100;
                }
                // Simple forecast calculation (can be adjusted based on business logic)
                const daysInMonth = new Date(new Date(filters.month).getFullYear(), new Date(filters.month).getMonth() + 1, 0).getDate();
                const currentDay = new Date().getDate();
                if (currentDay > 0) {
                    aggregated.forecast = (aggregated.actual / currentDay) * daysInMonth;
                }

                setSummaryData(aggregated);

                // Transform API response to table data
                const transformedTableData: RunRateTableRow[] = response.items.map(item => ({
                    country: item.portal, // Using portal as identifier for now
                    portal: item.portal,
                    platform: item.platform,
                    projected: item.projection || 0,
                    actual: item.actual || 0,
                    forecast: item.projection || 0, // Can be calculated based on business logic
                    run_rate: item.run_rate,
                    vs_last_month: item.vs_last_month,
                    last_month_actual: item.last_month_actual || 0,
                }));

                setTableData(transformedTableData);
            } catch (error) {
                console.error("Failed to fetch summary data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [filters, getSummaryData]);

    // Create a dummy date range for the table based on the selected month
    const dateRange: DateRange = {
        from: new Date(filters.month + "-01"),
        to: new Date(new Date(filters.month + "-01").getFullYear(), new Date(filters.month + "-01").getMonth() + 1, 0)
    };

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
                <RunRateSummaryTable data={tableData} dateRange={dateRange} />
            </div>
        </div>
    );
}
