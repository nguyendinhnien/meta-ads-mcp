"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Ad, Adset, Campaign } from "@/lib/types-rule";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import TargetMetricsModal, { TargetMetricsModalRef } from "./target-metrics-modal";

const ITEMS_PER_PAGE = 20;

export default function FakeMetricsSection() {
    const [items, setItems] = useState<(Campaign | Adset | Ad)[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchId, setSearchId] = useState("");
    const [targetType, setTargetType] = useState<string>("campaign");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrev, setHasPrev] = useState(false);
    const metricsModalRef = useRef<TargetMetricsModalRef<Campaign | Adset | Ad>>(null);
    const { getTargets, getTargetsV1, getTargetById } = useApiRule();

    // Track if this is the first render
    const isFirstRender = useRef(true);

    // Use useCallback for fetchItems to prevent unnecessary re-renders
    const fetchItems = useCallback(async (page: number = 1) => {
        setIsLoading(true);
        try {
            const response = (targetType != 'ad')
                ? await getTargetsV1(targetType, {
                    page,
                    page_size: ITEMS_PER_PAGE
                })
                : (await getTargets(targetType, {
                    page,
                    page_size: ITEMS_PER_PAGE
                }));
            setItems(response.items as (Campaign | Adset | Ad)[]);
            setTotalPages(response.metadata.pages);
            setHasNext(response.metadata.has_next);
            setHasPrev(response.metadata.has_prev);
        } catch (error) {
            console.error("Error fetching items:", error);
            toast.error("Failed to fetch items");
        } finally {
            setIsLoading(false);
        }
    }, [getTargetsV1, targetType]);

    // Use useCallback for handleSearch to prevent unnecessary re-renders
    const handleSearch = useCallback(async () => {
        if (!searchId.trim()) {
            fetchItems(1);
            setCurrentPage(1);
            return;
        }

        setIsLoading(true);
        try {
            const filters = (() => {
                switch (targetType) {
                    case 'campaign':
                        return {
                            campaignNamesOrIds: searchId,
                        };
                    case 'adset':
                        return {
                            adset_names_or_ids: searchId
                        };
                    case 'ad':
                        return {
                            ad_names_or_ids: searchId
                        };
                    default:
                        return {};
                }
            })();

            const response = await getTargets(targetType, {
                page: 1,
                page_size: ITEMS_PER_PAGE,
                filters: filters
            });

            setItems(response.items as (Campaign | Adset | Ad)[]);
            setTotalPages(response.metadata.pages);
            setHasNext(response.metadata.has_next);
            setHasPrev(response.metadata.has_prev);
        } catch (error) {
            console.error('Error fetching targets:', error);
            toast.error("Fetch failed");
        } finally {
            setIsLoading(false);
        }
    }, [fetchItems, getTargets, searchId, targetType]);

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
    }, [currentPage, fetchItems]);

    // Add effect to handle targetType changes
    useEffect(() => {
        console.log('[FakeMetricsSection] targetType useEffect triggered. Current targetType:', targetType, 'Previous targetType:', prevTargetTypeRef.current, 'isFirstRender:', isFirstRender.current);
        if (!isFirstRender.current && prevTargetTypeRef.current !== targetType) {
            console.log('[FakeMetricsSection] targetType changed. Resetting page and fetching items for new targetType:', targetType);
            prevTargetTypeRef.current = targetType;
            setCurrentPage(1); // Reset to first page when target type changes
            fetchItems(1);
        }
    }, [targetType, fetchItems]);

    const handleFakeMetric = (item: Campaign | Adset | Ad) => {
        console.log("item", item, targetType);
        metricsModalRef.current?.openModal(item);
    };

    const handleAddFakeMetrics = () => {
        if (!searchId.trim()) {
            toast.error("Please enter a target ID");
            return;
        }

        // Create a fake target object with minimal required properties
        const fakeTarget = {
            target_id: searchId.trim(),
        };

        metricsModalRef.current?.openModal(fakeTarget as Campaign | Adset | Ad);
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
                                    <SelectItem value="ad">Ad</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="w-full md:w-1/3">
                            <Input
                                placeholder="Search by ID or name..."
                                value={searchId}
                                onChange={(e) => setSearchId(e.target.value)}
                            />
                        </div>
                        <div className="w-full md:w-1/3">
                            <Button onClick={handleSearch} className="w-full">
                                Search
                            </Button>
                        </div>
                        {/* <div className="w-full md:w-1/6">
                            <Button
                                onClick={handleAddFakeMetrics}
                                className="w-full"
                                variant="secondary"
                            >
                                Add Fake Metrics
                            </Button>
                        </div> */}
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
                            <TableHead>
                                {targetType === 'adset' ? 'Campaign ID' :
                                    targetType === 'ad' ? 'Adset ID' : 'Platform'}
                            </TableHead>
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
                                <TableRow key={item.target_id}>
                                    <TableCell>{item.target_id}</TableCell>
                                    <TableCell>
                                        {item.target_name}
                                    </TableCell>
                                    <TableCell>
                                        {item.status}
                                    </TableCell>
                                    <TableCell>
                                        {targetType === 'adset' ? (item as Adset).campaign_id :
                                            targetType === 'ad' ? (item as Ad).adset_id :
                                                (item as Campaign).platform}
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

            <TargetMetricsModal ref={metricsModalRef} targetType={targetType as 'campaign' | 'ad' | 'adset'} />
        </div>
    );
} 