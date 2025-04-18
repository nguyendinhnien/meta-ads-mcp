"use client"
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { useKeys } from "@/providers/keys-provider";
import { FormFilter } from "./form-filter";
import { ChartFilter } from "./chart-filter";
import { FilterTrackingProvider } from "./FilterContextTracking";

export const TrackingSection = () => {
    return (<Suspense>
        <FilterTrackingProvider>
            <MainComponent />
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
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}></div>
                    <div>
                        {/* Form Filter Component */}
                        <FormFilter />
                    </div>
                    <div>
                        {/* Chart Filter Component */}
                        <ChartFilter />
                    </div>
                </>
            )
            }
        </>
    );
}