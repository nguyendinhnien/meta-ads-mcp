"use client";

import { Suspense, useState, useMemo } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, createDefaultFilters } from "../components/budget-filter";
import { RunRateSummaryCards } from "./components/run-rate-summary-cards";
import { RunRateChart } from "./components/run-rate-chart";
import { RunRateTable } from "./components/run-rate-table";
import { useRunRateAnalysis } from "./hooks/use-run-rate-analysis";
import { format, subYears } from "date-fns";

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
    const [filters, setFilters] = useState<BudgetFilterState>(createDefaultFilters);

    const handleFiltersChange = (newFilters: BudgetFilterState) => {
        setFilters(newFilters);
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
            { value: "channel", label: "Channel" }, // Added Channel based on image
        ],
        countryOptions: [
            { value: "VN", label: "Vietnam" },
            { value: "TH", label: "Thailand" },
            { value: "ID", label: "Indonesia" },
            { value: "PH", label: "Philippines" },
        ], // Mock options
        gameGroupOptions: [
            { value: "casino", label: "Casino" },
            { value: "slots", label: "Slots" },
            { value: "poker", label: "Poker" },
            { value: "bingo", label: "Bingo" },
        ], // Mock options
        portalOptions: [
            { value: "dragon", label: "Portal Dragon" },
            { value: "phoenix", label: "Portal Phoenix" },
        ], // Mock options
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

    const enabledFilters: BudgetFilterType[] = ['month', 'groupBy', 'country', 'gameGroup', 'portal', 'platform', 'channel'];

    if (loading || !data) {
        return <div className="p-6">Loading...</div>;
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Run Rate Analysis</h1>
                {/* Top right controls could go here if needed, e.g. Gross/Net toggle */}
            </div>

            <BudgetFilterGroup
                filters={filters}
                onFiltersChange={handleFiltersChange}
                enabledFilters={enabledFilters}
                filterOptions={filterOptions}
                isVisible={showFilters}
                onToggleVisibility={() => setShowFilters(!showFilters)}
                className="mb-6"
            />

            <RunRateSummaryCards data={data.summary} />

            <RunRateChart data={data.daily_data} />

            <RunRateTable data={data.table_data} />
        </div>
    );
}
