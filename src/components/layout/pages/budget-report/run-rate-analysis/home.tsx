"use client"

import { Suspense } from "react";

export const RunRateAnalysisSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

function MainComponent() {
    return (
        <div className="p-6">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Run Rate Analysis</h1>
                <p className="text-muted-foreground mt-2">
                    This page will contain run rate analysis features and metrics.
                </p>
            </div>
            <div className="border border-dashed rounded-lg p-8 text-center">
                <p className="text-muted-foreground">
                    Run Rate Analysis implementation coming soon...
                </p>
            </div>
        </div>
    );
}
