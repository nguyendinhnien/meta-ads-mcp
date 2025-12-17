"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { capitalizeFirstLetter } from "@/lib/utils";
import { format, subYears } from "date-fns";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import { useKeys } from "@/providers/keys-provider";
import { BudgetMetadata } from "../budget-projection/budget-projection-types";
import { BUDGET_REPORT_MANAGER_WORKSPACE_CODE, BUDGET_REPORT_STATISTICS_ROLE } from "../budget-report-constants";
import { getAllUniqueMktFields } from "../budget-report-utils";
import { BudgetFilterOptions } from "../components/budget-filter";
import { useApiBudgetReport } from "../hooks/use-api-budget-report";
import { useRunRateAnalysis } from "../hooks/use-run-rate-analysis";
import { RunRateDailySection } from "./components/run-rate-daily-section";
import { RunRateSummarySection } from "./components/run-rate-summary-section";


export const RunRateAnalysisSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

function MainComponent() {
    const { keys } = useKeys();
    const { getSummaryData, getDailyData } = useRunRateAnalysis();
    const { getMetadata } = useApiBudgetReport();

    // Permission check: Only approverL2 can access this page
    const userInfo = keys?.userInfo;
    //const allCountries = keys?.countries ?? [];
    const role = userInfo?.workspaces?.find((w) => w.workspaceCode === BUDGET_REPORT_MANAGER_WORKSPACE_CODE)?.role ?? "";
    const hasPermission = BUDGET_REPORT_STATISTICS_ROLE.includes(role);

    const [metadata, setMetadata] = useState<BudgetMetadata>({
        countries: [],
        game_groups: [],
        portals: [],
        platforms: [],
        mkt_fields: {},
        versions: []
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
            //{ value: "channel", label: "Channel" },
        ],
        countryOptions: metadata?.countries.map((country: string) => ({
            value: country,
            label: country
        })),
        // countryOptions: metadata?.countries.map((country: string) => {
        //     const countryObj = allCountries.find((c) => c.code.toLowerCase() === country.toLowerCase());
        //     return {
        //         value: country,
        //         label: (countryObj)
        //             ? `${countryObj.code.toUpperCase()} - ${countryObj.name}`
        //             : country
        //     };
        // }),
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
        ],
        monthOptions,
        channelOptions: Object.entries(getAllUniqueMktFields(metadata)).map(([key, label]) => ({
            value: key,
            label: label
        }))
    };


    if (!hasPermission) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 space-y-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold">You do not have permission to access this page.</h1>
                </div>
            </div>
        );
    }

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
