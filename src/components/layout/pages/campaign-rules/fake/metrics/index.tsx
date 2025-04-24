"use client";
import { useState, useEffect, useRef } from "react";
import { Campaign } from "@/lib/types-rule";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import CampaignMetricsModal, { CampaignMetricsModalRef } from "./campaign-fake-metrics-modal";

const ITEMS_PER_PAGE = 20;

export default function FakeMetricsSection() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchId, setSearchId] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [hasPrev, setHasPrev] = useState(false);
    const metricsModalRef = useRef<CampaignMetricsModalRef>(null);
    const { getTargets, getTargetById } = useApiRule();

    const fetchCampaigns = async (page: number = 1) => {
        setIsLoading(true);
        try {
            const response = await getTargets('campaign', {
                page,
                page_size: ITEMS_PER_PAGE,
                is_active: true,
                has_cbo: true
            });
            setCampaigns(response.items as Campaign[]);
            setTotalPages(response.metadata.pages);
            setHasNext(response.metadata.has_next);
            setHasPrev(response.metadata.has_prev);
        } catch (error) {
            console.error("Error fetching campaigns:", error);
            toast.error("Failed to fetch campaigns");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns(currentPage);
    }, [currentPage]);

    const handleSearch = async () => {
        if (!searchId.trim()) {
            fetchCampaigns(1);
            setCurrentPage(1);
            return;
        }

        setIsLoading(true);
        try {
            const response = await getTargetById('campaign', searchId);
            setCampaigns([response as Campaign]);
            setTotalPages(1);
            setHasNext(false);
            setHasPrev(false);
        } catch (error) {
            console.error("Error searching campaigns:", error);
            toast.error("Failed to search campaigns");
        } finally {
            setIsLoading(false);
        }
    };

    const handleFakeMetric = (campaign: Campaign) => {
        metricsModalRef.current?.openModal(campaign);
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
        <div className="container mx-auto py-6 pl-6 pr-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Fake Metrics</h1>
            </div>
            <div className="flex items-center gap-4">
                <Input
                    placeholder="Search by Campaign ID"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    className="max-w-sm"
                />
                <Button onClick={handleSearch} disabled={isLoading}>
                    Search
                </Button>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Campaign ID</TableHead>
                            <TableHead>Product Name</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center py-8">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : campaigns.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={3} className="text-center py-8">
                                    No campaigns found
                                </TableCell>
                            </TableRow>
                        ) : (
                            campaigns.map((campaign) => (
                                <TableRow key={campaign.id}>
                                    <TableCell>{campaign.id}</TableCell>
                                    <TableCell>{campaign.note}</TableCell>
                                    <TableCell>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleFakeMetric(campaign)}
                                        >
                                            Fake Metric
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {totalPages > 1 && !searchId.trim() && (
                <div className="mt-4 flex justify-center">
                    {renderPagination()}
                </div>
            )}

            <CampaignMetricsModal ref={metricsModalRef} />
        </div>
    );
} 