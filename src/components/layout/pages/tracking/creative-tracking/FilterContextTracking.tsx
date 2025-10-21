"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { subDays } from "date-fns";

export type DateRangeValue = { from?: Date; to?: Date };

export type Platform = "all" | "ios" | "android";
type CreativeFilters = {
    date: { from?: Date; to?: Date };
    gameId: string;
    platform: Platform;
    campaignNamesContains: string[];
    adsetNamesContains: string[];
    adNamesContains: string[];
};

const toPlatform = (sp: URLSearchParams): Platform => {
    const p = (sp.get("platform") || "all").toLowerCase();
    return (["all", "ios", "android"] as const).includes(p as Platform)
        ? (p as Platform)
        : "all";
};

const toArrayParam = (sp: URLSearchParams, key: string): string[] => {
    const many = sp.getAll(key);
    if (many.length) {
        return many
            .flatMap(v => v.split(","))
            .map(s => s.trim())
            .filter(Boolean);
    }
    const single = sp.get(key);
    return single
        ? single.split(",").map(s => s.trim()).filter(Boolean)
        : [];
};

type Ctx = {
    filters: CreativeFilters;
    setFilters: React.Dispatch<React.SetStateAction<CreativeFilters>>;
    updateFilters: (next: Partial<CreativeFilters>) => void;
    resetFilters: () => void;
};

const FilterCreativeTrackingContext = createContext<Ctx | undefined>(undefined);

const toDate = (v: unknown): Date | undefined =>
    v instanceof Date ? v : typeof v === "string" ? new Date(v) : undefined;

export function FilterCreativeTrackingProvider({ children }: { children: React.ReactNode }) {
    const searchParams = useSearchParams();

    const defaults: CreativeFilters = useMemo(
        () => ({
            date: { from: subDays(new Date(), 30), to: new Date() },
            gameId: searchParams.get("gameId") || "",
            platform: toPlatform(searchParams),
            campaignNamesContains: toArrayParam(searchParams, "campaignNamesContains"),
            adsetNamesContains: toArrayParam(searchParams, "adsetNamesContains"),
            adNamesContains: toArrayParam(searchParams, "adNamesContains"),
        }),
        [searchParams]
    );

    const [filters, setFilters] = useState<CreativeFilters>(() => defaults);

    const updateFilters = (next: Partial<CreativeFilters>) =>
        setFilters((prev) => ({
            ...prev,
            ...next,
            // keep date object shape valid if passed as strings
            date: next.date
                ? { from: toDate(next.date.from), to: toDate(next.date.to) }
                : prev.date,
        }));

    const resetFilters = () => setFilters(defaults);

    // Keep filters in sync when URL query changes
    useEffect(() => {
        const s = new URLSearchParams(searchParams.toString());
        const next: Partial<CreativeFilters> = {};

        if (s.has("gameId")) next.gameId = s.get("gameId") || "";
        if (s.has("platform")) next.platform = toPlatform(s);

        if (s.has("campaignNamesContains"))
            next.campaignNamesContains = toArrayParam(s, "campaignNamesContains");
        if (s.has("adsetNamesContains"))
            next.adsetNamesContains = toArrayParam(s, "adsetNamesContains");
        if (s.has("adNamesContains"))
            next.adNamesContains = toArrayParam(s, "adNamesContains");

        if (Object.keys(next).length) updateFilters(next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams.toString()]);

    const value: Ctx = useMemo(
        () => ({ filters, setFilters, updateFilters, resetFilters }),
        [filters]
    );

    return (
        <FilterCreativeTrackingContext.Provider value={value}>
            {children}
        </FilterCreativeTrackingContext.Provider>
    );
}

export function useFilterTrackingCreative() {
    const ctx = useContext(FilterCreativeTrackingContext);
    if (!ctx) {
        throw new Error("useFilterTrackingCreative must be used within a FilterCreativeTrackingProvider");
    }
    return ctx;
}
