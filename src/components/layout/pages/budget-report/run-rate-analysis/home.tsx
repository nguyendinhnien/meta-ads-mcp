"use client";

import { format, subYears } from "date-fns";
import { Suspense, useMemo, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../components/budget-filter";
import { RunRateChart } from "./components/run-rate-chart";
import { RunRateSummaryCards } from "./components/run-rate-summary-cards";
import { RunRateTable } from "./components/run-rate-table";
import { useRunRateAnalysis } from "./hooks/use-run-rate-analysis";

export const RunRateAnalysisSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

function MainComponent() {
    const { data, loading } = useRunRateAnalysis();
    const [showFilters, setShowFilters] = useState(true);

    // Separate filter states
    const [summaryFilters, setSummaryFilters] = useState<BudgetFilterState>(createDefaultFilters);
    const [chartTableFilters, setChartTableFilters] = useState<BudgetFilterState>(createDefaultFilters);

    const handleSummaryFiltersChange = (newFilters: BudgetFilterState) => {
        setSummaryFilters(newFilters);
    };

    const handleChartTableFiltersChange = (newFilters: BudgetFilterState) => {
        setChartTableFilters(newFilters);
    };

    // Generate month options (reused logic from budget-projection)
    const monthOptions = useMemo(() => {
        const options: Array<{ value: string; label: string }> = [];
        const currentDate = new Date();
        const twoYearsAgo = subYears(currentDate, 2);
        let date = new Date(twoYearsAgo.getFullYear(), twoYearsAgo.getMonth(), 1);
        const endDate = currentDate;
        while (date <= endDate) {
            const value = format(date, 'yyyy-MM');
            const label = format(date, 'MM/yyyy');
            options.push({ value, label });
            date = new Date(date.getFullYear(), date.getMonth() + 1, 1);
        }
        return options.reverse();
    }, []);

    const filterOptions: BudgetFilterOptions = {
        groupByOptions: [
            { value: "country", label: "Country" },
            { value: "game_group", label: "Game Group" },
            { value: "portal", label: "Portal" },
            { value: "platform", label: "Platform" },
            { value: "channel", label: "Channel" },
        ],
        countryOptions: [
            { value: "VN", label: "Vietnam" },
            { value: "TH", label: "Thailand" },
            { value: "ID", label: "Indonesia" },
            { value: "PH", label: "Philippines" },
        ],
        gameGroupOptions: [
            { value: "casino", label: "Casino" },
            { value: "slots", label: "Slots" },
            { value: "poker", label: "Poker" },
            { value: "bingo", label: "Bingo" },
        ],
        portalOptions: [
            { value: "dragon", label: "Portal Dragon" },
            { value: "phoenix", label: "Portal Phoenix" },
        ],
        platformOptions: [
            { value: "IOS", label: "iOS" },
            { value: "AND", label: "Android" },
            { value: "WEB", label: "Web" },
        ],
        monthOptions,
        channelOptions: [
            { value: "all", label: "All" }
        ]
    };

    const summaryEnabledFilters: BudgetFilterType[] = ['month', 'groupBy', 'country', 'gameGroup', 'portal', 'platform',];
    const chartTableEnabledFilters: BudgetFilterType[] = ['dateRange', 'groupBy', 'country', 'gameGroup', 'portal', 'platform', 'channel'];

    if (loading || !data) {
        return <div className="p-6">Loading...</div>;
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Run Rate Analysis</h1>
            </div>

            {/* Summary Filter Group */}
            <div>
                <h2 className="text-lg font-semibold mb-2">Summary Filters</h2>
                <BudgetFilterGroup
                    filters={summaryFilters}
                    onFiltersChange={handleSummaryFiltersChange}
                    enabledFilters={summaryEnabledFilters}
                    filterOptions={filterOptions}
                    isVisible={showFilters}
                    onToggleVisibility={() => setShowFilters(!showFilters)}
                    className="mb-6"
                />
            </div>

            <RunRateSummaryCards data={data.summary} month={summaryFilters.month} />

            {/* Chart/Table Filter Group */}
            <div>
                <h2 className="text-lg font-semibold mb-2">Chart & Table Filters</h2>
                <BudgetFilterGroup
                    filters={chartTableFilters}
                    onFiltersChange={handleChartTableFiltersChange}
                    enabledFilters={chartTableEnabledFilters}
                    filterOptions={filterOptions}
                    isVisible={showFilters}
                    onToggleVisibility={() => setShowFilters(!showFilters)}
                    className="mb-6"
                />
            </div>

            <RunRateChart data={data.daily_data} dateRange={chartTableFilters.dateRange} />

            <RunRateTable data={data.table_data} dateRange={chartTableFilters.dateRange} />
        </div>
    );
}
