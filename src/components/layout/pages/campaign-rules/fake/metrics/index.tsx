"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Campaign, AdSet } from "@/lib/types-rule";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import TargetMetricsModal, { TargetMetricsModalRef } from "./campaign-fake-metrics-modal";

const ITEMS_PER_PAGE = 20;

export default function FakeMetricsSection() {
    const [items, setItems] = useState<(Campaign | AdSet)[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchId, setSearchId] = useState("");
    const [targetType, setTargetType] = useState<string>("campaign");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrev, setHasPrev] = useState(false);
    const metricsModalRef = useRef<TargetMetricsModalRef>(null);
    const { getTargets, getTargetById } = useApiRule();

    // Track if this is the first render
    const isFirstRender = useRef(true);

    // Use useCallback for fetchItems to prevent unnecessary re-renders
    const fetchItems = useCallback(async (page: number = 1) => {
        setIsLoading(true);
        try {
            const response = await getTargets(targetType, {
                page,
                page_size: ITEMS_PER_PAGE,
                is_active: true,
                has_cbo: true
            });
            setItems(response.items as (Campaign | AdSet)[]);
            setTotalPages(response.metadata.pages);
            setHasNext(response.metadata.has_next);
            setHasPrev(response.metadata.has_prev);
        } catch (error) {
            console.error("Error fetching items:", error);
            toast.error("Failed to fetch items");
        } finally {
            setIsLoading(false);
        }
    }, [getTargets]);

    // Use useCallback for handleSearch to prevent unnecessary re-renders
    const handleSearch = useCallback(async () => {
        if (!searchId.trim()) {
            fetchItems(1);
            setCurrentPage(1);
            return;
        }

        setIsLoading(true);
        try {
            const response = await getTargetById(targetType, searchId);
            setItems([response as Campaign | AdSet]);
            setTotalPages(1);
            setHasNext(false);
            setHasPrev(false);
        } catch (error) {
            toast.error("ID not found");
        } finally {
            setIsLoading(false);
        }
    }, [fetchItems, getTargetById]);

    // Use a separate effect for initial load
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            fetchItems(currentPage);
        }
    }, [fetchItems]);

    const prevPageRef = useRef(currentPage);
    const prevTargetTypeRef = useRef(targetType);

    useEffect(() => {
        if (!isFirstRender.current && prevPageRef.current !== currentPage) {
            prevPageRef.current = currentPage;
            fetchItems(currentPage);
        }
    }, [currentPage]);

    // Add effect to handle targetType changes
    useEffect(() => {
        if (!isFirstRender.current && prevTargetTypeRef.current !== targetType) {
            prevTargetTypeRef.current = targetType;
            setCurrentPage(1); // Reset to first page when target type changes
            fetchItems(1);
        }
    }, [targetType]);

    const handleFakeMetric = (item: Campaign | AdSet) => {
        // We need to cast to Campaign since the modal expects a Campaign
        // This is a temporary solution until we fully update the modal to handle both types
        if (isCampaign(item)) {
            metricsModalRef.current?.openModal(item);
        } else {
            // For AdSet, we'll create a minimal Campaign object with the necessary properties
            const campaignData: Campaign = {
                id: item.id,
                product_name: item.name,
                is_active: item.effective_status === 'ACTIVE',
                platform: (item.targeting?.platform as string) || 'unknown',
                // Add other required Campaign properties with default values
                campaign_id: '',
                account_id: '',
                status: item.effective_status,
                product_code: '',
                plan_code: '',
                campaign_type: '',
                app_code: '',
                target_code: '',
                date_created: '',
                is_youtube: false,
                country_code: '',
                is_appsflyer: false,
                is_campaign_budget: false,
                note: '',
                objective: '',
                primary_attribution: '',
                budget_remaining: 0,
                buying_type: '',
                enabled: true,
                created_at: '',
                updated_at: ''
            };
            metricsModalRef.current?.openModal(campaignData);
        }
    };

    // Helper function to determine if item is a Campaign
    const isCampaign = (item: Campaign | AdSet): item is Campaign => {
        return 'campaign_id' in item;
    };

    // Helper function to get the display name based on item type
    const getDisplayName = (item: Campaign | AdSet): string => {
        return isCampaign(item) ? item.product_name : item.name;
    };

    // Helper function to get the status based on item type
    const getStatus = (item: Campaign | AdSet): string => {
        return isCampaign(item)
            ? (item.is_active ? 'Active' : 'Inactive')
            : item.effective_status;
    };

    // Helper function to get the platform based on item type
    const getPlatform = (item: Campaign | AdSet): string => {
        return isCampaign(item)
            ? item.platform
            : ((item.targeting?.platform as string) || 'N/A');
    };

    const renderPagination = () => {
        if (searchId.trim()) return null;

        const pages = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <PaginationItem key={i}>
                    <PaginationLink
                        onClick={() => setCurrentPage(i)}
                        isActive={currentPage === i}
                    >
                        {i}
                    </PaginationLink>
                </PaginationItem>
            );
        }

        return (
            <Pagination>
                <PaginationContent>
                    <PaginationItem>
                        <PaginationPrevious
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            className={!hasPrev ? "pointer-events-none opacity-50" : ""}
                        />
                    </PaginationItem>
                    {startPage > 1 && (
                        <>
                            <PaginationItem>
                                <PaginationLink onClick={() => setCurrentPage(1)}>1</PaginationLink>
                            </PaginationItem>
                            {startPage > 2 && (
                                <PaginationItem>
                                    <PaginationEllipsis />
                                </PaginationItem>
                            )}
                        </>
                    )}
                    {pages}
                    {endPage < totalPages && (
                        <>
                            {endPage < totalPages - 1 && (
                                <PaginationItem>
                                    <PaginationEllipsis />
                                </PaginationItem>
                            )}
                            <PaginationItem>
                                <PaginationLink onClick={() => setCurrentPage(totalPages)}>
                                    {totalPages}
                                </PaginationLink>
                            </PaginationItem>
                        </>
                    )}
                    <PaginationItem>
                        <PaginationNext
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            className={!hasNext ? "pointer-events-none opacity-50" : ""}
                        />
                    </PaginationItem>
                </PaginationContent>
            </Pagination>
        );
    };

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Fake Metrics</h1>
            </div>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1">
                    <div className="flex flex-col md:flex-row gap-2">
                        <div className="w-full md:w-1/3">
                            <Select
                                value={targetType}
                                onValueChange={setTargetType}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select target type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="campaign">Campaign</SelectItem>
                                    <SelectItem value="adset">Ad Set</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="w-full md:w-1/3">
                            <Input
                                placeholder="Search by ID..."
                                value={searchId}
                                onChange={(e) => setSearchId(e.target.value)}
                            />
                        </div>
                        <div className="w-full md:w-1/3">
                            <Button onClick={handleSearch} className="w-full">
                                Search
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Platform</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-4">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-4">
                                    No items found
                                </TableCell>
                            </TableRow>
                        ) : (
                            items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>{item.id}</TableCell>
                                    <TableCell>
                                        {getDisplayName(item)}
                                    </TableCell>
                                    <TableCell>
                                        {getStatus(item)}
                                    </TableCell>
                                    <TableCell>
                                        {getPlatform(item)}
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleFakeMetric(item)}
                                        >
                                            View Metrics
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="mt-4 flex justify-center">
                {totalPages > 1 && renderPagination()}
            </div>

            <TargetMetricsModal ref={metricsModalRef} targetType={targetType} />
        </div>
    );
} 