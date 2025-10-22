"use client";

import React, { Fragment, useEffect, useMemo, useState, useRef } from "react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import CreativeTrackingFilter, { type FilterApplyPayload } from "./form-filter";
import { Header } from "./header";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    ChevronsUpDownIcon,
    CheckIcon,
    Edit2Icon,
    ChevronsLeftIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsRightIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    CreativeMatrixCell,
    getCreativeAdsetHeadersApi,
    getCreativeHeadersApi,
    getCreativeMatrixApi,
    type AdsetListItem,
    type AdsetListResponse,
    type CreativeHeaderItem,
} from "@/lib/api";
import { useFilterTrackingCreative } from "./FilterContextTracking";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useRouter } from "next/navigation";

type Metric = { id: string; name: string };

const AVAILABLE_METRICS: Metric[] = [
    { id: "cpi", name: "CPI" },
    { id: "cpm", name: "CPM" },
    { id: "ctr", name: "CTR" },
    { id: "cti", name: "CTI" },
    { id: "spend", name: "Spend" },
    { id: "installs", name: "Install" },
    { id: "impressions", name: "Impressions" },
    { id: "clicks", name: "Clicks" },
    { id: "cpc", name: "CPC" },
];

const useContainerWidth = () => {
    const [containerWidth, setContainerWidth] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const updateWidth = () => {
            if (containerRef.current) {
                setContainerWidth(containerRef.current.offsetWidth);
            }
        };

        // Initial measurement
        updateWidth();

        // Update on window resize
        window.addEventListener("resize", updateWidth);
        return () => window.removeEventListener("resize", updateWidth);
    }, []);

    return { containerRef, containerWidth };
};

export const CreativeTrackingSection = () => {
    // ---- default date (last 30 days -> today)
    const defaultDate = useMemo<DateRange>(() => {
        const today = new Date();
        return { from: subDays(today, 30), to: today };
    }, []);

    const [date, setDate] = useState<DateRange | undefined>(defaultDate);
    const [rowHeaders, setRowHeaders] = useState<AdsetListItem[]>([]);
    const [colHeaders, setColHeaders] = useState<CreativeHeaderItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    const { filters } = useFilterTrackingCreative();

    // --- pagination for creatives
    const [creativePage, setCreativePage] = useState(1);
    const [creativePageSize, setCreativePageSize] = useState(20);
    const [creativeTotal, setCreativeTotal] = useState(0);
    const totalCreativePages = Math.max(
        1,
        Math.ceil((creativeTotal || 0) / creativePageSize)
    );

    // keep the last applied filter payload so pagination can re-call API
    const [lastApplied, setLastApplied] = useState<FilterApplyPayload | null>(
        null
    );

    // metrics picker state
    const DEFAULT_METRICS = ["cpi", "cpm", "ctr", "cti", "spend"] as const;
    const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
        ...DEFAULT_METRICS,
    ]);
    const [open, setOpen] = useState(false);

    type Action = "none" | "variant" | "adset" | "ad";
    const [action, setAction] = useState<Action>("none");
    const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
    const [selectedCreatives, setSelectedCreatives] = useState<string[]>([]);
    const [selectedCampaignRows, setSelectedCampaignRows] = useState<string[]>([]);
    const [selectedAdsetRows, setSelectedAdsetRows] = useState<string[]>([]);
    const [matrixCells, setMatrixCells] = useState<CreativeMatrixCell[]>([]);

    useEffect(() => {
        setSelectedCampaignRows([]);
        setSelectedAdsetRows([]);
    }, [action]);

    const toggleCreative = (
        id: string,
        checked: boolean | "indeterminate"
    ) => {
        setSelectedCreatives((prev) =>
            checked ? [...prev, id] : prev.filter((x) => x !== id)
        );
    };
    const toggleCampaignRow = (
        rk: string,
        checked: boolean | "indeterminate"
    ) => {
        setSelectedCampaignRows((prev) =>
            checked ? [...prev, rk] : prev.filter((x) => x !== rk)
        );
    };
    const toggleAdsetRow = (rk: string, checked: boolean | "indeterminate") => {
        setSelectedAdsetRows((prev) =>
            checked ? [...prev, rk] : prev.filter((x) => x !== rk)
        );
    };

    const selectionCount =
        action === "variant" ? (selectedVariant ? 1 : 0) : selectedCreatives.length;
    const canCreate =
        (action === "variant" && !!selectedVariant) ||
        ((action === "adset" || action === "ad") && selectedCreatives.length > 0);

    // helper
    const rowKey = (campaign_id: string, adset_id: string) =>
        `${campaign_id}|||${adset_id}`;

    // Build a fast lookup from matrix cells: (row × creative) -> metrics
    const metricsMap = useMemo(() => {
        const m = new Map<string, Record<string, number | null>>();
        for (const cell of matrixCells) {
            const key = `${cell.campaign_id}|||${cell.adset_id}::${cell.creative_id}`;
            m.set(key, cell.metrics || {});
        }
        return m;
    }, [matrixCells]);

    // ---- helper to fetch the matrix for current page of creatives
    const fetchMatrix = async (
        startDate: string,
        endDate: string,
        payload: FilterApplyPayload,
        creativeIds: string[]
    ) => {
        if (!creativeIds.length) {
            setMatrixCells([]);
            return;
        }

        const res = await getCreativeMatrixApi({
            startDate,
            endDate,
            app: payload.gameId || undefined,
            platform: payload.platform === "all" ? undefined : payload.platform,
            deliveryStatus: undefined, // add if UI supports it
            campaignNameContains: payload.campaignNamesContains,
            adsetNameContains: payload.adsetNamesContains,
            adNameContains: payload.adNamesContains,
            creativeIds,
        });

        setMatrixCells(res?.cells ?? []);
    };

    // ---- helper to fetch creatives (respects lastApplied + page + pageSize) and matrix
    const fetchCreatives = async (
        page: number,
        payload: FilterApplyPayload,
        pageSize?: number
    ) => {
        const from = payload.date?.from ?? subDays(new Date(), 30);
        const to = payload.date?.to ?? new Date();

        const startDate = format(from, "yyyy-MM-dd");
        const endDate = format(to, "yyyy-MM-dd");

        const effectiveSize = pageSize ?? creativePageSize;

        const creativeRes = await getCreativeHeadersApi({
            startDate,
            endDate,
            page,
            pageSize: effectiveSize,
            campaignNameContains: payload.campaignNamesContains,
            adsetNameContains: payload.adsetNamesContains,
            adNameContains: payload.adNamesContains,
        });

        const items = creativeRes.items ?? [];
        setColHeaders(items);
        setCreativeTotal(creativeRes.total_items ?? 0);
        setCreativePage(page);

        // Fetch matrix for the current page of creatives
        const ids = items.map((i) => i.creative_id);
        await fetchMatrix(startDate, endDate, payload, ids);
    };

    // ---- API call when Apply pressed (receives live values from filter)
    const handleFilter = async (payload: FilterApplyPayload) => {
        setLoadError(null);
        setLoading(true);
        try {
            setLastApplied(payload); // remember for pagination
            // reset creative page on each Apply
            const initialPage = 1;

            const from = payload.date?.from ?? subDays(new Date(), 30);
            const to = payload.date?.to ?? new Date();

            const startDate = format(from, "yyyy-MM-dd");
            const endDate = format(to, "yyyy-MM-dd");

            // row headers (adset list)
            const res: AdsetListResponse = await getCreativeAdsetHeadersApi({
                startDate,
                endDate,
                app: payload.gameId || undefined, // adjust if backend expects app code
                platform: payload.platform === "all" ? undefined : payload.platform,
                campaignNameContains: payload.campaignNamesContains,
                adsetNameContains: payload.adsetNamesContains,
                adNameContains: payload.adNamesContains,
            });
            setRowHeaders(res.items ?? []);
            setDate({ from, to }); // keep local date in sync

            // creatives (paginated, reset to page 1) + matrix
            await fetchCreatives(initialPage, payload);
        } catch (e: any) {
            setLoadError(e?.message ?? "Failed to fetch headers");
            setRowHeaders([]);
            setColHeaders([]);
            setMatrixCells([]);
            setCreativeTotal(0);
            setCreativePage(1);
        } finally {
            setLoading(false);
        }
    };

    // ---- pagination handlers
    const handlePage = async (e: React.MouseEvent, page: number) => {
        e.preventDefault();
        if (!lastApplied) return;
        if (page < 1 || page > totalCreativePages) return;
        setLoading(true);
        setLoadError(null);
        try {
            await fetchCreatives(page, lastApplied);
        } catch (err: any) {
            setLoadError(err?.message ?? "Failed to fetch creatives");
        } finally {
            setLoading(false);
        }
    };

    const handleLimit = async (value: string) => {
        const size = parseInt(value, 10) || 20;
        setCreativePageSize(size);
        if (!lastApplied) return;
        setLoading(true);
        setLoadError(null);
        try {
            // when page size changes, go back to first page
            await fetchCreatives(1, lastApplied, size);
        } catch (err: any) {
            setLoadError(err?.message ?? "Failed to fetch creatives");
        } finally {
            setLoading(false);
        }
    };

    // ---- initial load (last 30 days)
    useEffect(() => {
        // fire once on mount using defaults
        handleFilter({
            date: defaultDate,
            platform: filters?.platform ?? "all",
            campaignNamesContains: Array.isArray(filters?.campaignNamesContains)
                ? filters!.campaignNamesContains
                : [],
            adsetNamesContains: Array.isArray(filters?.adsetNamesContains)
                ? filters!.adsetNamesContains
                : [],
            adNamesContains: Array.isArray(filters?.adNamesContains)
                ? filters!.adNamesContains
                : [],
            gameId: filters?.gameId || "",
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ---- metric renderers (use matrix metrics)
    type MetricId =
        | "cpi"
        | "cpm"
        | "ctr"
        | "cti"
        | "spend"
        | "installs"
        | "impressions"
        | "clicks"
        | "cpc";

    const renderMetric = (metric: string, value: number | string | null) => {
        const formatValue = (val: number | string | null) => {
            if (val == null) return "–";
            if (typeof val === "number") {
                if (["ctr", "cti"].includes(metric)) return `${val.toFixed(1)}%`;
                if (["cpi", "cpm", "cpc", "spend"].includes(metric))
                    return `$${val.toFixed(2)}`;
                return val.toLocaleString();
            }
            return val;
        };
        return (
            <div className="flex justify-between">
                <span className="font-bold text-gray-500">
                    {AVAILABLE_METRICS.find((m) => m.id === metric)?.name}
                </span>
                <span className={metric === "cpi" ? "text-[#2E9D63]" : "text-gray-400"}>
                    {formatValue(value)}
                </span>
            </div>
        );
    };

    const renderAllSelected = (
        metricIds: string[],
        metrics?: Record<string, number | null>
    ) => {
        if (!metrics) return <div className="text-gray-400">–</div>;
        return (
            <div className="space-y-1">
                {metricIds.map((m) => (
                    <div key={m}>{renderMetric(m, metrics[m as MetricId] ?? null)}</div>
                ))}
            </div>
        );
    };

    const router = useRouter();

    const goToCreationPage = () => {
        try {
            const url = new URL(window.location.href);
            const origin = url.origin;

            // pick required params from current url
            const workspaceCode = url.searchParams.get("workspaceCode") ?? "";
            const adAccountId = url.searchParams.get("adAccountId") ?? "";

            // campaign_ids: only from selectedCampaignRows (unique campaign IDs)
            const campaignIds = Array.from(
                new Set(
                    selectedCampaignRows
                        .map(k => k.split("|||")[0]) // "campaign_id|||adset_id" -> "campaign_id"
                        .filter(Boolean)
                )
            );

            // adset_ids: only from selectedAdsetRows (unique adset IDs)
            const adsetIds = Array.from(
                new Set(
                    selectedAdsetRows
                        .map(k => k.split("|||")[0]) // "adset_id|||adset_id" -> "campaign_id"
                        .filter(Boolean)
                )
            );


            // ad_ids: from selectedCreatives (as provided)
            const adIds = selectedCreatives.filter(Boolean);

            if (action === "adset" || action === "ad") {
                const path = action === "adset" ? "adset-creator" : "ad-creator";
                const qp: string[] = [];
                const encodeList = (arr: string[]) => arr.map(encodeURIComponent).join(",");

                if (workspaceCode) qp.push(`workspaceCode=${encodeURIComponent(workspaceCode)}`);
                if (adAccountId) qp.push(`adAccountId=${encodeURIComponent(adAccountId)}`);
                if (campaignIds.length) qp.push(`campaign_ids=${encodeList(campaignIds)}`);
                if (adsetIds.length) qp.push(`adset_ids=${encodeList(adsetIds)}`);
                if (adIds.length) qp.push(`ad_ids=${encodeList(adIds)}`);

                const target = `${origin}/fb/${path}/?${qp.join("&")}`;
                // const target = `https://qc-ua-booster.zingplay.com/fb/${path}/?${qp.join("&")}`;
                router.push(target);
                return;
            }

            if (action === "variant" && selectedVariant) {
                const meta =
                    colHeaders.find(c => c.creative_id === selectedVariant)?.meta_data ??
                    selectedVariant;

                const url = `https://dev-ua-booster-media-tool.zingplay.com/banner-creator/${encodeURIComponent(
                    meta
                )}`;

                window.open(url, "_blank", "noopener,noreferrer"); // open in new tab safely
                return;
            }
        } catch (e) {
            console.error("Failed to build navigation URL:", e);
        }
    };

    return (
        <div>
            <Header />

            <div className="min-h-screen bg-[#FAF9F1] p-6">
                <div className="space-y-6">
                    {/* <h1 className="text-2xl font-bold text-gray-500 mb-2">
                        Creative Performance Analysis
                    </h1> */}

                    {/* Filter */}
                    <CreativeTrackingFilter
                        date={date}
                        onDateChange={setDate}
                        onFilter={handleFilter}
                    />

                    {/* Selection Bar */}
                    <div className="bg-muted/30 mx-4 my-4 rounded-xl">
                        <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                            {/* Top row: count (left) + actions (right) */}
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 font-bold text-gray-500">
                                    <Edit2Icon className="w-5 h-5" />
                                    <span>{selectionCount} Creatives Selected</span>
                                </div>

                                {/* Actions on the right */}
                                <div className="flex flex-wrap gap-2 sm:justify-end">
                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setAction((p) => (p === "variant" ? "none" : "variant"));
                                            setSelectedCreatives([]);
                                            setSelectedVariant(null);
                                        }}
                                        className={
                                            action === "variant"
                                                ? "bg-[#4A4AFF] text-white hover:bg-[#4A4AFF]"
                                                : "bg-[#E7E7FF] text-[#4A4AFF] hover:bg-[#DCDCFD]"
                                        }
                                    >
                                        Variant Creation
                                    </Button>

                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setAction((p) => (p === "adset" ? "none" : "adset"));
                                            setSelectedVariant?.(null);
                                            setSelectedCreatives([]);
                                        }}
                                        className={
                                            action === "adset"
                                                ? "bg-[#2E9D63] text-white hover:bg-[#2E9D63]"
                                                : "bg-[#E7F4ED] text-[#2E9D63] hover:bg-[#D9EFE5]"
                                        }
                                    >
                                        Adset Creation
                                    </Button>

                                    <Button
                                        variant="secondary"
                                        onClick={() => {
                                            setAction((p) => (p === "ad" ? "none" : "ad"));
                                            setSelectedVariant?.(null);
                                            setSelectedCreatives([]);
                                        }}
                                        className={
                                            action === "ad"
                                                ? "bg-[#8B46FF] text-white hover:bg-[#8B46FF]"
                                                : "bg-[#EFE7FF] text-[#8B46FF] hover:bg-[#E5DBFF]"
                                        }
                                    >
                                        Ad Creation
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
                        <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                            <div className="flex flex-wrap gap-4"></div>
                            {/* Metrics picker */}
                            <div className="flex items-center gap-4">
                                <label className="text-sm font-medium text-gray-700">
                                    Select Metrics
                                </label>
                                <Popover open={open} onOpenChange={setOpen}>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            role="combobox"
                                            aria-expanded={open}
                                            className="w-[600px] justify-between bg-white border-gray-200"
                                        >
                                            <div className="flex flex-wrap gap-1">
                                                {selectedMetrics.length === 0 && "Select metrics..."}
                                                {selectedMetrics.map((metric) => (
                                                    <Badge
                                                        key={metric}
                                                        variant="secondary"
                                                        className="bg-blue-100 text-blue-800"
                                                    >
                                                        {AVAILABLE_METRICS.find((m) => m.id === metric)?.name}
                                                    </Badge>
                                                ))}
                                            </div>
                                            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-[600px] p-0">
                                        <Command>
                                            <CommandInput placeholder="Search metrics..." />
                                            <CommandEmpty>No metric found.</CommandEmpty>
                                            <CommandGroup>
                                                {AVAILABLE_METRICS.map((metric) => (
                                                    <CommandItem
                                                        key={metric.id}
                                                        onSelect={() => {
                                                            setSelectedMetrics((prev) =>
                                                                prev.includes(metric.id)
                                                                    ? prev.filter((v) => v !== metric.id)
                                                                    : [...prev, metric.id]
                                                            );
                                                        }}
                                                    >
                                                        <CheckIcon
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                selectedMetrics.includes(metric.id)
                                                                    ? "opacity-100"
                                                                    : "opacity-0"
                                                            )}
                                                        />
                                                        {metric.name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                    </div>

                    {/* Loading / error */}
                    {loading && <div className="text-sm text-gray-500">Loading…</div>}
                    {loadError && (
                        <div className="text-sm text-red-600">Error: {loadError}</div>
                    )}

                    {/* Matrix */}
                    {(() => {
                        const { containerRef, containerWidth } = useContainerWidth();

                        const STICKY_COL_W = 260;
                        const COL_MIN_W = 245;
                        const VISIBLE_COLS = 3;
                        const GAP = 20;

                        // Calculate how many columns can fit based on container width
                        const availableWidth = Math.max(0, containerWidth - STICKY_COL_W - GAP);
                        const possibleCols = Math.floor(availableWidth / (COL_MIN_W + GAP));
                        const visibleColumns = Math.min(possibleCols, VISIBLE_COLS);

                        const maxHeight = 900;

                        return (
                            <>
                                <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
                                    <div
                                        ref={containerRef}
                                        className="light:bg-white relative w-full rounded-xl p-4 shadow-md"
                                    >
                                        <div className="relative">
                                            <div
                                                className="overflow-auto rounded-md border border-gray-200 bg-white"
                                                style={{
                                                    width: containerWidth ? `${containerWidth - 32}px` : '100%', // 32px accounts for parent padding
                                                    maxHeight
                                                }}
                                            >
                                                <div
                                                    className="grid gap-3 w-max"
                                                    style={{
                                                        gridTemplateColumns: `${STICKY_COL_W}px repeat(${colHeaders.length}, minmax(${COL_MIN_W}px, max-content))`,
                                                    }}
                                                >
                                                    {/* Corner cell */}
                                                    <div className="sticky top-0 left-0 z-30 bg-[#FAF9F1] font-semibold text-gray-600 px-3 py-2">
                                                        Campaign / Adset
                                                    </div>

                                                    {/* Column headers */}
                                                    {colHeaders.map((c) => (
                                                        <div
                                                            key={`hdr-${c.creative_id}`}
                                                            className="sticky top-0 z-20 bg-[#F6F3E9] border-b border-[#2A2B36] rounded-b-none p-3 min-w-[240px]"
                                                        >
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div>
                                                                    <div className="text-sm font-semibold text-gray-600 leading-tight">
                                                                        {c.creative_name}
                                                                    </div>
                                                                    <div className="text-[11px] text-gray-500">
                                                                        ID: {c.creative_id}
                                                                    </div>
                                                                </div>

                                                                {action === "variant" && (c.type?.toLowerCase() === "image") ? (
                                                                    <button
                                                                        type="button"
                                                                        aria-pressed={selectedVariant === c.creative_id}
                                                                        onClick={() =>
                                                                            setSelectedVariant((prev) =>
                                                                                prev === c.creative_id ? null : c.creative_id
                                                                            )
                                                                        }
                                                                        className={cn(
                                                                            "h-5 w-5 rounded-full border",
                                                                            selectedVariant === c.creative_id
                                                                                ? "bg-[#4A4AFF] border-[#4A4AFF]"
                                                                                : "bg-white border-[#3A3B46] hover:bg-gray-100"
                                                                        )}
                                                                        title="Select this creative for Variant creation"
                                                                    />
                                                                ) : action === "adset" || action === "ad" ? (
                                                                    <Checkbox
                                                                        className="border-[#3A3B46]"
                                                                        checked={selectedCreatives.includes(
                                                                            c.creative_id
                                                                        )}
                                                                        onCheckedChange={(checked) =>
                                                                            toggleCreative(c.creative_id, checked)
                                                                        }
                                                                    />
                                                                ) : null}
                                                            </div>

                                                            <div className="mt-3 aspect-square rounded-lg bg-[#2A2B36]" />
                                                        </div>
                                                    ))}

                                                    {/* Data rows */}
                                                    {rowHeaders.map(
                                                        ({
                                                            campaign_id,
                                                            campaign_name,
                                                            adset_id,
                                                            adset_name,
                                                        }) => {
                                                            const rk = rowKey(campaign_id, adset_id);
                                                            const cmpId = `cmp-${rk}`;
                                                            const adsId = `ads-${rk}`;

                                                            return (
                                                                <Fragment key={`row-${rk}`}>
                                                                    {/* Row header */}
                                                                    <div className="sticky left-0 z-10 bg-[#FAF9F1] px-3 py-2 text-sm space-y-1 min-w-[260px]">
                                                                        <div className="flex items-center justify-between gap-2 text-gray-700">
                                                                            <label
                                                                                htmlFor={cmpId}
                                                                                className="flex items-baseline gap-2 truncate"
                                                                            >
                                                                                <span className="font-medium">
                                                                                    Campaign:
                                                                                </span>
                                                                                <span className="truncate">
                                                                                    {campaign_name}
                                                                                </span>
                                                                            </label>
                                                                            {action === "adset" && (
                                                                                <Checkbox
                                                                                    id={cmpId}
                                                                                    className="ml-2 border-[#3A3B46]"
                                                                                    checked={selectedCampaignRows.includes(rk)}
                                                                                    onCheckedChange={(checked) =>
                                                                                        toggleCampaignRow(rk, checked)
                                                                                    }
                                                                                />
                                                                            )}
                                                                        </div>

                                                                        <div className="flex items-center justify-between gap-2 text-gray-700">
                                                                            <label
                                                                                htmlFor={adsId}
                                                                                className="flex items-baseline gap-2 truncate"
                                                                            >
                                                                                <span className="font-medium">Adset:</span>
                                                                                <span className="truncate">
                                                                                    {adset_name}
                                                                                </span>
                                                                            </label>
                                                                            {action === "ad" && (
                                                                                <Checkbox
                                                                                    id={adsId}
                                                                                    className="ml-2 border-[#3A3B46]"
                                                                                    checked={selectedAdsetRows.includes(rk)}
                                                                                    onCheckedChange={(checked) =>
                                                                                        toggleAdsetRow(rk, checked)
                                                                                    }
                                                                                />
                                                                            )}
                                                                        </div>
                                                                    </div>

                                                                    {/* Cells */}
                                                                    {colHeaders.map((c) => {
                                                                        const metrics = metricsMap.get(
                                                                            `${rk}::${c.creative_id}`
                                                                        );
                                                                        return (
                                                                            <div
                                                                                key={`cell-${rk}-${c.creative_id}`}
                                                                                className="bg-white border border-gray-200 rounded px-3 py-2 text-sm min-w-[240px]"
                                                                            >
                                                                                {renderAllSelected(selectedMetrics, metrics)}
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </Fragment>
                                                            );
                                                        }
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* ===== Pagination Footer (bottom of matrix) ===== */}
                                        <div className="flex justify-between items-center p-4 border-t border-gray-200">
                                            <div className="flex items-center gap-2">
                                                <Label
                                                    htmlFor="rows-per-page"
                                                    className="text-sm font-medium"
                                                >
                                                    Creative per page
                                                </Label>
                                                <Select
                                                    value={creativePageSize.toString()}
                                                    onValueChange={handleLimit}
                                                >
                                                    <SelectTrigger className="w-20" id="rows-per-page">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent side="top">
                                                        {[5, 10, 15, 20, 25].map((pageSize) => (
                                                            <SelectItem key={pageSize} value={`${pageSize}`}>
                                                                {pageSize}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="text-sm">
                                                Page {creativePage} of {totalCreativePages}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="outline"
                                                    className="h-8 w-8 p-0"
                                                    onClick={(e) => handlePage(e, 1)}
                                                    disabled={creativePage === 1 || loading || !lastApplied}
                                                >
                                                    <span className="sr-only">Go to first page</span>
                                                    <ChevronsLeftIcon className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    className="h-8 w-8 p-0"
                                                    onClick={(e) => handlePage(e, creativePage - 1)}
                                                    disabled={creativePage === 1 || loading || !lastApplied}
                                                >
                                                    <span className="sr-only">Go to previous page</span>
                                                    <ChevronLeftIcon className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    className="h-8 w-8 p-0"
                                                    onClick={(e) => handlePage(e, creativePage + 1)}
                                                    disabled={
                                                        creativePage >= totalCreativePages ||
                                                        loading ||
                                                        !lastApplied
                                                    }
                                                >
                                                    <span className="sr-only">Go to next page</span>
                                                    <ChevronRightIcon className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    className="h-8 w-8 p-0"
                                                    onClick={(e) => handlePage(e, totalCreativePages)}
                                                    disabled={
                                                        creativePage >= totalCreativePages ||
                                                        loading ||
                                                        !lastApplied
                                                    }
                                                >
                                                    <span className="sr-only">Go to last page</span>
                                                    <ChevronsRightIcon className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        );
                    })()}

                    {canCreate && (
                        <div className="fixed bottom-6 right-6 z-50">
                            <Button
                                className="bg-[#2E9D63] hover:bg-[#238C52] text-white shadow-lg px-6 py-5 text-base"
                                onClick={goToCreationPage}
                            >
                                Create
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreativeTrackingSection;
