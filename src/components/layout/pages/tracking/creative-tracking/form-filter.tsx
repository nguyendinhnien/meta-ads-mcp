"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { DateRange } from "react-day-picker";
import { GameSelector } from "@/components/custom/game-selector";
import { TagInput } from "@/components/ui/tag-input";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { useFilterTrackingCreative, type Platform } from "./FilterContextTracking";
import { subDays } from "date-fns";

export type FilterApplyPayload = {
    date?: DateRange;
    platform: Platform;
    campaignNamesContains: string[];
    adsetNamesContains: string[];
    adNamesContains: string[];
    gameId: string;
};

interface CreativeTrackingFilterProps {
    date?: DateRange;
    onDateChange: (date?: DateRange) => void;
    onFilter: (payload: FilterApplyPayload) => void; // <— changed: pass payload up
}

export default function CreativeTrackingFilter({
    onDateChange,
    onFilter,
}: CreativeTrackingFilterProps) {
    const { keys } = useKeys();
    const games = keys?.games ?? [];

    const searchParams = useSearchParams();
    const gameIdFromUrl = searchParams.get("gameId") ?? "";

    const { filters, updateFilters } = useFilterTrackingCreative();

    const toDate = (d: unknown): Date | undefined =>
        d instanceof Date ? d : typeof d === "string" ? new Date(d) : undefined;

    const asPlatform = (v: string): Platform =>
        (["all", "ios", "android"] as const).includes(v as Platform)
            ? (v as Platform)
            : "all";

    // local UI state
    const [gameIdSelected, setGameIdSelected] = useState<string>(
        gameIdFromUrl || filters?.gameId || ""
    );

    const [platformState, setPlatformState] = useState<Platform>(
        filters?.platform ?? "all"
    );

    const [campaignNamesContains, setCampaignNamesContains] = useState<string[]>(
        Array.isArray(filters?.campaignNamesContains) ? filters.campaignNamesContains : []
    );
    const [adsetNamesContains, setAdsetNamesContains] = useState<string[]>(
        Array.isArray(filters?.adsetNamesContains) ? filters.adsetNamesContains : []
    );
    const [adNamesContains, setAdNamesContains] = useState<string[]>(
        Array.isArray(filters?.adNamesContains) ? filters.adNamesContains : []
    );

    // default: last 30 days → today
    const initialDate = useMemo<DateRange>(
        () => ({
            from: toDate(filters?.date?.from) ?? subDays(new Date(), 30),
            to: toDate(filters?.date?.to) ?? new Date(),
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );
    const [date, setDate] = useState<DateRange | undefined>(initialDate);

    // syncs
    useEffect(() => {
        if (filters?.platform && filters.platform !== platformState) {
            setPlatformState(filters.platform);
        }
    }, [filters?.platform, platformState]);

    useEffect(() => {
        const next: DateRange = {
            from: toDate(filters?.date?.from),
            to: toDate(filters?.date?.to),
        };
        const changed =
            (!!next.from && next.from.getTime() !== (date?.from ? date.from.getTime() : 0)) ||
            (!!next.to && next.to.getTime() !== (date?.to ? date.to.getTime() : 0));
        if (changed) setDate(prev => ({ ...prev, ...next }));
    }, [filters?.date?.from, filters?.date?.to, date?.from, date?.to]);

    useEffect(() => {
        if (gameIdFromUrl && gameIdFromUrl !== gameIdSelected) {
            setGameIdSelected(gameIdFromUrl);
            updateFilters({ gameId: gameIdFromUrl });
        }
    }, [gameIdFromUrl, gameIdSelected, updateFilters]);

    // handlers
    const handleChangeGame = (gameId: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("gameId", gameId);
        window.history.pushState({}, "", url.toString());
        setGameIdSelected(gameId);
        updateFilters({ gameId });
    };

    const handlePlatformChange = (value: string) => {
        const p = asPlatform(value);
        setPlatformState(p);
        updateFilters({ platform: p });
    };

    const handleDateChange = (range?: DateRange) => {
        setDate(range);
        updateFilters({ date: range });
        onDateChange?.(range);
    };

    const handleApply = () => {
        // keep context in sync (optional if you only use payload)
        updateFilters({
            campaignNamesContains: campaignNamesContains.length ? campaignNamesContains : undefined,
            adsetNamesContains: adsetNamesContains.length ? adsetNamesContains : undefined,
            adNamesContains: adNamesContains.length ? adNamesContains : undefined,
            platform: platformState,
            date,
            gameId: gameIdSelected,
        });

        // trigger parent fetch with the CURRENT UI values
        onFilter({
            date,
            platform: platformState,
            campaignNamesContains,
            adsetNamesContains,
            adNamesContains,
            gameId: gameIdSelected,
        });
    };

    return (
        <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
            <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                <div className="flex flex-wrap gap-4">
                    {/* Game */}
                    <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                            Game
                        </label>
                        <GameSelector
                            games={games}
                            handleChangeGame={handleChangeGame}
                            defaultGameId={gameIdSelected}
                        />
                    </div>

                    {/* Campaign tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px]">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                            Search Campaigns
                        </label>
                        <TagInput
                            value={campaignNamesContains}
                            onChange={setCampaignNamesContains}
                            placeholder="Campaign name contains..."
                            className="w-full"
                        />
                    </div>

                    {/* Adset tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px]">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                            Search Adsets
                        </label>
                        <TagInput
                            value={adsetNamesContains}
                            onChange={setAdsetNamesContains}
                            placeholder="Adsets name contains..."
                            className="w-full"
                        />
                    </div>

                    {/* Ad tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px]">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                            Search Ads
                        </label>
                        <TagInput
                            value={adNamesContains}
                            onChange={setAdNamesContains}
                            placeholder="Ads name contains..."
                            className="w-full"
                        />
                    </div>

                    {/* Platform */}
                    <div>
                        <label className="text-sm font-medium text-gray-700">Platform</label>
                        <Select value={platformState} onValueChange={handlePlatformChange}>
                            <SelectTrigger className="bg-white border-gray-200 text-gray-900">
                                <SelectValue placeholder="Select platform" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All</SelectItem>
                                <SelectItem value="ios">iOS</SelectItem>
                                <SelectItem value="android">Android</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Date range */}
                    <div>
                        <label className="text-sm font-medium text-gray-700">Time range</label>
                        <DatePickerWithRange
                            dateDefault={date}
                            handleDate={handleDateChange}
                        />
                    </div>

                    {/* Apply */}
                    <div className="flex flex-col min-w-[120px] justify-center">
                        <Button
                            onClick={handleApply}
                            className="bg-[#4A4AFF] hover:bg-[#3A3AFF] text-white w-full"
                        >
                            Apply
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
