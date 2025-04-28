"use client";
import { useState, useCallback, useRef, useEffect } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { FakeAdset, PaginatedResponse } from "@/lib/types-rule";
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
import { CreateFakeAdsetModal, CreateFakeAdsetModalRef } from "./create-fake-adset-modal";
import { formatDateTime } from "@/lib/utils";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MoreHorizontal, Pencil, Copy, Trash2 } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const ITEMS_PER_PAGE = 10;

export default function FakeAdsetsSection() {
    const { getFakeAdsets, deleteFakeAdset } = useApiRule();

    // State for edit/clone modal
    const [selectedAdset, setSelectedAdset] = useState<FakeAdset | null>(null);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'clone'>('create');

    // Refs for the modals
    const createModalRef = useRef<CreateFakeAdsetModalRef>(null);
    const editModalRef = useRef<CreateFakeAdsetModalRef>(null);

    // State for delete confirmation
    const [adsetToDelete, setAdsetToDelete] = useState<string | null>(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    const [data, setData] = useState<PaginatedResponse<FakeAdset>>({
        items: [],
        metadata: {
            page: 1,
            page_size: ITEMS_PER_PAGE,
            total: 0,
            pages: 0,
            has_next: false,
            has_prev: false
        }
    });

    const [filters, setFilters] = useState({
        campaign_id: "",
    });

    const [sortConfig, setSortConfig] = useState({
        sort_by: "created_at",
        sort_order: "desc" as "asc" | "desc"
    });

    const fetchFakeAdsets = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Prepare API parameters, filtering out empty values
            const apiParams = {
                page: currentPage,
                page_size: ITEMS_PER_PAGE,
                ...sortConfig,
                ...(filters.campaign_id ? { campaign_id: filters.campaign_id } : {})
            };

            const response = await getFakeAdsets(apiParams);
            setData(response);
        } catch (error) {
            console.error('Failed to fetch fake ad sets:', error);
            setError('Failed to load ad sets. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, filters, sortConfig, getFakeAdsets]);

    // Fetch data only on initial load
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            fetchFakeAdsets();
        }
    }, [fetchFakeAdsets]);

    // Handle page changes separately
    const prevPageRef = useRef(currentPage);
    useEffect(() => {
        // Skip the initial render since we already fetch data in the first useEffect
        if (!isFirstRender.current && prevPageRef.current !== currentPage) {
            prevPageRef.current = currentPage;
            fetchFakeAdsets();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPage]);

    // Handle edit ad set
    const handleEdit = (adset: FakeAdset) => {
        // Make a deep copy of the ad set to avoid reference issues
        const adsetCopy = JSON.parse(JSON.stringify(adset));
        console.log('Edit ad set:', adsetCopy);
        setSelectedAdset(adsetCopy);
        setModalMode('edit');
        // Use setTimeout to ensure state is updated before opening the modal
        setTimeout(() => {
            editModalRef.current?.openModal();
        }, 0);
    };

    // Handle clone ad set
    const handleClone = (adset: FakeAdset) => {
        // Make a deep copy of the ad set to avoid reference issues
        const adsetCopy = JSON.parse(JSON.stringify(adset));
        // Remove the id to create a new ad set
        delete adsetCopy.id;
        console.log('Clone ad set:', adsetCopy);
        setSelectedAdset(adsetCopy);
        setModalMode('clone');
        // Use setTimeout to ensure state is updated before opening the modal
        setTimeout(() => {
            editModalRef.current?.openModal();
        }, 0);
    };

    // Handle delete ad set
    const handleDelete = (adsetId: string) => {
        setAdsetToDelete(adsetId);
        setIsDeleteDialogOpen(true);
    };

    // Confirm delete
    const confirmDelete = async () => {
        if (!adsetToDelete) return;

        try {
            await deleteFakeAdset(adsetToDelete);
            toast.success('Ad set deleted successfully');
            fetchFakeAdsets();
        } catch (error) {
            console.error('Failed to delete ad set:', error);
            toast.error('Failed to delete ad set');
        } finally {
            setIsDeleteDialogOpen(false);
            setAdsetToDelete(null);
        }
    };

    // Handle sort
    const handleSort = (column: string) => {
        setSortConfig(prev => ({
            sort_by: column,
            sort_order: prev.sort_by === column && prev.sort_order === 'asc' ? 'desc' : 'asc'
        }));
    };

    // Reset filters
    const resetFilters = () => {
        setFilters({
            campaign_id: "",
        });
    };

    return (
        <div className="container mx-auto py-6 pl-6 pr-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Fake Ad Sets</h1>
                <div className="flex items-center gap-4">
                    {/* Create button - always shows create modal */}
                    <CreateFakeAdsetModal
                        ref={createModalRef}
                        onSuccess={fetchFakeAdsets}
                        mode="create"
                    />
                </div>
            </div>

            {/* Edit/Clone modal - hidden but accessible via ref */}
            <CreateFakeAdsetModal
                ref={editModalRef}
                onSuccess={() => {
                    fetchFakeAdsets();
                    setSelectedAdset(null);
                    setModalMode('create');
                }}
                initialData={selectedAdset || undefined}
                mode={modalMode}
                showButton={false} /* Hide the button for this instance */
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the
                            selected fake ad set and all its data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setAdsetToDelete(null)}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <Card>
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
                        <div>
                            <Label htmlFor="campaign_id">Campaign ID</Label>
                            <Input
                                placeholder="Filter by campaign ID"
                                value={filters.campaign_id}
                                onChange={(e) => setFilters(prev => ({ ...prev, campaign_id: e.target.value }))}
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={resetFilters}>
                                Reset Filters
                            </Button>
                            <Button variant="default" onClick={() => {
                                if (currentPage !== 1) setCurrentPage(1);
                                fetchFakeAdsets();
                            }}>
                                Search
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("adset_name")}
                            >
                                Ad Set Name {sortConfig.sort_by === "adset_name" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("campaign_id")}
                            >
                                Campaign ID {sortConfig.sort_by === "campaign_id" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("status")}
                            >
                                Status {sortConfig.sort_by === "status" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("daily_budget")}
                            >
                                Daily Budget {sortConfig.sort_by === "daily_budget" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("lifetime_budget")}
                            >
                                Lifetime Budget {sortConfig.sort_by === "lifetime_budget" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("bid_amount")}
                            >
                                Bid Amount {sortConfig.sort_by === "bid_amount" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead
                                className="cursor-pointer"
                                onClick={() => handleSort("created_at")}
                            >
                                Created At {sortConfig.sort_by === "created_at" && (sortConfig.sort_order === "asc" ? "↑" : "↓")}
                            </TableHead>
                            <TableHead className="w-[100px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    Loading...
                                </TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : data.items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    No ad sets found
                                </TableCell>
                            </TableRow>
                        ) : (
                            data.items.map((adset) => (
                                <TableRow key={adset.id}>
                                    <TableCell>{adset.adset_name}</TableCell>
                                    <TableCell>{adset.campaign_id}</TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded-full text-xs ${adset.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                                            adset.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-800' :
                                                'bg-red-100 text-red-800'
                                            }`}>
                                            {adset.status}
                                        </span>
                                    </TableCell>
                                    <TableCell>{adset.daily_budget}</TableCell>
                                    <TableCell>{adset.lifetime_budget}</TableCell>
                                    <TableCell>{adset.bid_amount}</TableCell>
                                    <TableCell>{adset.created_at ? formatDateTime(adset.created_at) : ''}</TableCell>
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => handleEdit(adset)}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleClone(adset)}>
                                                    <Copy className="mr-2 h-4 w-4" />
                                                    Clone
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => handleDelete(adset.id)}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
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

                        {Array.from({ length: Math.min(5, data.metadata.pages) }, (_, i) => {
                            // Show pages around the current page
                            let pageNum;
                            if (data.metadata.pages <= 5) {
                                pageNum = i + 1;
                            } else if (currentPage <= 3) {
                                pageNum = i + 1;
                            } else if (currentPage >= data.metadata.pages - 2) {
                                pageNum = data.metadata.pages - 4 + i;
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

                        {currentPage < data.metadata.pages && (
                            <PaginationItem>
                                <PaginationNext
                                    onClick={() => {
                                        const newPage = Math.min(data.metadata.pages, currentPage + 1);
                                        setCurrentPage(newPage);
                                    }}
                                />
                            </PaginationItem>
                        )}
                    </PaginationContent>
                </Pagination>
            </div>
        </div>
    );
} 