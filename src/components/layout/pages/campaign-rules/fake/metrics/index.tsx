"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Campaign, PaginatedResponse } from "@/lib/types-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search } from "lucide-react";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 20;

export default function FakeMetricsSection() {
    const { getCampaigns } = useApiRule();
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [searchId, setSearchId] = useState<string>("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState({
        page: 1,
        page_size: ITEMS_PER_PAGE,
        total: 0,
        pages: 0,
        has_next: false,
        has_prev: false
    });

    // Fetch campaigns on component mount
    useEffect(() => {
        fetchCampaigns();
    }, []);

    const fetchCampaigns = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getCampaigns({
                page: currentPage,
                page_size: ITEMS_PER_PAGE,
                is_active: true,
                is_campaign_budget: true
            });
            setCampaigns(response.items);
            setPagination(response.metadata);
        } catch (error) {
            console.error("Error fetching campaigns:", error);
        } finally {
            setLoading(false);
        }
    }, [currentPage, getCampaigns]);

    // Handle page changes
    const prevPageRef = useRef(currentPage);
    useEffect(() => {
        if (prevPageRef.current !== currentPage) {
            prevPageRef.current = currentPage;
            fetchCampaigns();
        }
    }, [currentPage, fetchCampaigns]);

    const handleSearch = async () => {
        if (!searchId.trim()) {
            setCurrentPage(1);
            fetchCampaigns();
            return;
        }

        try {
            setLoading(true);
            // Since getCampaignsById is not available, we'll filter the existing campaigns
            // In a real implementation, you would use the API function
            const filteredCampaigns = campaigns.filter(campaign =>
                campaign.id.includes(searchId)
            );
            setCampaigns(filteredCampaigns);
            // Set pagination to show only one page when searching
            setPagination({
                ...pagination,
                page: 1,
                pages: 1,
                has_next: false,
                has_prev: false
            });
        } catch (error) {
            console.error("Error searching campaigns:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleFakeMetric = (campaignId: string) => {
        // This function will be implemented to handle the fake metric action
        console.log("Fake metric for campaign:", campaignId);
        // You can add the actual implementation here
    };

    const totalPages = pagination.pages || 1;

    return (
        <div className="container mx-auto py-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Fake Metrics</h1>
            </div>
            <div className="flex items-center space-x-2">
                <Input
                    placeholder="Search by Campaign ID"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    className="w-64"
                />
                <Button onClick={handleSearch} size="sm">
                    <Search className="h-4 w-4 mr-1" />
                    Search
                </Button>
            </div>
            <Card>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Campaign ID</TableHead>
                                <TableHead>Product Name</TableHead>
                                <TableHead>Platform</TableHead>
                                <TableHead>Campaign Type</TableHead>
                                <TableHead>Country</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-4">
                                        Loading...
                                    </TableCell>
                                </TableRow>
                            ) : campaigns.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-4">
                                        No campaigns found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                campaigns.map((campaign) => (
                                    <TableRow key={campaign.id}>
                                        <TableCell>{campaign.id}</TableCell>
                                        <TableCell>{campaign.product_name}</TableCell>
                                        <TableCell>{campaign.platform}</TableCell>
                                        <TableCell>{campaign.campaign_type}</TableCell>
                                        <TableCell>{campaign.country_code}</TableCell>
                                        <TableCell>{campaign.is_active ? "Active" : "Inactive"}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleFakeMetric(campaign.id)}
                                            >
                                                Fake Metric
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {totalPages > 1 && !searchId.trim() && (
                <div className="mt-4 flex justify-center">
                    <Pagination>
                        <PaginationContent>
                            {currentPage > 1 && (
                                <PaginationItem>
                                    <PaginationPrevious
                                        onClick={() => {
                                            const newPage = Math.max(1, currentPage - 1);
                                            setCurrentPage(newPage);
                                        }}
                                    />
                                </PaginationItem>
                            )}

                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                // Show pages around the current page
                                let pageNum;
                                if (totalPages <= 5) {
                                    pageNum = i + 1;
                                } else if (currentPage <= 3) {
                                    pageNum = i + 1;
                                } else if (currentPage >= totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                } else {
                                    pageNum = currentPage - 2 + i;
                                }
                                return (
                                    <PaginationItem key={pageNum}>
                                        <PaginationLink
                                            onClick={() => {
                                                setCurrentPage(pageNum);
                                            }}
                                            isActive={currentPage === pageNum}
                                        >
                                            {pageNum}
                                        </PaginationLink>
                                    </PaginationItem>
                                );
                            })}

                            {currentPage < totalPages && (
                                <PaginationItem>
                                    <PaginationNext
                                        onClick={() => {
                                            const newPage = Math.min(totalPages, currentPage + 1);
                                            setCurrentPage(newPage);
                                        }}
                                    />
                                </PaginationItem>
                            )}
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
} 