"use client";

import React, { Fragment, useEffect, useMemo, useState, useRef, useCallback } from "react";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import CreativeTrackingFilter, { type FilterApplyPayload } from "./form-filter";
import { Header } from "./header";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { PlayIcon } from "lucide-react";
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
    CreativeMetricValues,
    CreativeMatrixCell,
    getAdsetHeadersApi,
    getCreativeHeadersApi,
    getCreativeMatrixApi,
    getCreativeCpiAverageApi,
    getCreativeMetricsApi,
    getAdsetMetricsApi,
    type AdsetListItem,
    type AdsetListResponse,
    type CreativeHeaderItem,
    getFbListAdsApi,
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
import { toast } from "sonner";

type Metric = { id: string; name: string };
type CreativeIdMap = Record<string, string[]>;

const AVAILABLE_METRICS: Metric[] = [
    { id: "cpi", name: "CPI" },
    { id: "cpm", name: "CPM" },
    { id: "ctr", name: "CTR" },
    { id: "cti", name: "CTI" },
    { id: "spend", name: "Spend" },
    { id: "installs", name: "Install" },
    { id: "impressions", name: "Impressions" },
    { id: "clicks", name: "Clicks" },
    { id: "cpc", name: "CPC" }
] as const;

const useContainerWidth = () => {
    const [containerWidth, setContainerWidth] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const updateWidth = () => {
            if (containerRef.current) setContainerWidth(containerRef.current.offsetWidth);
        };
        updateWidth();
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
    const totalCreativePages = Math.max(1, Math.ceil((creativeTotal || 0) / creativePageSize));

    // --- pagination for adsets (infinite scroll)
    const [adsetPage, setAdsetPage] = useState(1);
    const [adsetPageSize] = useState(20);
    const [adsetTotal, setAdsetTotal] = useState(0);
    const [loadingMoreAdsets, setLoadingMoreAdsets] = useState(false);
    const [hasMoreAdsets, setHasMoreAdsets] = useState(true);

    // keep the last applied filter payload so pagination can re-call API
    const [lastApplied, setLastApplied] = useState<FilterApplyPayload | null>(null);

    // metrics picker state
    const DEFAULT_METRICS = ["cpi", "installs", "cpm", "ctr", "cti", "spend"] as const;
    const [selectedMetrics, setSelectedMetrics] = useState<string[]>([...DEFAULT_METRICS]);
    const [open, setOpen] = useState(false);

    type Action = "none" | "variant" | "adset" | "ad";
    const [action, setAction] = useState<Action>("none");
    const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
    const [selectedCreatives, setSelectedCreatives] = useState<string[]>([]);
    const [selectedCampaignRows, setSelectedCampaignRows] = useState<string[]>([]);
    const [selectedAdsetRows, setSelectedAdsetRows] = useState<string[]>([]);
    const [matrixCells, setMatrixCells] = useState<CreativeMatrixCell[]>([]);

    // container width hook — MUST be called at top level (fixes your error)
    const { containerRef, containerWidth } = useContainerWidth();
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setSelectedCampaignRows([]);
        setSelectedAdsetRows([]);
    }, [action]);

    // Add new state for storing ad IDs
    const [adIds, setAdIds] = useState<string[]>([]);
    const [creativeIdMap, setCreativeIdMap] = useState<CreativeIdMap>({});
    const [metricQuery, setMetricQuery] = useState("");
    const [hoveredRowKey, setHoveredRowKey] = useState<string | null>(null);
    const [hoveredCreativeName, setHoveredCreativeName] = useState<string | null>(null);

    // Modify the toggleCreative function to fetch ad IDs when creatives are selected
    const toggleCreative = (
        name: string,
        ids: string[],
        checked: boolean | "indeterminate"
    ) => {
        const add = checked === true || checked === "indeterminate";

        // --- next selected names ---
        const nextSelected = new Set(selectedCreatives);
        if (add) nextSelected.add(name);
        else nextSelected.delete(name);

        // --- next name->ids map ---
        const nextMap: Record<string, string[]> = { ...creativeIdMap };
        if (add) {
            nextMap[name] = Array.isArray(ids) ? [ids[0]] : [];
        } else {
            // optionally keep the map entry; remove it to keep things tidy
            delete nextMap[name];
        }

        // --- recompute union of adIds from currently selected names ---
        const nextAdIds = Array.from(
            new Set(
                Array.from(nextSelected).flatMap(n => nextMap[n] ?? [])
            )
        );

        setSelectedCreatives(Array.from(nextSelected));
        setCreativeIdMap(nextMap);
        setAdIds(nextAdIds);
    };

    const toggleCampaignRow = async (rk: string, checked: boolean | "indeterminate") => {
        const newSelectedCampaignRows = checked
            ? [...selectedCampaignRows, rk]
            : selectedCampaignRows.filter((x) => x !== rk);

        setSelectedCampaignRows(newSelectedCampaignRows);
    };

    const toggleAdsetRow = async (rk: string, checked: boolean | "indeterminate") => {
        const newSelectedAdsetRows = checked
            ? [...selectedAdsetRows, rk]
            : selectedAdsetRows.filter((x) => x !== rk);

        setSelectedAdsetRows(newSelectedAdsetRows);
    };

    const selectionCount =
        action === "variant" ? (selectedVariant ? 1 : 0) : selectedCreatives.length;
    const canCreate =
        (action === "variant" && !!selectedVariant) ||
        ((action === "adset" || action === "ad") && selectedCreatives.length > 0);

    // helper
    const rowKey = (campaign_id: string, adset_id: string) => `${campaign_id}|||${adset_id}`;

    // Build a fast lookup from matrix cells: (row × creative) -> metrics
    const metricsMap = useMemo(() => {
        const m = new Map<string, Record<string, number | null>>();
        for (const cell of matrixCells) {
            const key = `${cell.campaign_id}|||${cell.adset_id}::${cell.ad_name.toLocaleLowerCase()}`;
            m.set(key, cell.metrics || {});
        }
        return m;
    }, [matrixCells]);

    // ---- helper to fetch the matrix for current page of creatives
    const fetchMatrix = async (
        startDate: string,
        endDate: string,
        payload: FilterApplyPayload,
        adNames: string[],
        append: boolean = false
    ) => {
        console.log("Fetching matrix for creatives:", adNames, latestRowHeadersRef.current.map(r => String(r.adset_id)));
        if (!adNames.length || !latestRowHeadersRef.current.length) {
            if (!append) {
                setMatrixCells([]);
            }
            return;
        }

        let adAccountIds: string[] | undefined = undefined;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const rawAdAccountId = params.get('adAccountId');
            if (rawAdAccountId) {
                adAccountIds = rawAdAccountId
                    .split(',')
                    .map((id) => id.trim())
                    .filter(Boolean);
            }
        }
        console.log("Starting matrix fetch API call");

        if (!append) {
            const loadingToast = toast.loading("Refreshing matrix creative tracking data...");
            const res = await getCreativeMatrixApi({
                startDate,
                endDate,
                app: payload.gameId || undefined,
                platform: payload.platform === "all" ? undefined : payload.platform,
                adsetIds: latestRowHeadersRef.current.map(r => String(r.adset_id)),
                adNames,
                adAccountIds,
            });
            toast.dismiss(loadingToast);
            toast.success("Matrix creative tracking data updated successfully");

            setMatrixCells(res?.cells ?? []);
        } else {
            // When appending, fetch matrix for all current adsets with new creatives
            const res = await getCreativeMatrixApi({
                startDate,
                endDate,
                app: payload.gameId || undefined,
                platform: payload.platform === "all" ? undefined : payload.platform,
                adsetIds: latestRowHeadersRef.current.map(r => String(r.adset_id)),
                adNames,
                adAccountIds,
            });

            // Merge new cells with existing ones (avoid duplicates)
            setMatrixCells(prev => {
                const existingKeys = new Set(
                    prev.map(c => `${c.campaign_id}|||${c.adset_id}::${c.ad_name.toLocaleLowerCase()}`)
                );
                const newCells = (res?.cells ?? []).filter(
                    c => !existingKeys.has(`${c.campaign_id}|||${c.adset_id}::${c.ad_name.toLocaleLowerCase()}`)
                );
                return [...prev, ...newCells];
            });
        }
    };
    const [averageCpi, setAverageCpi] = useState<number | null>(null);
    const [creativeTotals, setCreativeTotals] = useState<
        Record<string, CreativeMetricValues>
    >({});
    function getColorByCPI(cpi: number, averageCpi?: number | null) {
        // Fallback if we can't compare
        if (!averageCpi || averageCpi <= 0 || !Number.isFinite(cpi)) return "text-gray-700";

        const ratio = cpi / averageCpi;

        // > +50% worse than average → red
        if (ratio >= 1.5) return "text-red-600";
        // > +20% worse than average → pink
        if (ratio >= 1.2) return "text-pink-500";
        // < -50% better than average → dark green
        if (ratio <= 0.5) return "text-green-700";
        // < -20% better than average → light green
        if (ratio < 0.8) return "text-green-500";
        // within ±20% → yellow
        return "text-yellow-400";
    }

    async function fetchCPIAverage(
        startDate: string,
        endDate: string,
        payload: FilterApplyPayload,
        adAccountIds?: string[]
    ) {
        try {
            // prefer a dedicated API for clarity
            const cpi = await getCreativeCpiAverageApi({
                startDate,
                endDate,
                // pass through same filters you use elsewhere
                app: payload.gameId || undefined,
                platform: payload.platform === "all" ? undefined : payload.platform,
                campaignNameContains: payload.campaignNamesContains,
                adsetNameContains: payload.adsetNamesContains,
                adNameContains: payload.adNamesContains,
                adAccountIds,
            });
            setAverageCpi(cpi ?? 0);
        } catch (e) {
            console.error("Failed to fetch CPI average", e);
            setAverageCpi(null);
        }
    }

    // ---- helper to fetch creatives (respects lastApplied + page + pageSize) and matrix
    const fetchCreatives = async (page: number, payload: FilterApplyPayload, pageSize?: number, skipCpiAverage: boolean = false) => {
        const from = payload.date?.from ?? subDays(new Date(), 30);
        const to = payload.date?.to ?? new Date();
        const startDate = format(from, "yyyy-MM-dd");
        const endDate = format(to, "yyyy-MM-dd");

        let adAccountIds: string[] | undefined = undefined;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const rawAdAccountId = params.get('adAccountId');
            if (rawAdAccountId) {
                adAccountIds = rawAdAccountId
                    .split(',')
                    .map((id) => id.trim())
                    .filter(Boolean);
            }
        }

        const effectiveSize = pageSize ?? creativePageSize;

        const loadingToast = toast.loading("Getting list creative...");
        try {
            const creativeRes = await withTimeout(
                getCreativeHeadersApi({
                    startDate,
                    endDate,
                    app: payload.gameId || undefined,
                    platform: payload.platform === "all" ? undefined : payload.platform,
                    page,
                    pageSize: effectiveSize,
                    campaignNameContains: payload.campaignNamesContains,
                    adsetNameContains: payload.adsetNamesContains,
                    adNameContains: payload.adNamesContains,
                    adAccountIds,
                }),
                180000,
                "Get Creative Headers"
            );
            toast.dismiss(loadingToast);
            toast.success("List creative updated successfully");

            // Get workspace and account from URL
            const url = new URL(window.location.href);
            const workspaceCode = url.searchParams.get("workspaceCode") ?? "";
            const adAccountId = url.searchParams.get("adAccountId") ?? "";

            // Fetch preview URLs for each creative that has an ad_id
            const updatedHeaders = await Promise.all(
                creativeRes.items.map(async (header) => {
                    if (!header.ad_ids[0]) {
                        return {
                            ...header,
                            type: "video" as const
                        };
                    }

                    try {
                        const adsResponse = await getFbListAdsApi({
                            workspaceCode,
                            adAccountId,
                            adId: header.ad_ids[0]
                        });

                        // Check if we got a valid response
                        if (adsResponse?.ads?.[0]?.creative && adsResponse.result === "success") {
                            const creative = adsResponse.ads[0].creative;

                            // Check if it's a video creative
                            if (creative.thumbnail_url) {
                                return {
                                    ...header,
                                    preview_url: creative.thumbnail_url,
                                    type: "video" as const
                                };
                            }
                            // Otherwise treat as image
                            else if (creative.image_url) {
                                return {
                                    ...header,
                                    preview_url: creative.image_url,
                                    project_id: adsResponse.assets?.[0]?.meta_data?.project_id ?? "",
                                    type: "image" as const
                                };
                            }
                        }
                    } catch (error) {
                        console.error(`Failed to fetch preview for ad ${header.ad_ids[0]}:`, error);
                    }

                    return header;
                })
            );

            // Update the response with enriched headers
            const enrichedResponse = {
                ...creativeRes,
                items: updatedHeaders
            };

            // Update your state
            setColHeaders(enrichedResponse.items);
            setCreativeTotal(enrichedResponse.total_items ?? 0);
            setCreativePage(page);

            const items = creativeRes.items ?? [];
            // NEW: fetch totals for these creatives
            const adNames: string[] = Array.from(
                new Set(
                    items.flatMap(it => it.creative_name ?? [])
                )
            );

            // NEW: fetch CPI average before matrix (only if not skipping)
            if (!skipCpiAverage) {
                await fetchCPIAverage(startDate, endDate, payload, adAccountIds);
            }

            if (adNames.length) {
                const loadingToast = toast.loading("Getting metric creative...");
                try {
                    const totals = await getCreativeMetricsApi({
                        startDate,
                        endDate,
                        adNames,
                        app: payload.gameId || undefined,
                        platform: payload.platform === "all" ? undefined : payload.platform,
                        campaignNameContains: payload.campaignNamesContains,
                        adsetNameContains: payload.adsetNamesContains,
                        adNameContains: payload.adNamesContains,
                        adAccountIds,
                    });
                    setCreativeTotals(totals); // { [ad_name]: { spend, ctr, ... } }
                    toast.dismiss(loadingToast);
                    toast.success("Metric creative updated successfully");
                } catch (err) {
                    console.error("Failed to load creative totals", err);
                    setCreativeTotals({});
                }
            } else {
                setCreativeTotals({});
            }

            await fetchMatrix(startDate, endDate, payload, adNames);
        } catch (error: any) {
            toast.dismiss();

            if (error.message?.includes("timeout")) {
                toast.error(`⏱️ Request timeout: ${error.message}`);
                setLoadError(`Operation timed out: ${error.message}`);
            } else {
                toast.error("Failed to fetch creatives");
                setLoadError(error?.message ?? "Failed to fetch creatives");
            }

            throw error;
        }
    };

    const withTimeout = async <T,>(
        promise: Promise<T>,
        timeoutMs: number = 180000, // 180 seconds
        operationName: string = "Request"
    ): Promise<T> => {
        let timeoutId: NodeJS.Timeout | null = null;
        const timeoutPromise = new Promise<T>((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error(`${operationName} timeout: exceeded ${timeoutMs / 1000}s`));
            }, timeoutMs);
        });

        try {
            return await Promise.race([promise, timeoutPromise]);
        } finally {
            if (timeoutId) clearTimeout(timeoutId);
        }
    };

    const [adsetTotals, setAdsetTotals] = useState<Record<string, CreativeMetricValues>>({});
    const latestRowHeadersRef = useRef<AdsetListItem[]>(rowHeaders);
    useEffect(() => {
        latestRowHeadersRef.current = rowHeaders;
    }, [rowHeaders]);

    // ---- helper to fetch adsets (with pagination support)
    const fetchAdsets = async (
        page: number,
        payload: FilterApplyPayload,
        append: boolean = false
    ) => {
        const from = payload.date?.from ?? subDays(new Date(), 30);
        const to = payload.date?.to ?? new Date();
        const startDate = format(from, "yyyy-MM-dd");
        const endDate = format(to, "yyyy-MM-dd");

        let adAccountIds: string[] | undefined = undefined;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const rawAdAccountId = params.get('adAccountId');
            if (rawAdAccountId) {
                adAccountIds = rawAdAccountId
                    .split(',')
                    .map((id) => id.trim())
                    .filter(Boolean);
            }
        }

        const toastId = toast.loading("Getting list adset...");
        try {
            const res: AdsetListResponse = await withTimeout(
                getAdsetHeadersApi({
                    startDate,
                    endDate,
                    app: payload.gameId || undefined,
                    platform: payload.platform === "all" ? undefined : payload.platform,
                    campaignNameContains: payload.campaignNamesContains,
                    adsetNameContains: payload.adsetNamesContains,
                    adNameContains: payload.adNamesContains,
                    adAccountIds,
                    page,
                    pageSize: adsetPageSize,
                }),
                120000,
                "Get List Adset"
            );

            if (append) {
                setRowHeaders((prev) => {
                    const existingKeys = new Set(prev.map((r) => rowKey(r.campaign_id, r.adset_id)));
                    const newItems = (res.items ?? []).filter(
                        (item) => !existingKeys.has(rowKey(item.campaign_id, item.adset_id))
                    );

                    const next = [...prev, ...newItems];

                    latestRowHeadersRef.current = next;

                    return next;
                });
            } else {
                const next = res.items ?? [];
                latestRowHeadersRef.current = next;
                setRowHeaders(next);
            }

            setAdsetTotal(res.total_items ?? 0);
            setAdsetPage(page);
            setHasMoreAdsets(
                (res.items?.length ?? 0) === adsetPageSize &&
                (res.total_items ?? 0) > page * adsetPageSize
            );

            const rows = res.items ?? [];
            const adsetIds = Array.from(
                new Set(rows.map((r) => String(r.adset_id)).filter(Boolean))
            );
            if (adsetIds.length) {
                try {
                    const totals = await withTimeout(
                        getAdsetMetricsApi({ startDate, endDate, adsetIds }),
                        120000,
                        "Get Adset Metrics"
                    );
                    setAdsetTotals((prev) => ({ ...prev, ...totals }));
                } catch (err) {
                    console.error("Failed to load adset totals", err);
                    toast.error("Failed to load adset metrics (timeout)");
                }
            }

            toast.dismiss(toastId);
            toast.success("List adset updated successfully");
            return res;
        } catch (error: any) {
            toast.dismiss();

            // Check if it's a timeout error
            if (error.message?.includes("timeout")) {
                toast.error(`⏱️ Request timeout: ${error.message}`);
                setLoadError(`Operation timed out: ${error.message}`);
            } else {
                toast.error("Failed to fetch adsets");
                setLoadError(error?.message ?? "Failed to fetch adsets");
            }

            throw error;
        }
    };

    // ---- API call when Apply pressed (receives live values from filter)
    const handleFilter = async (payload: FilterApplyPayload) => {
        if (payload.gameId?.trim() === "") {
            toast.error("Please select a game before applying filters.");
            return;
        }
        setLoadError(null);
        setLoading(true);
        try {
            setLastApplied(payload); // remember for pagination
            const initialPage = 1;
            setAdsetPage(1);
            setHasMoreAdsets(true);

            const from = payload.date?.from ?? subDays(new Date(), 30);
            const to = payload.date?.to ?? new Date();
            setDate({ from, to });

            // row headers (adset list) - first page
            const loadingToastAdset = toast.loading("Getting list adset...");
            await fetchAdsets(initialPage, payload, false);
            toast.dismiss(loadingToastAdset);
            toast.success("List adset updated successfully");

            // creatives (paginated, reset to page 1) + matrix
            await fetchCreatives(initialPage, payload);
        } catch (e: any) {
            setLoadError(e?.message ?? "Failed to fetch headers");
            setRowHeaders([]);
            setColHeaders([]);
            setMatrixCells([]);
            setCreativeTotal(0);
            setCreativePage(1);
            setAdsetTotal(0);
            setAdsetPage(1);
            setHasMoreAdsets(false);
        } finally {
            setLoading(false);
        }
    };

    // ---- function to load next page of adsets (infinite scroll)
    const loadNextAdsetPage = useCallback(async () => {
        if (!lastApplied || loadingMoreAdsets || !hasMoreAdsets) return;

        setLoadingMoreAdsets(true);
        try {
            const nextPage = adsetPage + 1;
            const from = lastApplied.date?.from ?? subDays(new Date(), 30);
            const to = lastApplied.date?.to ?? new Date();
            const startDate = format(from, "yyyy-MM-dd");
            const endDate = format(to, "yyyy-MM-dd");

            // Fetch next page of adsets
            await fetchAdsets(nextPage, lastApplied, true);

            // Fetch matrix for new adsets with current creatives
            const adNames: string[] = Array.from(
                new Set(colHeaders.map(c => c.creative_name))
            );
            if (adNames.length) {
                await fetchMatrix(startDate, endDate, lastApplied, adNames, true);
            }
        } catch (err: any) {
            console.error("Failed to load next adset page", err);
            toast.error("Failed to load more adsets");
        } finally {
            setLoadingMoreAdsets(false);
        }
    }, [lastApplied, loadingMoreAdsets, hasMoreAdsets, adsetPage, colHeaders, fetchAdsets, fetchMatrix]);

    // ---- infinite scroll detection for adsets
    useEffect(() => {
        const scrollContainer = scrollContainerRef.current;
        if (!scrollContainer || !hasMoreAdsets || loadingMoreAdsets || !lastApplied) return;

        const handleScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
            // Trigger when user is within 200px of the bottom
            const threshold = 200;
            if (scrollHeight - scrollTop - clientHeight < threshold) {
                loadNextAdsetPage();
            }
        };

        scrollContainer.addEventListener('scroll', handleScroll);
        return () => scrollContainer.removeEventListener('scroll', handleScroll);
    }, [hasMoreAdsets, loadingMoreAdsets, lastApplied, loadNextAdsetPage]);

    // ---- pagination handlers
    const handlePage = async (e: React.MouseEvent, page: number) => {
        e.preventDefault();
        if (!lastApplied) return;
        if (page < 1 || page > totalCreativePages) return;
        setLoading(true);
        setLoadError(null);
        try {
            await fetchCreatives(page, lastApplied, undefined, true); // skip CPI average on page change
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
            await fetchCreatives(1, lastApplied, size, true); // skip CPI average on page size change
        } catch (err: any) {
            setLoadError(err?.message ?? "Failed to fetch creatives");
        } finally {
            setLoading(false);
        }
    };

    // ---- initial load (last 30 days)
    useEffect(() => {
        // fire once on mount using defaults
        // handleFilter({
        //     date: defaultDate,
        //     platform: filters?.platform ?? "all",
        //     campaignNamesContains: Array.isArray(filters?.campaignNamesContains)
        //         ? filters!.campaignNamesContains
        //         : [],
        //     adsetNamesContains: Array.isArray(filters?.adsetNamesContains)
        //         ? filters!.adsetNamesContains
        //         : [],
        //     adNamesContains: Array.isArray(filters?.adNamesContains)
        //         ? filters!.adNamesContains
        //         : [],
        //     gameId: filters?.gameId || "",
        // });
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

    const hasNonEmptyMeta = (m: unknown): boolean => {
        if (m == null) return false;                     // null / undefined
        if (typeof m === "string") return m.trim().length > 0; // non-empty string
        if (Array.isArray(m)) return m.length > 0;       // non-empty array
        if (typeof m === "object") return Object.keys(m as object).length > 0; // non-empty object
        return false;                                    // numbers, booleans, etc. => false
    };

    const renderMetric = (metric: string, value: number | string | null) => {
        const formatValue = (val: number | string | null) => {
            if (val == null) return "–";
            if (typeof val === "number") {
                if (["ctr", "cti"].includes(metric)) return `${(val * 100).toFixed(2)}%`;
                if (["cpi", "cpm", "cpc", "spend"].includes(metric)) return `$${val.toFixed(2)}`;
                return val.toLocaleString();
            }
            return val;
        };
        return (
            <div className="flex justify-between">
                <span className="font-bold text-gray-500">
                    {AVAILABLE_METRICS.find((m) => m.id === metric)?.name}
                </span>
                <span
                    className={`${metric === "cpi" ? getColorByCPI(Number(value), averageCpi) : "text-gray-700"
                        } font-bold`}
                >
                    {formatValue(value)}
                </span>
            </div>
        );
    };

    const renderAllSelected = (metricIds: string[], metrics?: Record<string, number | null>) => {
        if (!metrics) return <div className="text-gray-400">–</div>;
        return (
            <div className="space-y-1">
                {metricIds.map((m) => (
                    <div key={m}>{renderMetric(m, metrics[m as MetricId] ?? null)}</div>
                ))}
            </div>
        );
    };

    const getAdAccountIdsFromUrl = (href: string = window.location.href): string[] => {
        const url = new URL(href);
        const params = url.searchParams.getAll("adAccountId"); // handles repeated keys
        // split on commas, trim, drop empties, and dedupe while preserving order
        const ids = Array.from(
            new Set(
                params
                    .flatMap(v => v.split(","))
                    .map(v => v.trim())
                    .filter(Boolean)
            )
        );
        return ids;
    }

    const router = useRouter();

    const goToCreationPage = () => {
        try {
            const url = new URL(window.location.href);
            const origin = url.origin;

            const workspaceCode = url.searchParams.get("workspaceCode") ?? "";
            const adAccountId = url.searchParams.get("adAccountId") ?? "";
            const gameId = url.searchParams.get("gameId") ?? "";

            // Format adsets with campaign IDs for ad creation
            const formattedAdsets = selectedAdsetRows.map(row => {
                const [campaignId, adsetId] = row.split("|||");
                return {
                    campaignId,
                    adsetId
                };
            });

            if (action === "adset" || action === "ad") {
                const path = action === "adset" ? "adset-creator" : "ad-creator";
                const qp: string[] = [];

                if (workspaceCode) {
                    qp.push(`workspaceCode=${encodeURIComponent(workspaceCode)}`);
                }
                if (adAccountId) {
                    qp.push(`adAccountId=${encodeURIComponent(adAccountId)}`);
                }

                if (gameId) {
                    qp.push(`games=${encodeURIComponent(gameId)}`);
                }
                qp.push(`status=active`);

                // Handle different formats based on action type
                if (action === "ad") {
                    // For ad creation, include the formatted adsets
                    if (formattedAdsets.length) {
                        qp.push(`adsets=${encodeURIComponent(JSON.stringify(formattedAdsets))}`);
                    } else {
                        qp.push("open=selectAdsets")
                    }
                } else {
                    // For adset creation, use the original format
                    const campaignIds = Array.from(
                        new Set(
                            selectedCampaignRows
                                .map((k) => k.split("|||")[0])
                                .filter(Boolean)
                        )
                    );
                    if (campaignIds.length) {
                        qp.push(`campaign_ids=${campaignIds.join(",")}`);
                    } else {
                        qp.push("open=selectCampaigns")
                    }
                }
                // Use the fetched adIds instead of selectedCreatives
                if (adIds.length) {
                    qp.push(`ad_ids=${adIds.join(",")}`);
                }

                const target = `${origin}/fb/${path}/?${qp.join("&")}`;
                window.open(target, "_blank", "noopener,noreferrer");
                return;
            }
            if (action === "variant" && selectedVariant) {
                const rawBase = process.env.NEXT_PUBLIC_URL_CREATIVE ?? "";
                const base = (() => {
                    try {
                        return new URL(rawBase).origin;
                    } catch {
                        const m = rawBase.match(/^https?:\/\/[^/]+/);
                        return m ? m[0] : rawBase;
                    }
                })();
                const meta =
                    colHeaders.find((c) => c.creative_name === selectedVariant)?.project_id ?? selectedVariant;

                const variantUrl = base + `/banner-creator/${encodeURIComponent(
                    meta
                )}`;
                window.open(variantUrl, "_blank", "noopener,noreferrer");
                return;
            }
        } catch (e) {
            console.error("Failed to build navigation URL:", e);
        }
    };

    // ------- layout helpers -------
    const STICKY_COL_W = 245;
    const COL_MIN_W = 171;
    const GAP = 14;
    const maxHeight = 800;

    // Calculate grid width inside the bordered scroller.
    // We subtract 32px (p-4 left + right) from the measured container width so the scroller fits the card.
    const scrollerWidth = containerWidth ? `${containerWidth - 22}px` : "100%";

    return (
        <div>
            <Header />

            <div className="min-h-screen bg-[#FAF9F1] p-6">
                <div className="space-y-6">
                    {/* Filter */}
                    <CreativeTrackingFilter date={date} onDateChange={setDate} onFilter={handleFilter} />

                    {/* Selection Bar */}
                    <div className="bg-muted/30 mx-4 my-4 rounded-xl">
                        <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 font-bold text-gray-500">
                                    <Edit2Icon className="w-5 h-5" />
                                    <span>{selectionCount} Creatives Selected</span>
                                </div>

                                <div className="flex items-center gap-4">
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
                                                            {AVAILABLE_METRICS.find((m) => m.id === metric)?.name ?? metric}
                                                        </Badge>
                                                    ))}
                                                </div>
                                                <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>

                                        <PopoverContent className="w-[600px] p-4">
                                            <div className="space-y-2">
                                                <div className="flex items-center px-2 pb-2 border-b">
                                                    <input
                                                        type="text"
                                                        placeholder="Search metrics..."
                                                        className="flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                                        value={metricQuery}
                                                        onChange={(e) => setMetricQuery(e.target.value)}
                                                    />
                                                </div>

                                                {/* Filter metrics by name or id (case-insensitive) */}
                                                {(() => {
                                                    const q = metricQuery.trim().toLowerCase();
                                                    const filtered =
                                                        q.length === 0
                                                            ? AVAILABLE_METRICS
                                                            : AVAILABLE_METRICS.filter(
                                                                (m) =>
                                                                    m.name.toLowerCase().includes(q) ||
                                                                    m.id.toLowerCase().includes(q)
                                                            );

                                                    return (
                                                        <div className="space-y-1">
                                                            {filtered.map((metric) => (
                                                                <div
                                                                    key={metric.id}
                                                                    className={cn(
                                                                        "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm cursor-pointer hover:bg-gray-100",
                                                                        selectedMetrics.includes(metric.id) && "bg-blue-50"
                                                                    )}
                                                                    onClick={() => {
                                                                        setSelectedMetrics((prev) => {
                                                                            const current = Array.isArray(prev) ? [...prev] : [];
                                                                            const i = current.indexOf(metric.id);
                                                                            if (i === -1) return [...current, metric.id];
                                                                            current.splice(i, 1);
                                                                            return current;
                                                                        });
                                                                    }}
                                                                >
                                                                    <div
                                                                        className={cn(
                                                                            "h-4 w-4 border rounded flex items-center justify-center",
                                                                            selectedMetrics.includes(metric.id) && "bg-blue-500 border-blue-500"
                                                                        )}
                                                                    >
                                                                        {selectedMetrics.includes(metric.id) && (
                                                                            <CheckIcon className="h-3 w-3 text-white" />
                                                                        )}
                                                                    </div>
                                                                    <span>{metric.name}</span>
                                                                </div>
                                                            ))}

                                                            {/* Optional: empty state */}
                                                            {filtered.length === 0 && (
                                                                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                                                    No metric found.
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                </div>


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

                    {/* Loading / error */}
                    {loading && <div className="text-sm text-gray-500">Loading…</div>}
                    {loadError && <div className="text-sm text-red-600">Error: {loadError}</div>}

                    {/* Matrix */}
                    <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
                        <div ref={containerRef} className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                            <div className="relative">
                                <div
                                    ref={scrollContainerRef}
                                    className="overflow-auto rounded-md border border-gray-200 bg-white"
                                    style={{ width: scrollerWidth, maxHeight }}
                                >
                                    <div
                                        className="grid gap-3 w-max"
                                        style={{
                                            // +1 for the "Total" column after the sticky left column
                                            gridTemplateColumns: `${STICKY_COL_W}px minmax(${COL_MIN_W}px, max-content) repeat(${colHeaders.length}, minmax(${COL_MIN_W}px, max-content))`,
                                        }}
                                    >
                                        {/* Corner cell with diagonal division */}
                                        <div className="sticky top-0 left-0 z-30 bg-[#FAF9F1] font-semibold text-gray-600 relative border-b border-r border-[#2A2B36] h-[200px] overflow-hidden">
                                            {/* Diagonal line */}
                                            <div
                                                className="absolute inset-0"
                                                style={{
                                                    background: `linear-gradient(to top right, 
                                                    #FAF9F1 calc(50% - 1px), 
                                                    #2A2B36 calc(50% - 1px), 
                                                    #2A2B36 calc(50% + 1px), 
                                                    #FAF9F1 calc(50% + 1px)
                                                )`,
                                                }}
                                            />
                                            <div className="absolute bottom-5 left-5 text-xl font-semibold">
                                                Campaign / Adset
                                            </div>
                                            <div className="absolute top-10 right-5 text-xl font-semibold">
                                                Creative
                                            </div>
                                        </div>

                                        <div className="sticky top-0 z-20 bg-[#FAF9F1] text-white border-b border-[#2A2B36] rounded-b-none p-3 min-w-[133px]"></div>

                                        {colHeaders.map((c) => (
                                            <div
                                                key={`hdr-${c.creative_name}`}
                                                className={cn(
                                                    "sticky top-0 z-20 border-b border-[#2A2B36] rounded-b-none p-3 min-w-[133px] transition-colors duration-75",
                                                    hoveredCreativeName === c.creative_name
                                                        ? "bg-blue-100"
                                                        : "bg-[#F6F3E9]"
                                                )}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <div
                                                            title={`${c.creative_name}`}
                                                            className="
                                                                text-sm
                                                                font-semibold
                                                                text-gray-600
                                                                leading-tight
                                                                max-w-[180px]
                                                                break-words
                                                                line-clamp-1
                                                                overflow-hidden
                                                            "
                                                        >
                                                            {c.creative_name}
                                                        </div>
                                                        <div className="text-[10px] text-gray-500">Ad ID: {c.ad_ids[0]}</div>
                                                        {c.type?.toLowerCase() === "image" ? (
                                                            <div
                                                                className="
                                                                    text-[10px]
                                                                    text-gray-500
                                                                    max-w-[180px]
                                                                    break-words
                                                                    overflow-hidden
                                                                    line-clamp-1
                                                                "
                                                                title={c.project_id ?? ""}
                                                            >
                                                                Project id: {c.project_id}
                                                            </div>
                                                        ) : null}
                                                    </div>

                                                    {action === "variant" &&
                                                        c.type?.toLowerCase() === "image" &&
                                                        hasNonEmptyMeta(c.project_id) ? (
                                                        <button
                                                            type="button"
                                                            aria-pressed={selectedVariant === c.creative_name}
                                                            onClick={() =>
                                                                setSelectedVariant((prev) =>
                                                                    prev === c.creative_name ? null : c.creative_name
                                                                )
                                                            }
                                                            className={cn(
                                                                "h-5 w-5 rounded-full border",
                                                                selectedVariant === c.creative_name
                                                                    ? "bg-[#4A4AFF] border-[#4A4AFF]"
                                                                    : "bg-white border-[#3A3B46] hover:bg-gray-100"
                                                            )}
                                                            title="Select this creative for Variant creation"
                                                        />
                                                    ) : action === "adset" || action === "ad" ? (
                                                        <Checkbox
                                                            className="border-[#3A3B46]"
                                                            checked={selectedCreatives.includes(c.creative_name)}
                                                            onCheckedChange={(checked) => toggleCreative(c.creative_name, c.ad_ids, checked)}
                                                        />
                                                    ) : null}
                                                </div>

                                                <div className="mt-3 w-[154px] h-[108px] rounded-lg overflow-hidden relative">
                                                    {c.preview_url ? (
                                                        <>
                                                            <img
                                                                src={c.preview_url}
                                                                alt={c.creative_name || "Creative preview"}
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {
                                                                    const target = e.target as HTMLImageElement;
                                                                    target.style.display = "none";
                                                                    target.parentElement!.classList.add("bg-[#2A2B36]");
                                                                }}
                                                            />
                                                            {/* Optional video overlay; ensure PlayIcon exists or swap to another icon */}
                                                            {c.type === "video" && (
                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                                    <PlayIcon className="w-12 h-12 text-white opacity-80" />
                                                                </div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full bg-[#2A2B36] flex items-center justify-center">
                                                            {c.type === "video" && <PlayIcon className="w-12 h-12 text-white/50" />}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}

                                        {/* OPTIONAL: a "Total" row (per-creative totals) — uncomment if you want it visible */}
                                        <div className="sticky left-0 bg-[#FAF9F1] px-3 py-2 font-semibold border-r border-[#2A2B36] min-w-[245px]"></div>
                                        <div className="bg-[#FAF9F1] text-black border px-3 min-w-[168px]">
                                            <div className="h-full flex items-center justify-center text-center py-2">
                                                <span className="text-lg font-semibold">Total</span>
                                            </div>
                                        </div>
                                        {colHeaders.map((c) => (
                                            <div
                                                key={`total-row-${c.creative_name}`}
                                                className={cn(
                                                    "text-black border border-gray-200 rounded px-3 py-2 text-sm min-w-[168px] transition-colors duration-75",
                                                    hoveredCreativeName === c.creative_name
                                                        ? "bg-blue-100"
                                                        : "bg-[#FAF9F1]"
                                                )}
                                            >
                                                {renderAllSelected(selectedMetrics, creativeTotals[c.creative_name.toLocaleLowerCase()] as unknown as Record<string, number | null>)}
                                            </div>
                                        ))}

                                        {/* Data rows */}
                                        {rowHeaders.map(({ campaign_id, campaign_name, adset_id, adset_name }) => {
                                            const rk = rowKey(campaign_id, adset_id);
                                            const cmpId = `cmp-${rk}`;
                                            const adsId = `ads-${rk}`;

                                            return (
                                                <Fragment key={`row-${rk}`}>
                                                    {/* Row header (sticky left) */}
                                                    <div
                                                        className={cn(
                                                            "sticky left-0 z-10 border-r border-[#2A2B36] px-3 py-2 text-sm space-y-1 min-w-[245px] transition-colors duration-75",
                                                            hoveredRowKey === rk
                                                                ? "bg-blue-100"
                                                                : "bg-[#FAF9F1]"
                                                        )}
                                                    >
                                                        {/* Campaign row */}
                                                        <div className="flex items-start gap-2 text-gray-700 overflow-hidden">
                                                            <div className="flex-grow overflow-hidden">
                                                                <label htmlFor={cmpId} className="flex items-start gap-4">
                                                                    <span className="font-medium w-[56px] flex-shrink-0">
                                                                        Campaign:
                                                                    </span>

                                                                    <span
                                                                        className="
                                                                            flex-1
                                                                            max-w-[260px]
                                                                            break-words
                                                                            line-clamp-3
                                                                            overflow-hidden
                                                                        "
                                                                        title={campaign_name}
                                                                    >
                                                                        {campaign_name}
                                                                    </span>
                                                                </label>
                                                            </div>
                                                            {action === "adset" && (
                                                                <div className="flex-shrink-0 pt-1">
                                                                    <Checkbox
                                                                        id={cmpId}
                                                                        className="border-[#3A3B46]"
                                                                        checked={selectedCampaignRows.includes(rk)}
                                                                        onCheckedChange={(checked) => toggleCampaignRow(rk, checked)}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Adset row */}
                                                        <div className="flex items-start gap-2 text-gray-700">
                                                            <div className="flex-grow overflow-hidden">
                                                                <label htmlFor={adsId} className="flex items-baseline gap-2">
                                                                    <span className="font-medium w-[56px] flex-shrink-0">
                                                                        Adset:
                                                                    </span>

                                                                    <span
                                                                        className="
                                                                            flex-1
                                                                            max-w-[260px]
                                                                            break-words
                                                                            line-clamp-3
                                                                            overflow-hidden
                                                                            pr-8
                                                                        "
                                                                        title={adset_name}
                                                                    >
                                                                        {adset_name}
                                                                    </span>
                                                                </label>
                                                            </div>
                                                            {action === "ad" && (
                                                                <div className="flex-shrink-0 pt-1">
                                                                    <Checkbox
                                                                        id={adsId}
                                                                        className="border-[#3A3B46]"
                                                                        checked={selectedAdsetRows.includes(rk)}
                                                                        onCheckedChange={(checked) => toggleAdsetRow(rk, checked)}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* NEW: Total column cell for this row */}
                                                    <div
                                                        className={cn(
                                                            "text-white border border-gray-200 rounded px-3 py-2 text-sm min-w-[168px] transition-colors duration-75",
                                                            hoveredRowKey === rk
                                                                ? "bg-blue-100"
                                                                : "bg-[#FAF9F1]"
                                                        )}
                                                    >
                                                        {renderAllSelected(selectedMetrics, adsetTotals[String(adset_id)] as unknown as Record<string, number | null>)}
                                                    </div>

                                                    {/* Cells per creative */}
                                                    {
                                                        colHeaders.map((c) => {
                                                            const metrics = metricsMap.get(`${rk}::${c.creative_name.toLocaleLowerCase()}`);
                                                            const isRowOrColumnHovered = hoveredRowKey === rk || hoveredCreativeName === c.creative_name;
                                                            const isDirectlyHovered = hoveredRowKey === rk && hoveredCreativeName === c.creative_name;
                                                            return (
                                                                <div
                                                                    key={`cell-${rk}-${c.creative_name.toLocaleLowerCase()}`}
                                                                    className={cn(
                                                                        "rounded px-3 py-2 text-sm min-w-[168px] cursor-pointer",
                                                                        isDirectlyHovered
                                                                            ? "bg-blue-50 border-2 border-blue-400 transition-all duration-75"
                                                                            : isRowOrColumnHovered
                                                                                ? "bg-blue-50 border border-gray-200 transition-colors duration-75"
                                                                                : "bg-white border border-gray-200 transition-colors duration-75"
                                                                    )}
                                                                    onMouseEnter={() => {
                                                                        setHoveredRowKey(rk);
                                                                        setHoveredCreativeName(c.creative_name);
                                                                    }}
                                                                    onMouseLeave={() => {
                                                                        setHoveredRowKey(null);
                                                                        setHoveredCreativeName(null);
                                                                    }}
                                                                >
                                                                    {renderAllSelected(selectedMetrics, metrics)}
                                                                </div>
                                                            );
                                                        })
                                                    }
                                                </Fragment>
                                            );
                                        })}

                                        {/* Loading indicator for infinite scroll */}
                                        {loadingMoreAdsets && (
                                            <Fragment>
                                                <div className="sticky left-0 bg-[#FAF9F1] border-r border-[#2A2B36] px-3 py-4 text-sm min-w-[245px]">
                                                    <div className="flex items-center justify-center text-gray-500">
                                                        <span>Loading more adsets...</span>
                                                    </div>
                                                </div>
                                                <div className="bg-[#FAF9F1] text-white border border-gray-200 rounded px-3 py-4 text-sm min-w-[168px]">
                                                    <div className="flex items-center justify-center text-gray-500">
                                                        <span>Loading...</span>
                                                    </div>
                                                </div>
                                                {colHeaders.map((c) => (
                                                    <div
                                                        key={`loading-${c.creative_name}`}
                                                        className="bg-white border border-gray-200 rounded px-3 py-4 text-sm min-w-[168px]"
                                                    >
                                                        <div className="flex items-center justify-center text-gray-400">
                                                            <span>–</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </Fragment>
                                        )}

                                        {/* End of data indicator */}
                                        {!hasMoreAdsets && rowHeaders.length > 0 && (
                                            <Fragment>
                                                <div className="sticky left-0 bg-[#FAF9F1] border-r border-[#2A2B36] px-3 py-2 text-sm min-w-[245px]">
                                                    <div className="flex items-center justify-center text-gray-400 text-xs">
                                                        <span>All {adsetTotal} adsets loaded</span>
                                                    </div>
                                                </div>
                                                <div className="bg-[#FAF9F1] text-white border border-gray-200 rounded px-3 py-2 text-sm min-w-[168px]"></div>
                                                {colHeaders.map((c) => (
                                                    <div
                                                        key={`end-${c.creative_name}`}
                                                        className="bg-white border border-gray-200 rounded px-3 py-2 text-sm min-w-[168px]"
                                                    ></div>
                                                ))}
                                            </Fragment>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* ===== Pagination Footer (bottom of matrix) ===== */}
                            <div className="flex justify-between items-center p-4 border-t border-gray-200">
                                <div className="text-sm text-gray-600">
                                    Showing {rowHeaders.length} of {adsetTotal} adsets
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="rows-per-page" className="text-sm font-medium">
                                            Creative per page
                                        </Label>
                                        <Select value={creativePageSize.toString()} onValueChange={handleLimit}>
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

                                    <div className="text-sm">Page {creativePage} of {totalCreativePages}</div>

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
                                            disabled={creativePage >= totalCreativePages || loading || !lastApplied}
                                        >
                                            <span className="sr-only">Go to next page</span>
                                            <ChevronRightIcon className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="h-8 w-8 p-0"
                                            onClick={(e) => handlePage(e, totalCreativePages)}
                                            disabled={creativePage >= totalCreativePages || loading || !lastApplied}
                                        >
                                            <span className="sr-only">Go to last page</span>
                                            <ChevronsRightIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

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
        </div>
    );
};

export default CreativeTrackingSection;
