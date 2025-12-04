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
import { MultipleStringInput } from "@/components/custom/campaign-rules/filter-selector";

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

    const userInfo = keys.userInfo;
    const workspace = keys.workspace;
    const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];
    const filteredGames = useMemo(() => {
        if (
            Array.isArray(games) &&
            Array.isArray(workspace?.manageGames) &&
            Array.isArray(userManageGames)
        ) {
            return games.filter(
                (game: any) =>
                    workspace.manageGames.includes(game.appNameID) &&
                    userManageGames.includes(game.appNameID)
            );
        }
        return [];
    }, [games, workspace?.manageGames, userManageGames]);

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
                <div className="flex flex-wrap gap-4 justify-start">
                    {/* Game */}
                    <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-200 pb-[3px]">
                            Game
                        </label>
                        <div className="flex flex-col h-11">
                            <GameSelector
                                games={filteredGames}
                                handleChangeGame={handleChangeGame}
                                defaultGameId={gameIdSelected}
                            />
                        </div>
                    </div>

                    {/* Campaign tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px] h-11">
                        <MultipleStringInput
                            filterLabel="Search Campaigns"
                            placeholder="Campaign name contains..."
                            value={campaignNamesContains as string[]}
                            onChange={(value) => setCampaignNamesContains(value as string[])}
                        />
                    </div>

                    {/* Adset tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px] h-11">
                        <MultipleStringInput
                            filterLabel="Search Adsets"
                            placeholder="Adsets name contains..."
                            value={adsetNamesContains as string[]}
                            onChange={(value) => setAdsetNamesContains(value as string[])}
                        />
                    </div>

                    {/* Ad tags */}
                    <div className="flex flex-col min-w-[120px] md:max-w-[300px] h-11">
                        <MultipleStringInput
                            filterLabel="Search Ads"
                            placeholder="Ads name contains..."
                            value={adNamesContains as string[]}
                            onChange={(value) => setAdNamesContains(value as string[])}
                        />
                    </div>

                    {/* Platform */}
                    <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700 pb-[3px]">Platform</label>
                        <Select value={platformState} onValueChange={handlePlatformChange}>
                            <SelectTrigger className="bg-white border-gray-200 text-gray-900 h-11">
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
                    <div className="flex flex-col">
                        <label className="text-sm font-medium text-gray-700 pb-[3px]">Time Range</label>
                        <DatePickerWithRange
                            className="h-11"
                            dateDefault={date}
                            handleDate={handleDateChange}
                        />
                    </div>

                    {/* Apply */}
                    <div className="flex flex-col min-w-[120px] pt-[22px]">
                        <Button
                            onClick={handleApply}
                            className="bg-[#4A4AFF] hover:bg-[#3A3AFF] text-white w-full h-11"
                        >
                            Apply
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
