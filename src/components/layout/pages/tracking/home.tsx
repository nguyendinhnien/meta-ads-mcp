"use client"

import { Suspense } from "react";
import { Header } from "./header";
import { useKeys } from "@/providers/keys-provider";
import { FormFilter } from "./form-filter";
import { ChartFilter } from "./chart-filter";
import { FilterTrackingProvider } from "./FilterContextTracking";
import { ChartProvider } from "./ChartContext";

export const TrackingSection = () => {
    return (
        <Suspense>
            <FilterTrackingProvider>
                <ChartProvider>
                    <MainComponent />
                </ChartProvider>
            </FilterTrackingProvider>
        </Suspense>
    );
};

function MainComponent() {
    const { keys } = useKeys();
    const workspace = keys.workspace;
    const isLoading = false;

    return (
        <>
            {isLoading ? (
                <></>
            ) : (
                <>
                    <Header />
                        <div>
                            <FormFilter />
                        </div>
                        <div>
                            <ChartFilter />
                        </div>
                        <div>
                            <ChartFilter />
                        </div>
                        <div>
                            <ChartFilter />
                        </div>
                </>
            )}
        </>
    );
}