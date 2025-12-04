"use client"

import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { GameSelector } from "@/components/custom/game-selector";
import { Button } from "@/components/ui/button";
import { useKeys } from "@/providers/keys-provider";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { CountrySelector } from "@/components/custom/country-selector";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
    ChevronDownIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsLeftIcon,
    ChevronsRightIcon,
} from "lucide-react";
import { cn, formatNumberWithThousandSeparator } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { getDetailCampaign, getTrackingCampaignsApi, getTrackingSummaryApi } from "@/lib/api";
import { useFilterTrackingContext } from "./FilterContextTracking";

import { useChartContext } from "./ChartContext";

import { toast } from "sonner";
import { CampaignDetailModal } from "./CampaignDetailModal";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";

import { TagInput } from "@/components/ui/tag-input"
import { MultipleStringInput } from "@/components/custom/campaign-rules/filter-selector";

// MetricCard component - moved to top to fix declaration order
interface MetricCardProps {
    title: string;
    value: number;
    change: number;
    format: 'currency' | 'percentage' | 'number' | 'decimal';
}

const MetricCard = ({ title, value, change, format }: MetricCardProps) => {
    const formatValue = (val: number | null | undefined, type: string) => {
        if (val === null || val === undefined) {
            return "_ _";
        }
        switch (type) {
            case 'currency':
                return new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    maximumFractionDigits: 2
                }).format(val);
            case 'percentage':
                return Number.isFinite(Number(val))
                    ? `${(Number(val) * 100).toFixed(2)}%`
                    : "–"
            case 'number':
                return new Intl.NumberFormat('en-US').format(val);
            case 'decimal':
                return val.toFixed(2);
            default:
                return val.toString();
        }
    };

    return (
        <div className="bg-white dark:bg-input/30 p-4 rounded-lg shadow-sm border border-gray-100 dark:border-input">
            <p className="text-sm text-gray-600 dark:text-gray-200 font-medium">{title}</p>
            <p className="text-2xl font-semibold mt-1">{formatValue(value, format)}</p>
            <div className={`flex items-center mt-2 text-sm font-bold ${change >= 0
                ? 'text-green-700 dark:text-green-500'
                : 'text-red-600 dark:text-red-500'
                }`}>
                <span className="mr-1">
                    {change >= 0 ? '↑' : '↓'}
                </span>
                <h3>{Math.abs(change).toFixed(1)}%</h3>
            </div>
        </div>
    );
};

interface MetricValue {
    value: number;
    change_ratio: number;
}

interface MetricsData {
    current_period: {
        start_date: string;
        end_date: string;
    };
    compare_period: {
        start_date: string;
        end_date: string;
    };
    metrics: {
        impressions: MetricValue;
        clicks: MetricValue;
        ctr: MetricValue;
        spend: MetricValue;
        cpm: MetricValue;
        cpc: MetricValue;
        installs: MetricValue;
        cpi: MetricValue;
        cti: MetricValue;
        conversion_rate?: MetricValue;
        roas?: MetricValue;
        [key: string]: MetricValue | any;
    };
}

// Define interface metric properties
interface CampaignMetrics {
    impressions: number;
    clicks: number;
    ctr: number;
    spend: number;
    cpm: number;
    cpc: number;
    installs: number;
    cpi: number;
    cti: number;
    roas?: number;
    [key: string]: number | any;
}

// Define interface each campaign item
interface CampaignItem {
    campaign_id: string;
    campaign_name: string;
    adset_id?: string;
    adset_name?: string;
    ad_id?: string;
    ad_name?: string;
    status: string;
    metrics: CampaignMetrics;
}

// Define interface for pagination metadata
interface PaginationMetadata {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
}

// Define interface for the entire campaign response
interface CampaignResponse {
    metadata: PaginationMetadata;
    items: CampaignItem[];
}

interface PageChangeEvent {
    preventDefault: () => void;
}

export const FormFilter = () => {
    const router = useRouter();
    const [gameIdSelected, setGameIdSelected] = useState<string>("");
    const [platform, setPlatform] = useState<string>("all");
    const [country, setCountry] = useState<string>("all");
    const [status, setStatus] = useState<string>("all");
    const [campaignDetail, setCampaignDetail] = useState<any>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);

    const { filters, setFilters } = useFilterTrackingContext();

    const handleFilterChange = (newFilters: Record<string, any>) => {
        setFilters((prevFilters) => ({
            ...prevFilters,
            ...newFilters
        }));
    }

    const { keys } = useKeys();

    const games = keys.games;
    const countries = keys.countries;

    const searchParams = useSearchParams();
    const params = new URLSearchParams(searchParams.toString());
    const defaultFromDate = addDays(new Date(), -7);

    const gameId = params.get("gameId") ?? "";
    const from_date = params.get("from") ? new Date(params.get("from")!) : defaultFromDate;
    const to_date = params.get("to") ? new Date(params.get("to")!) : new Date();


    // region useState
    const [date, setDate] = useState<DateRange | undefined>({
        from: filters.date.from, // 90 days ago
        to: filters.date.to, // today
    });
    const [campaignNamesContains, setcampaignNamesContains] = useState<string[]>([])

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

    const filteredCountries = useMemo(() => {
        if (
            Array.isArray(countries) &&
            Array.isArray(workspace?.manageCountries)
        ) {
            return countries.filter(
                (country: any) =>
                    workspace.manageCountries.includes(country.code)
            );
        }
        return [];
    }, [countries, workspace?.manageCountries]);

    const [metricsData, setMetricsData] = useState<MetricsData>({
        current_period: {
            start_date: format(from_date, "yyyy-MM-dd"),
            end_date: format(to_date, "yyyy-MM-dd")
        },
        compare_period: {
            start_date: format(addDays(from_date, -7), "yyyy-MM-dd"),
            end_date: format(addDays(to_date, -7), "yyyy-MM-dd")
        },
        metrics: {
            impressions: {
                value: 0,
                change_ratio: 0
            },
            clicks: {
                value: 0,
                change_ratio: 0
            },
            ctr: {
                value: 0,
                change_ratio: 0
            },
            spend: {
                value: 0,
                change_ratio: 0
            },
            cpm: {
                value: 0,
                change_ratio: 0
            },
            cpc: {
                value: 0,
                change_ratio: 0
            },
            installs: {
                value: 0,
                change_ratio: 0
            },
            cpi: {
                value: 0,
                change_ratio: 0
            },
            cti: {
                value: 0,
                change_ratio: 0
            },
            conversion_rate: {
                value: 0,
                change_ratio: 0
            },
            roas: {
                value: 0,
                change_ratio: 0
            }
        }
    });
    // endregion

    // region campaigns data
    const [campaignResponse, setCampaignResponse] = useState<CampaignResponse>({
        metadata: {
            page: 1,
            page_size: 10,
            total_items: 15,
            total_pages: 1
        },
        items: [
            // {
            //     campaign_id: "1",
            //     campaign_name: "Summer Game Promotion",
            //     status: "active",
            //     metrics: {
            //         impressions: 543210,
            //         clicks: 21987,
            //         ctr: 4.05,
            //         spend: 5432.10,
            //         cpm: 10.21,
            //         cpc: 0.25,
            //         installs: 4328,
            //         cpi: 1.26,
            //         cti: 1.26,
            //         roas: 3.2
            //     }
            // }
        ]
    });

    const [sortField, setSortField] = useState<string>("campaign_name");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
    const [limit, setLimit] = useState<number>(10);
    // endregion

    // Call API only on initial page load and when Apply button is clicked
    useEffect(() => {
        if (filters) {
            if (filters.date) {
                setDate(filters.date);
            }

            if (filters.gameId !== undefined) {
                setGameIdSelected(filters.gameId);
            }

            if (filters.platform !== undefined) {
                setPlatform(filters.platform);
            }

            if (filters.country !== undefined) {
                setCountry(filters.country);
            }

            if (filters.status !== undefined) {
                setStatus(filters.status);
            }
        }
        fetchData();
    }, []); // Empty dependency array means this runs once on mount

    function formatCurrency(
        amount: number,
        showDecimal: boolean = true,
        locale: string = "en-US",
        currency: string = "USD",
    ): string {
        if (isNaN(amount)) return "";

        // If amount is an integer or has only .00, show no decimals
        const isWhole = Number.isInteger(amount) || (amount * 100) % 100 === 0;
        const minFrac = showDecimal && !isWhole ? 2 : 0;
        const maxFrac = showDecimal && !isWhole ? 2 : 0;

        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            minimumFractionDigits: minFrac,
            maximumFractionDigits: maxFrac,
        }).format(amount);
    }

    const fetchMetricsData = async () => {
        try {
            const fromDate = date?.from ? format(date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = date?.to ? format(date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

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

            const response = await getTrackingSummaryApi({
                startDate: fromDate,
                endDate: toDate,
                compareStartDate: format(addDays(new Date(fromDate), -1), "yyyy-MM-dd"),
                compareEndDate: format(addDays(new Date(toDate), -1), "yyyy-MM-dd"),
                app: gameIdSelected !== undefined ? gameIdSelected : undefined,
                platform: platform === "all" ? undefined : platform,
                country: country === "all" ? undefined : country,
                deliveryStatus: status === "all" ? undefined : status,
                campaignNamesContains: campaignNamesContains.length > 0 ? campaignNamesContains : undefined,
                adAccountIds: adAccountIds,
            });

            return response;
        } catch (error) {
            console.error("Error fetching metrics data:", error);
            return null;
        }
    };

    // Update fetchCampaignsData to accept a page parameter
    const fetchCampaignsData = async (pageOverride?: number) => {
        try {
            const fromDate = date?.from ? format(date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
            const toDate = date?.to ? format(date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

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

            const response = await getTrackingCampaignsApi({
                startDate: fromDate,
                endDate: toDate,
                app: gameIdSelected !== undefined ? gameIdSelected : undefined,
                platform: platform === "all" ? undefined : platform,
                country: country === "all" ? undefined : country,
                deliveryStatus: status === "all" ? undefined : status,
                campaignNamesContains: campaignNamesContains.length > 0 ? campaignNamesContains : undefined,
                page: pageOverride ?? campaignResponse.metadata.page,
                pageSize: limit,
                sortBy: sortField,
                sortOrder: sortDirection,
                entityTypes: selectedEntityTypes,
                adAccountIds: adAccountIds,
            });
            console.log("Campaigns Response:", response);

            return response;
        } catch (error) {
            console.error("Error fetching campaigns data:", error);
        }
    };

    // Update fetchData to accept a page parameter
    const fetchData = async (pageOverride?: number) => {
        try {
            //  Fetch metrics data
            const metricsResponse = await fetchMetricsData();
            if (!metricsResponse) {
                console.error("No metrics data found");
                return;
            }
            const sanitizedMetrics = { ...metricsResponse };
            Object.keys(sanitizedMetrics.metrics).forEach((key) => {
                if (!sanitizedMetrics.metrics[key]) {
                    sanitizedMetrics.metrics[key] = { value: null, change_ratio: null };
                }
            });
            setMetricsData(sanitizedMetrics);

            // Fetch campaign data
            const campaignsResponse = await fetchCampaignsData(pageOverride);
            if (campaignsResponse) {
                setCampaignResponse(campaignsResponse);
            } else {
                // Handle case when API returns no data
                setCampaignResponse({
                    metadata: {
                        page: 1,
                        page_size: limit,
                        total_items: 0,
                        total_pages: 1
                    },
                    items: []
                });
            }
        } catch (error) {
            console.error("Error fetching initial data:", error);
        }
    };

    const handleDate = (date?: DateRange) => {
        setDate(date);
    };

    const handleChangeGame = (gameId: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("gameId", gameId);
        window.history.pushState({}, "", url.toString());
        setGameIdSelected(gameId)
    };

    const handleChangeCountry = (country: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("country", country);
        window.history.pushState({}, "", url.toString());
        setCountry(country)
    };

    const { refreshChartData } = useChartContext();

    // In handleFilter, call fetchData(1) to always use page 1
    const handleFilter = async () => {
        try {
            // Show loading state
            const loadingToast = toast.loading("Updating data...");

            // Fetch form data with page 1
            await fetchData(1);

            // Update filters
            handleFilterChange({
                date,
                gameId: gameIdSelected,
                platform,
                status,
                country,
                selectedEntityTypes,
                campaignNamesContains,
            });

            // Explicitly await chart refresh
            console.log("Triggering chart refresh");
            setTimeout(async () => {
                await refreshChartData();
                toast.dismiss(loadingToast);
                toast.success("Data updated successfully");
            }, 100);

            // Show success message
            toast.dismiss(loadingToast);
            toast.success("Data updated successfully");

        } catch (error) {
            console.error("Error in handleFilter:", error);
            toast.error("Failed to update data");
        }
    };

    const handleSort = (field: string) => {
        let newSortDirection: "desc" | "asc" = "desc";

        if (sortField === field) {
            newSortDirection = sortDirection === "asc" ? "desc" : "asc";
        } else {
            newSortDirection = "asc";
        }

        setSortField(field);
        setSortDirection(newSortDirection);

        const sortedItems = [...campaignResponse.items].sort((a, b) => {
            const multiplier = newSortDirection === "asc" ? -1 : 1;

            if (field === "campaign_name") {
                return multiplier * a.campaign_name.localeCompare(b.campaign_name);
            } else if (field === "status") {
                return multiplier * a.status.localeCompare(b.status);
            } else {
                const fieldParts = field.split(".");
                if (fieldParts.length === 2 && fieldParts[0] === "metrics") {
                    const metricField = fieldParts[1];
                    return multiplier * (a.metrics[metricField] - b.metrics[metricField]);
                }
                return 0;
            }
        });

        setCampaignResponse({
            ...campaignResponse,
            items: sortedItems
        });
    };

    const handlePage = (e: PageChangeEvent, pageNumber: number): void => {
        e.preventDefault();

        (async () => {
            try {
                const fetchWithNewPage = async () => {
                    const fromDate = date?.from ? format(date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
                    const toDate = date?.to ? format(date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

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

                    return await getTrackingCampaignsApi({
                        startDate: fromDate,
                        endDate: toDate,
                        app: gameIdSelected !== undefined ? gameIdSelected : undefined,
                        platform: platform === "all" ? undefined : platform,
                        country: country === "all" ? undefined : country,
                        deliveryStatus: status === "all" ? undefined : status,
                        campaignNamesContains: campaignNamesContains.length > 0 ? campaignNamesContains : undefined, // Updated parameter
                        page: pageNumber,
                        pageSize: limit,
                        sortBy: sortField,
                        sortOrder: sortDirection,
                        entityTypes: selectedEntityTypes,
                        adAccountIds: adAccountIds,
                    });
                };

                const campaignsResponse = await fetchWithNewPage();
                if (campaignsResponse) {
                    setCampaignResponse(campaignsResponse);
                }
            } catch (error) {
                console.error("Error fetching campaign data after page change:", error);
            }
        })();

        setCampaignResponse({
            ...campaignResponse,
            metadata: {
                ...campaignResponse.metadata,
                page: pageNumber - 1
            }
        });
    };

    const handleLimit = (value: string): void => {
        const newLimit = Number(value);
        setLimit(newLimit);
        const newPage = 1;
        const newTotalPages = Math.ceil(campaignResponse.metadata.total_items / newLimit);

        setCampaignResponse({
            ...campaignResponse,
            metadata: {
                ...campaignResponse.metadata,
                page: newPage,
                page_size: newLimit,
                total_pages: newTotalPages
            }
        });

        (async () => {
            try {
                const fetchWithNewLimit = async () => {
                    const fromDate = date?.from ? format(date.from, "yyyy-MM-dd") : format(defaultFromDate, "yyyy-MM-dd");
                    const toDate = date?.to ? format(date.to, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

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

                    return await getTrackingCampaignsApi({
                        startDate: fromDate,
                        endDate: toDate,
                        app: gameIdSelected !== undefined ? gameIdSelected : undefined,
                        platform: platform === "all" ? undefined : platform,
                        country: country === "all" ? undefined : country,
                        deliveryStatus: status === "all" ? undefined : status,
                        campaignNamesContains: campaignNamesContains.length > 0 ? campaignNamesContains : undefined, // Updated parameter
                        page: newPage,
                        pageSize: newLimit,
                        sortBy: sortField,
                        sortOrder: sortDirection,
                        entityTypes: selectedEntityTypes,
                        adAccountIds: adAccountIds,
                    });
                };

                const campaignsResponse = await fetchWithNewLimit();
                if (campaignsResponse) {
                    setCampaignResponse(campaignsResponse);
                }
            } catch (error) {
                console.error("Error fetching campaign data after limit change:", error);
            }
        })();
    };

    const [isLoading, setIsLoading] = useState(false);

    const handViewCampaignDetail = async (campaignId: string) => {
        setIsLoading(true);
        try {
            const response = await getDetailCampaign({ campaignId });
            if (!response) {
                throw new Error("No campaign data found");
            }

            setCampaignDetail(response);
            setShowDetailModal(true);

            toast.success("Campaign details loaded successfully");
        } catch (error) {
            console.error("Error fetching campaign details:", error);
            toast.error("Failed to load campaign details");
        } finally {
            setIsLoading(false);
        }
    };

    // Define options for entity types
    const entityTypeOptions: MultiSelectOption[] = [
        { label: "Campaign", value: "campaign" },
        { label: "Adset", value: "adset" },
        { label: "Ad", value: "ad" },
    ];

    // State for selected entity types
    const [selectedEntityTypes, setSelectedEntityTypes] = useState<string[]>(["campaign"]);

    // Add function to handle campaign selection
    const handleCampaignSelection = (campaignId: string) => {
        setSelectedCampaigns(prev => {
            if (prev.includes(campaignId)) {
                return prev.filter(id => id !== campaignId);
            } else {
                return [...prev, campaignId];
            }
        });
    };

    // Add function to select all campaigns
    const handleSelectAllCampaigns = () => {
        if (selectedCampaigns.length === campaignResponse.items.length) {
            setSelectedCampaigns([]);
        } else {
            setSelectedCampaigns(campaignResponse.items.map(item => item.campaign_id));
        }
    };

    return (
        <div>
            <CampaignDetailModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                campaign={campaignDetail}
            />
            <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
                <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                    <div className="flex flex-wrap gap-4">
                        <div className="flex flex-col min-w-[240px]">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200     pb-[4px]">
                                Time frame
                            </label>
                            <DatePickerWithRange dateDefault={date} handleDate={handleDate} className="h-full" />
                        </div>
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200     pb-[4px]">
                                Game
                            </label>
                            <GameSelector games={filteredGames} handleChangeGame={handleChangeGame} defaultGameId={gameId} />
                        </div>
                        <div className="flex flex-col min-w-[100px] md:max-w-[150px] lg:max-w-[300px]">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200     pb-[4px]">
                                Platform
                            </label>
                            <Select value={platform} onValueChange={setPlatform}>
                                <SelectTrigger className="dark:bg-input/40 dark:border-input h-full">
                                    <SelectValue placeholder="Select platform" />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-background dark:border-input">
                                    <SelectItem value="ios" className="dark:text-foreground dark:focus:bg-accent/50">IOS</SelectItem>
                                    <SelectItem value="and" className="dark:text-foreground dark:focus:bg-accent/50">AND</SelectItem>
                                    <SelectItem value="all" className="dark:text-foreground dark:focus:bg-accent/50">All</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col min-w-[100px] md:max-w-[150px]">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200     pb-[4px]">
                                Delivery Status
                            </label>
                            <Select value={status} onValueChange={setStatus}>
                                <SelectTrigger className="dark:bg-input/40 dark:border-input h-full">
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent className="dark:bg-background dark:border-input">
                                    <SelectItem value="active" className="dark:text-foreground dark:focus:bg-accent/50">Active</SelectItem>
                                    <SelectItem value="inactive" className="dark:text-foreground dark:focus:bg-accent/50">Inactive</SelectItem>
                                    <SelectItem value="all" className="dark:text-foreground dark:focus:bg-accent/50">All</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200     pb-[4px]">
                                Country
                            </label>
                            <CountrySelector
                                countries={filteredCountries}
                                handleChangeCountry={handleChangeCountry}
                                defaultCountry={country}
                            />
                        </div>
                        <div className="flex flex-col min-w-[120px] md:max-w-[300px]">
                            <MultipleStringInput
                                filterLabel={'Search Campaigns'}
                                placeholder={'Campaign name contains...'}
                                value={campaignNamesContains as string[]}
                                onChange={(value) => setcampaignNamesContains(value as string[])}
                            />
                        </div>
                        <div className="flex flex-col min-w-[180px] md:max-w-[320px] h-full">
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-200 pb-[5px]">
                                Group by
                            </label>
                            <MultiSelect
                                options={entityTypeOptions}
                                values={selectedEntityTypes}
                                onChange={setSelectedEntityTypes}
                                placeholder="Select entity types..."
                                searchPlaceholder="Search entity types..."
                                className="w-full h-full"
                            />
                        </div>
                        <div className="flex flex-col min-w-[120px] items-center justify-end">
                            <Button onClick={handleFilter} className="h-10 font-bold">Apply</Button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="bg-muted/30 mx-4 my-4 flex flex-col gap-4 rounded-xl">
                <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
                    <div className="flex flex-col lg:flex-row gap-4">
                        {/* Metrics Cards - Full width on small screens, half width on large screens */}
                        <div className="w-full lg:w-1/3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                                <MetricCard
                                    title="Total Spend"
                                    value={metricsData.metrics.spend.value}
                                    change={metricsData.metrics.spend.change_ratio}
                                    format="currency"
                                />
                                <MetricCard
                                    title="Impressions"
                                    value={metricsData.metrics.impressions.value}
                                    change={metricsData.metrics.impressions.change_ratio}
                                    format="number"
                                />
                                <MetricCard
                                    title="Clicks"
                                    value={metricsData.metrics.clicks.value}
                                    change={metricsData.metrics.clicks.change_ratio}
                                    format="number"
                                />
                                <MetricCard
                                    title="Installs"
                                    value={metricsData.metrics.installs.value}
                                    change={metricsData.metrics.installs.change_ratio}
                                    format="number"
                                />
                                <MetricCard
                                    title="CTR"
                                    value={metricsData.metrics.ctr.value}
                                    change={metricsData.metrics.ctr.change_ratio}
                                    format="percentage"
                                />
                                <MetricCard
                                    title="CPM"
                                    value={metricsData.metrics.cpm.value}
                                    change={metricsData.metrics.cpm.change_ratio}
                                    format="currency"
                                />
                                <MetricCard
                                    title="CPC"
                                    value={metricsData.metrics.cpc.value}
                                    change={metricsData.metrics.cpc.change_ratio}
                                    format="currency"
                                />
                                <MetricCard
                                    title="CPI"
                                    value={metricsData.metrics.cpi.value}
                                    change={metricsData.metrics.cpi.change_ratio}
                                    format="currency"
                                />
                                <MetricCard
                                    title="CTI"
                                    value={metricsData.metrics.cti.value}
                                    change={metricsData.metrics.cti.change_ratio}
                                    format="percentage"
                                />
                                {metricsData.metrics.conversion_rate && (
                                    <MetricCard
                                        title="Conversion Rate"
                                        value={metricsData.metrics.conversion_rate.value}
                                        change={metricsData.metrics.conversion_rate.change_ratio}
                                        format="percentage"
                                    />
                                )}
                                {metricsData.metrics.roas && (
                                    <MetricCard
                                        title="ROAS"
                                        value={metricsData.metrics.roas.value}
                                        change={metricsData.metrics.roas.change_ratio}
                                        format="decimal"
                                    />
                                )}
                            </div>
                        </div>

                        {/* Campaign Performance Table Section - Full width on small screens, half width on large screens */}
                        <div className="w-full lg:w-2/3">
                            <div className="light:bg-white relative w-full rounded-xl shadow-md border dark:border-input border-gray-100">
                                <div className="flex justify-between items-center p-4 border-b rounded-t-md">
                                    <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Campaign Performance</h3>
                                    <div className="text-sm text-gray-500">
                                        {format(metricsData.current_period.start_date ? new Date(metricsData.current_period.start_date) : new Date(), "MMM dd, yyyy")} - {format(metricsData.current_period.end_date ? new Date(metricsData.current_period.end_date) : new Date(), "MMM dd, yyyy")}
                                    </div>
                                </div>

                                <ScrollArea className="w-full rounded-md">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="cursor-pointer" onClick={() => handleSort("campaign_name")}>
                                                    <div className="flex flex-nowrap items-center">
                                                        Campaign
                                                        {sortField === "campaign_name" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-8",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer" onClick={() => handleSort("adset_name")}>
                                                    <div className="flex flex-nowrap items-center">
                                                        Adset
                                                        {sortField === "adset_name" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-8",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer" onClick={() => handleSort("ad_name")}>
                                                    <div className="flex flex-nowrap items-center">
                                                        Ad
                                                        {sortField === "ad_name" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-8",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer" onClick={() => handleSort("status")}>
                                                    <div className="flex flex-nowrap items-center">
                                                        Status
                                                        {sortField === "status" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.spend")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        Spend
                                                        {sortField === "metrics.spend" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.impressions")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        Impressions
                                                        {sortField === "metrics.impressions" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.clicks")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        Clicks
                                                        {sortField === "metrics.clicks" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.installs")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        Installs
                                                        {sortField === "metrics.installs" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.ctr")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        CTR
                                                        {sortField === "metrics.ctr" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.cpm")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        CPM
                                                        {sortField === "metrics.cpm" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.cpc")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        CPC
                                                        {sortField === "metrics.cpc" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.cpi")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        CPI
                                                        {sortField === "metrics.cpi" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                                <TableHead className="cursor-pointer text-right" onClick={() => handleSort("metrics.cti")}>
                                                    <div className="flex flex-nowrap items-center justify-end">
                                                        CTI
                                                        {sortField === "metrics.cti" && (
                                                            <ChevronDownIcon className={cn(
                                                                "ml-1 h-4 w-4",
                                                                sortDirection === "desc" && "rotate-180 transform"
                                                            )} />
                                                        )}
                                                    </div>
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {campaignResponse.items.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={8} className="p-10 text-center">
                                                        No data found
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                campaignResponse.items.map((campaign, index) => (
                                                    <TableRow
                                                        key={getUniqueRowKey(campaign)}
                                                        className={index % 2 === 0 ? '' : 'bg-gray-100 dark:bg-input'}
                                                    >
                                                        <TableCell
                                                            className="text-gray-700 dark:text-gray-100 text-base cursor-pointer"
                                                        // onClick={() => handViewCampaignDetail(campaign.campaign_id)}
                                                        >
                                                            {campaign.campaign_name ? campaign.campaign_name : "-"}
                                                        </TableCell>
                                                        <TableCell className="text-gray-700 dark:text-gray-100 text-base cursor-pointer">
                                                            {campaign.adset_name ? campaign.adset_name : "-"}
                                                        </TableCell>
                                                        <TableCell className="text-gray-700 dark:text-gray-100 text-base cursor-pointer">
                                                            {campaign.ad_name ? campaign.ad_name : "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            <span className={`px-2 py-1 rounded-full text-xs ${campaign.status === 'active' ? 'bg-green-100 text-green-800' :
                                                                campaign.status === 'paused' ? 'bg-yellow-100 text-yellow-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                                }`}>
                                                                {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(campaign.metrics.spend)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatNumberWithThousandSeparator(campaign.metrics.impressions)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatNumberWithThousandSeparator(campaign.metrics.clicks)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatNumberWithThousandSeparator(campaign.metrics.installs)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {Number.isFinite(Number(campaign?.metrics?.ctr))
                                                                ? `${(Number(campaign.metrics.ctr) * 100).toFixed(2)}%`
                                                                : "–"}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(campaign.metrics.cpm)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(campaign.metrics.cpc)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatCurrency(campaign.metrics.cpi)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {Number.isFinite(Number(campaign?.metrics?.cti))
                                                                ? `${(Number(campaign.metrics.cti) * 100).toFixed(2)}%`
                                                                : "–"}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                    <ScrollBar orientation="horizontal" />
                                </ScrollArea>

                                <div className="flex justify-between items-center p-4 border-t">
                                    <div className="flex items-center gap-2">
                                        <Label htmlFor="rows-per-page" className="text-sm font-medium">
                                            Rows per page
                                        </Label>
                                        <Select value={limit.toString()} onValueChange={handleLimit}>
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
                                        Page {campaignResponse.metadata.page} of {campaignResponse.metadata.total_pages}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outline"
                                            className="h-8 w-8 p-0"
                                            onClick={(e) => handlePage(e, 1)}
                                            disabled={campaignResponse.metadata.page === 1}
                                        >
                                            <span className="sr-only">Go to first page</span>
                                            <ChevronsLeftIcon className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="h-8 w-8 p-0"
                                            onClick={(e) => handlePage(e, campaignResponse.metadata.page - 1)}
                                            disabled={campaignResponse.metadata.page === 1}
                                        >
                                            <span className="sr-only">Go to previous page</span>
                                            <ChevronLeftIcon className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="h-8 w-8 p-0"
                                            onClick={(e) => handlePage(e, campaignResponse.metadata.page + 1)}
                                            disabled={campaignResponse.metadata.page + 1 > campaignResponse.metadata.total_pages}
                                        >
                                            <span className="sr-only">Go to next page</span>
                                            <ChevronRightIcon className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="h-8 w-8 p-0"
                                            onClick={(e) => handlePage(e, campaignResponse.metadata.total_pages)}
                                            disabled={campaignResponse.metadata.page + 1 > campaignResponse.metadata.total_pages}
                                        >
                                            <span className="sr-only">Go to last page</span>
                                            <ChevronsRightIcon className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Helper function to generate unique row key
const getUniqueRowKey = (campaign: CampaignItem): string => {
    const parts = [
        campaign.campaign_id,
        campaign.adset_id,
        campaign.ad_id
    ].filter(Boolean); // Remove any undefined/null values

    return parts.join(",") || `row-${Math.random()}`; // Fallback to random if no ids
};