/* eslint-disable react/no-unescaped-entities */
"use client";

import { CountrySelector } from "@/components/custom/country-selector";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useApiRule } from '@/lib/hooks/use-api-rule';
import { formatCurrency } from '@/lib/utils';
import { useKeys } from '@/providers/keys-provider';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, RefreshCwIcon, SlidersHorizontalIcon, XCircleIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const ITEMS_PER_PAGE = 20;

interface CampaignItem {
    id: string;
    campaign_name: string;
    platform: string;
    status: string;
    daily_budget: number;
    budget_remaining: number;
    app_code: string;
    country_code: string;
    is_active: boolean;
    objective: string;
    has_cbo?: boolean;
}

interface AdsetItem {
    id: string;
    name: string;
    status: string;
    effective_status: string;
    daily_budget: number;
    lifetime_budget: number;
    budget_remaining: number;
    campaign_id: string;
}

interface PaginatedCampaignsResponse {
    items: CampaignItem[];
    metadata: {
        page: number;
        page_size: number;
        total: number;
        pages: number;
        has_next: boolean;
        has_prev: boolean;
    };
}

interface PaginatedAdsetsResponse {
    items: AdsetItem[];
    metadata: {
        page: number;
        page_size: number;
        total: number;
        pages: number;
        has_next: boolean;
        has_prev: boolean;
    };
}

interface ExpandedCampaignsState {
    [campaignId: string]: {
        isLoading: boolean;
        adsets: AdsetItem[];
        error?: string | null;
        currentPage: number;
        totalPages: number;
        totalItems: number;
    } | undefined;
}

interface CampaignFiltersState {
    search_name: string;
    platform: string;
    objective: string;
    country: string;
    is_active: string;
    has_cbo: string;
}

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

// Function to convert country code to flag emoji
const getFlagEmoji = (countryCode: string): string => {
    if (!countryCode || countryCode.length !== 2) {
        return ''; // Return empty string for invalid codes
    }
    const codePoints = countryCode
        .toUpperCase()
        .split('')
        .map(char => 127397 + char.charCodeAt(0)); // 0x1F1E6 - 65 = 127397
    if (codePoints.some(isNaN) || codePoints.some(cp => cp < 127462 || cp > 127487)) { // Check if characters are A-Z
        return '';
    }
    return String.fromCodePoint(...codePoints);
};

const initialFilters: CampaignFiltersState = {
    search_name: '',
    platform: 'all',
    objective: 'all',
    country: '',
    is_active: 'all',
    has_cbo: 'all',
};

export default function ManageCampaigns() {
    const { getTargetsV1, triggerOptimizerSync } = useApiRule();
    const [campaignsData, setCampaignsData] = useState<PaginatedCampaignsResponse | null>(null);
    const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(true);
    const [campaignsError, setCampaignsError] = useState<string | null>(null);
    const [currentCampaignsPage, setCurrentCampaignsPage] = useState(1);
    const [expandedCampaigns, setExpandedCampaigns] = useState<ExpandedCampaignsState>({});

    const [filters, setFilters] = useState<CampaignFiltersState>(initialFilters);
    const [isFiltersOpen, setIsFiltersOpen] = useState(true);

    const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
    const [isSyncing, setIsSyncing] = useState(false);
    const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const fetchCampaigns = async (page: number, appliedFilters: CampaignFiltersState) => {
        setIsLoadingCampaigns(true);
        setCampaignsError(null);
        try {
            const apiParams: Record<string, any> = {
                page: page,
                page_size: ITEMS_PER_PAGE,
                sort_by: 'date_created',
                sort_order: 'desc',
            };

            if (appliedFilters.search_name) apiParams.search_name = appliedFilters.search_name;
            if (appliedFilters.platform !== 'all') apiParams.platform = appliedFilters.platform;
            if (appliedFilters.objective && appliedFilters.objective !== 'all') {
                apiParams.objective = appliedFilters.objective;
            }
            if (appliedFilters.country) apiParams.country = appliedFilters.country;
            if (appliedFilters.is_active !== 'all') apiParams.is_active = appliedFilters.is_active === 'true';
            if (appliedFilters.has_cbo !== 'all') apiParams.has_cbo = appliedFilters.has_cbo === 'true';

            const response = await getTargetsV1('campaign', apiParams) as unknown as PaginatedCampaignsResponse;
            setCampaignsData(response);
        } catch (error) {
            console.error('Failed to fetch campaigns:', error);
            setCampaignsError('Failed to load campaigns. Please try again.');
            // toast.error('Failed to load campaigns.'); // Commented out for testing removeChild error
        } finally {
            setIsLoadingCampaigns(false);
        }
    };

    useEffect(() => {
        fetchCampaigns(currentCampaignsPage, filters);
        // }, [currentCampaignsPage, filters]); // Keeping filters for now, as user reverted this change. Consider memoizing filters or fetchCampaigns if issues arise.
    }, [currentCampaignsPage, filters]);

    const handleFilterChange = (filterName: keyof CampaignFiltersState, value: string) => {
        setFilters(prev => ({ ...prev, [filterName]: value }));
    };

    const handleApplyFilters = () => {
        setCurrentCampaignsPage(1);
    };

    const handleClearFilters = () => {
        setFilters(initialFilters);
        setCurrentCampaignsPage(1);
    };

    const handleSyncCampaigns = async () => {
        if (isSyncing) return;

        setIsSyncing(true);
        setSyncStatus('syncing');
        if (syncTimeoutRef.current) {
            clearTimeout(syncTimeoutRef.current);
        }

        const syncStartTime = Date.now();

        try {
            await triggerOptimizerSync();
        } catch (error) {
            console.error('triggerOptimizerSync API call failed:', error);
            // toast.error('Failed to sync campaigns/adsets. Please try again.'); // Commented out for testing removeChild error
        }

        const elapsedTime = Date.now() - syncStartTime;
        const remainingDelayToShowSpinner = Math.max(0, 5000 - elapsedTime);

        if (remainingDelayToShowSpinner > 0) {
            await new Promise(resolve => setTimeout(resolve, remainingDelayToShowSpinner));
        }

        setSyncStatus('synced');
        // toast.success('Campaigns/Adsets sync process updated.'); // Commented out for testing removeChild error

        // fetchCampaigns(1, initialFilters); // Commented out for testing removeChild error

        if (syncTimeoutRef.current) {
            clearTimeout(syncTimeoutRef.current);
        }
        syncTimeoutRef.current = setTimeout(() => {
            setSyncStatus('idle');
        }, 3000);

        setIsSyncing(false);
    };

    const handleToggleAdsets = async (campaignId: string) => {
        const isExpanded = !!expandedCampaigns[campaignId];

        if (isExpanded) {
            setExpandedCampaigns(prev => {
                const newState = { ...prev };
                delete newState[campaignId];
                return newState;
            });
        } else {
            setExpandedCampaigns(prev => ({
                ...prev,
                [campaignId]: { isLoading: true, adsets: [], currentPage: 1, totalPages: 0, totalItems: 0 },
            }));

            try {
                const response = await getTargetsV1('adset', {
                    campaign_id: campaignId,
                    page: 1,
                    page_size: ITEMS_PER_PAGE,
                    sort_by: 'created_time',
                    sort_order: 'desc',
                }) as unknown as PaginatedAdsetsResponse;

                setExpandedCampaigns(prev => ({
                    ...prev,
                    [campaignId]: {
                        isLoading: false,
                        adsets: response.items,
                        currentPage: response.metadata.page,
                        totalPages: response.metadata.pages,
                        totalItems: response.metadata.total,
                        error: null,
                    },
                }));
            } catch (error) {
                console.error(`Failed to fetch adsets for campaign ${campaignId}:`, error);
                toast.error(`Failed to load adsets for campaign.`);
                setExpandedCampaigns(prev => ({
                    ...prev,
                    [campaignId]: {
                        isLoading: false,
                        adsets: [],
                        currentPage: 1,
                        totalPages: 0,
                        totalItems: 0,
                        error: 'Failed to load adsets.',
                    },
                }));
            }
        }
    };

    const handleFetchAdsetPage = async (campaignId: string, page: number) => {
        const currentCampaignExpansion = expandedCampaigns[campaignId];
        if (!currentCampaignExpansion) return;

        setExpandedCampaigns(prev => ({
            ...prev,
            [campaignId]: { ...currentCampaignExpansion, isLoading: true },
        }));

        try {
            const response = await getTargetsV1('adset', {
                campaign_id: campaignId,
                page: page,
                page_size: ITEMS_PER_PAGE,
                sort_by: 'created_time',
                sort_order: 'desc',
            }) as unknown as PaginatedAdsetsResponse;

            setExpandedCampaigns(prev => ({
                ...prev,
                [campaignId]: {
                    isLoading: false,
                    adsets: response.items,
                    currentPage: response.metadata.page,
                    totalPages: response.metadata.pages,
                    totalItems: response.metadata.total,
                    error: null,
                },
            }));
        } catch (error) {
            console.error(`Failed to fetch adsets page ${page} for campaign ${campaignId}:`, error);
            toast.error(`Failed to load adsets page.`);
            setExpandedCampaigns(prev => ({
                ...prev,
                [campaignId]: { ...currentCampaignExpansion, isLoading: false, error: 'Failed to load adsets page.' },
            }));
        }
    };

    const { keys } = useKeys();
    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));
    const countries = keys.countries;
    const workspace = keys.workspace;
    const [country, setCountry] = useState<string>("all");
    const filteredCountries =
        Array.isArray(countries) &&
            Array.isArray(workspace?.manageCountries)
            ? countries.filter(
                (country: any) =>
                    workspace.manageCountries.includes(country.code)
            ).sort((a: any, b: any) => a.code.localeCompare(b.code))
            : [];
    const handleChangeCountry = (country: string) => {
        // change state address bar
        const url = new URL(window.location.href);
        url.searchParams.set("country", country);
        window.history.pushState({}, "", url.toString());
        setCountry(country);
        handleFilterChange('country', country)
    };

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">
            <div className="mb-6 flex justify-between items-center">
                <h1 className="text-2xl font-bold">Campaigns</h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={() => setIsFiltersOpen(!isFiltersOpen)}>
                        <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                        Filters
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleSyncCampaigns}
                        disabled={isSyncing || isLoadingCampaigns}
                        className="min-w-[220px]"
                    >
                        {syncStatus === 'syncing' && (
                            <>
                                <RefreshCwIcon className="mr-2 h-4 w-4 animate-spin" />
                                Syncing...
                            </>
                        )}
                        {syncStatus === 'synced' && (
                            <>
                                <CheckIcon className="mr-2 h-4 w-4 text-green-500" />
                                Synced
                            </>
                        )}
                        {syncStatus === 'error' && (
                            <>
                                <XCircleIcon className="mr-2 h-4 w-4 text-red-500" />
                                Sync Failed
                            </>
                        )}
                        {syncStatus === 'idle' && (isLoadingCampaigns ? (
                            <>
                                <RefreshCwIcon className="mr-2 h-4 w-4 animate-spin" />
                                Loading...
                            </>
                        ) : (
                            'Sync Campaigns/Adsets'
                        ))}
                    </Button>
                </div>
            </div>

            <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="mb-6">
                <CollapsibleContent>
                    <Card>
                        <CardHeader>
                            <CardTitle>Filter Campaigns</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div>
                                    <Label htmlFor="search_name">Campaign Name</Label>
                                    <Input
                                        id="search_name"
                                        placeholder="Search by name..."
                                        value={filters.search_name}
                                        onChange={(e) => handleFilterChange('search_name', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="platform">Platform</Label>
                                    <Select value={filters.platform} onValueChange={(value) => handleFilterChange('platform', value)}>
                                        <SelectTrigger id="platform">
                                            <SelectValue placeholder="Select Platform" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Platforms</SelectItem>
                                            <SelectItem value="AND">Android</SelectItem>
                                            <SelectItem value="IOS">iOS</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label htmlFor="objective">Objective</Label>
                                    <Select disabled={true} value={filters.objective} onValueChange={(value) => handleFilterChange('objective', value)}>
                                        <SelectTrigger id="objective">
                                            <SelectValue placeholder="Select Objective" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Objectives</SelectItem>
                                            <SelectItem value="OUTCOME_ENGAGEMENT">OUTCOME_ENGAGEMENT</SelectItem>
                                            <SelectItem value="OUTCOME_APP_PROMOTION">OUTCOME_APP_PROMOTION</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium block w-full mb-1">Country</Label>
                                    <CountrySelector
                                        countries={filteredCountries}
                                        handleChangeCountry={handleChangeCountry}
                                        defaultCountry={country}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="is_active">Status</Label>
                                    <Select value={filters.is_active} onValueChange={(value) => handleFilterChange('is_active', value)}>
                                        <SelectTrigger id="is_active">
                                            <SelectValue placeholder="Select Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Statuses</SelectItem>
                                            <SelectItem value="true">Active</SelectItem>
                                            <SelectItem value="false">Inactive</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label htmlFor="has_cbo">Campaign Budget Optimization</Label>
                                    <Select value={filters.has_cbo} onValueChange={(value) => handleFilterChange('has_cbo', value)}>
                                        <SelectTrigger id="has_cbo">
                                            <SelectValue placeholder="Select CBO Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All</SelectItem>
                                            <SelectItem value="true">Enabled</SelectItem>
                                            <SelectItem value="false">Disabled</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={handleClearFilters}>Clear Filters</Button>
                                <Button onClick={handleApplyFilters}>Apply Filters</Button>
                            </div>
                        </CardContent>
                    </Card>
                </CollapsibleContent>
            </Collapsible>

            {campaignsError && (
                <div className="mb-4 p-4 text-red-500 bg-red-100 border border-red-200 rounded-md">
                    {campaignsError}
                </div>
            )}

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50px]"></TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Platform</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>App Code</TableHead>
                            <TableHead>Country</TableHead>
                            <TableHead className="text-right">Daily Budget</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoadingCampaigns ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    Loading campaigns...
                                </TableCell>
                            </TableRow>
                        ) : campaignsData && campaignsData.items.length > 0 ? (
                            campaignsData.items.map(campaign => (
                                <React.Fragment key={campaign.id}>
                                    <TableRow className={`${expandedCampaigns[campaign.id] ? 'bg-muted/50' : ''}`}>
                                        <TableCell>
                                            <Button variant="ghost" size="icon" onClick={() => handleToggleAdsets(campaign.id)}>
                                                {expandedCampaigns[campaign.id]?.isLoading ? (
                                                    <RefreshCwIcon className="h-4 w-4 animate-spin" />
                                                ) : expandedCampaigns[campaign.id] ? (
                                                    <ChevronDownIcon className="h-4 w-4" />
                                                ) : (
                                                    <ChevronRightIcon className="h-4 w-4" />
                                                )}
                                            </Button>
                                        </TableCell>
                                        <TableCell>
                                            <div className="font-medium">{campaign.campaign_name}</div>
                                            <div className="text-xs text-muted-foreground">ID: {campaign.id}</div>
                                        </TableCell>
                                        <TableCell>{campaign.platform}</TableCell>
                                        <TableCell>{campaign.status}</TableCell>
                                        <TableCell>{campaign.app_code}</TableCell>
                                        <TableCell>
                                            {getFlagEmoji(campaign.country_code)} {campaign.country_code}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span className={`${campaign.daily_budget > 0 ? "border border-green-500 dark:border-green-400 rounded px-2 py-1" : ""}`}>
                                                {formatCurrency(Number(campaign.daily_budget * 100))}
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                    {expandedCampaigns[campaign.id] && (
                                        <TableRow key={`${campaign.id}-adsets`} className="bg-muted/20 hover:bg-muted/30">
                                            <TableCell colSpan={8} className="p-0">
                                                <div className="p-4">
                                                    {expandedCampaigns[campaign.id]?.isLoading ? (
                                                        <div className="text-center py-4">Loading adsets...</div>
                                                    ) : expandedCampaigns[campaign.id]?.error ? (
                                                        <div className="text-center py-4 text-red-500">
                                                            {expandedCampaigns[campaign.id]?.error}
                                                        </div>
                                                    ) : expandedCampaigns[campaign.id]?.adsets && expandedCampaigns[campaign.id]!.adsets.length > 0 ? (
                                                        <>
                                                            <h4 className="text-md font-semibold mb-2">Adsets for "{campaign.campaign_name}"</h4>
                                                            <Table>
                                                                <TableHeader>
                                                                    <TableRow>
                                                                        <TableHead>Adset Name</TableHead>
                                                                        <TableHead>Status</TableHead>
                                                                        <TableHead className="text-left">Daily Budget</TableHead>
                                                                    </TableRow>
                                                                </TableHeader>
                                                                <TableBody>
                                                                    {expandedCampaigns[campaign.id]!.adsets.map(adset => (
                                                                        <TableRow key={adset.id}>
                                                                            <TableCell className="font-medium">{adset.name}</TableCell>
                                                                            <TableCell>{adset.status}</TableCell>
                                                                            <TableCell className="text-left">
                                                                                <span className={`${adset.daily_budget > 0 ? "border border-green-500 dark:border-green-400 rounded px-2 py-1" : ""}`}>
                                                                                    {formatCurrency(Number(adset.daily_budget * 100))}
                                                                                </span>
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    ))}
                                                                </TableBody>
                                                            </Table>
                                                            {expandedCampaigns[campaign.id]!.totalPages > 1 && (
                                                                <div className="mt-4 flex justify-center">
                                                                    <Pagination>
                                                                        <PaginationContent>
                                                                            {expandedCampaigns[campaign.id]!.currentPage > 1 && (
                                                                                <PaginationItem>
                                                                                    <PaginationPrevious onClick={() => handleFetchAdsetPage(campaign.id, expandedCampaigns[campaign.id]!.currentPage - 1)} />
                                                                                </PaginationItem>
                                                                            )}
                                                                            {Array.from({ length: expandedCampaigns[campaign.id]!.totalPages }, (_, i) => i + 1).map(pageNum => (
                                                                                <PaginationItem key={pageNum}>
                                                                                    <PaginationLink
                                                                                        onClick={() => handleFetchAdsetPage(campaign.id, pageNum)}
                                                                                        isActive={expandedCampaigns[campaign.id]!.currentPage === pageNum}
                                                                                    >
                                                                                        {pageNum}
                                                                                    </PaginationLink>
                                                                                </PaginationItem>
                                                                            ))}
                                                                            {expandedCampaigns[campaign.id]!.currentPage < expandedCampaigns[campaign.id]!.totalPages && (
                                                                                <PaginationItem>
                                                                                    <PaginationNext onClick={() => handleFetchAdsetPage(campaign.id, expandedCampaigns[campaign.id]!.currentPage + 1)} />
                                                                                </PaginationItem>
                                                                            )}
                                                                        </PaginationContent>
                                                                    </Pagination>
                                                                    <div className="ml-4 text-center text-xs text-muted-foreground self-center">
                                                                        Page {expandedCampaigns[campaign.id]!.currentPage} of {expandedCampaigns[campaign.id]!.totalPages} ({expandedCampaigns[campaign.id]!.totalItems} adsets)
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <div className="text-center py-4 text-muted-foreground">No adsets found for this campaign.</div>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </React.Fragment>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    No campaigns found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {
                campaignsData && campaignsData.metadata.pages > 1 && (
                    <div className="mt-4 flex justify-center">
                        <Pagination>
                            <PaginationContent>
                                {campaignsData.metadata.has_prev && (
                                    <PaginationItem>
                                        <PaginationPrevious onClick={() => setCurrentCampaignsPage(prev => prev - 1)} />
                                    </PaginationItem>
                                )}
                                {Array.from({ length: campaignsData.metadata.pages }, (_, i) => i + 1).map(pageNum => (
                                    <PaginationItem key={pageNum}>
                                        <PaginationLink
                                            onClick={() => setCurrentCampaignsPage(pageNum)}
                                            isActive={currentCampaignsPage === pageNum}
                                        >
                                            {pageNum}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}
                                {campaignsData.metadata.has_next && (
                                    <PaginationItem>
                                        <PaginationNext onClick={() => setCurrentCampaignsPage(prev => prev + 1)} />
                                    </PaginationItem>
                                )}
                            </PaginationContent>
                        </Pagination>
                        <div className="ml-4 text-center text-xs text-muted-foreground self-center">
                            Page {currentCampaignsPage} of {campaignsData.metadata.pages} ({campaignsData.metadata.total} campaigns)
                        </div>
                    </div>
                )
            }
        </div >
    );
}
