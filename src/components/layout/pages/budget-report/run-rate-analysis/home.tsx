"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { capitalizeFirstLetter } from "@/lib/utils";
import { format, subYears } from "date-fns";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BudgetMetadata } from "../budget-projection/types-budget-report";
import { BudgetFilterOptions } from "../components/budget-filter";
import { useApiBudgetReport } from "../hooks/use-api-budget-report";
import { useRunRateAnalysis } from "../hooks/use-run-rate-analysis";
import { RunRateDailySection } from "./components/run-rate-daily-section";
import { RunRateSummarySection } from "./components/run-rate-summary-section";

export function RunRateAnalysisSection() {
    const { getSummaryData, getDailyData } = useRunRateAnalysis();
    const { getMetadata } = useApiBudgetReport();
    const [metadata, setMetadata] = useState<BudgetMetadata>({
        countries: [],
        game_groups: [],
        portals: [],
        platforms: [],
        mkt_fields: {}
    });

    const fetchMetadata = useCallback(async () => {
        try {
            const meta = await getMetadata();
            setMetadata(meta);
        } catch (error) {
            console.error("Failed to fetch metadata:", error);
        }
    }, [getMetadata]);

    // Fetch metadata on mount
    useEffect(() => {
        console.info("Fetching metadata...");
        fetchMetadata();
    }, [fetchMetadata]);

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
        countryOptions: metadata?.countries.map((country: string) => ({
            value: country,
            label: country
        })),
        gameGroupOptions: metadata?.game_groups.map((game_group: string) => ({
            value: game_group,
            label: capitalizeFirstLetter(game_group)
        })),
        portalOptions: metadata?.portals.map((portal: string) => ({
            value: portal,
            label: portal
        })),
        platformOptions: [
            { value: "IOS", label: "iOS" },
            { value: "AND", label: "Android" },
            { value: "WEB", label: "Web" },
        ],
        monthOptions,
        channelOptions: Object.entries(metadata.mkt_fields).map(([key, label]) => ({
            value: key,
            label: label
        }))
    };

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Run Rate Analysis</h1>
            </div>

            <Tabs defaultValue="summary" className="w-full">
                <TabsList>
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="daily">Daily</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="mt-6">
                    <RunRateSummarySection
                        getSummaryData={getSummaryData}
                        filterOptions={filterOptions}
                    />
                </TabsContent>

                <TabsContent value="daily" className="mt-6">
                    <RunRateDailySection
                        getDailyData={getDailyData}
                        filterOptions={filterOptions}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
