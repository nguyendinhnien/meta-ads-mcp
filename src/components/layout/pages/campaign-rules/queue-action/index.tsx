"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import type { ActionPendingData, PaginatedResponse } from "@/lib/types-rule";
import type { DateRange } from "react-day-picker";
import { addDays } from "date-fns";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function QueueActions() {
    const { getActionPending } = useApiRule();
    const [selected, setSelected] = useState<ActionPendingData | null>(null);
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Filter states
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(10);
    const [sortBy, setSortBy] = useState("requested_at");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [actionType, setActionType] = useState("");
    const [targetId, setTargetId] = useState("");
    const [ruleId, setRuleId] = useState("");

    const [requestedDateRange, setRequestedDateRange] = useState<DateRange>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });

    const [updatedDateRange, setUpdatedDateRange] = useState<DateRange>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });

    const [data, setData] = useState<PaginatedResponse<ActionPendingData>>({
        items: [],
        metadata: {
            page: 1,
            page_size: 10,
            total: 0,
            pages: 0,
            has_next: false,
            has_prev: false,
        }
    });

    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));
    // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
        setParams(new URLSearchParams(searchParams));
    }, [searchParams]);
    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";

    // Track if a fetch is in progress to prevent duplicate calls
    const isFetchingRef = useRef(false);
    // Track if the initial fetch has been done
    const initialFetchDoneRef = useRef(false);

    const fetchActionPending = useCallback(async () => {
        // Prevent duplicate calls
        if (isFetchingRef.current) return;

        isFetchingRef.current = true;
        setIsLoading(true);

        try {
            const response = await getActionPending({
                page,
                size,
                sort_by: sortBy,
                sort_order: sortOrder,
                action_type: actionType || undefined,
                target_id: targetId || undefined,
                rule_id: ruleId || undefined,
                requested_after: requestedDateRange.from?.toISOString(),
                requested_before: requestedDateRange.to?.toISOString(),
                updated_after: updatedDateRange.from?.toISOString(),
                updated_before: updatedDateRange.to?.toISOString(),
            });
            setData(response);
        } catch (error) {
            console.error("Failed to fetch action pending:", error);
        } finally {
            setIsLoading(false);
            isFetchingRef.current = false;
            initialFetchDoneRef.current = true;
        }
    }, [page, size, sortBy, sortOrder, actionType, targetId, ruleId, requestedDateRange, updatedDateRange, getActionPending]);

    // Only fetch data on initial mount
    useEffect(() => {
        if (!initialFetchDoneRef.current) {
            fetchActionPending();
        }
    }, [fetchActionPending]);

    const handleSearch = () => {
        // Only reset page if we're not already on page 1
        if (page !== 1) {
            setPage(1); // This will trigger a fetch due to the dependency array
        } else {
            // If we're already on page 1, manually trigger the fetch
            fetchActionPending();
        }
    };

    const handleClearFilters = () => {
        // Reset all filters
        setActionType("");
        setTargetId("");
        setRuleId("");
        setRequestedDateRange({
            from: addDays(new Date(), -7),
            to: new Date(),
        });
        setUpdatedDateRange({
            from: addDays(new Date(), -7),
            to: new Date(),
        });
        setSortBy("requested_at");
        setSortOrder("desc");

        // Reset page last to trigger a fetch with the new filters
        setPage(1);

        // If we're already on page 1, manually trigger the fetch
        // since changing page won't trigger the useEffect
        if (page === 1) {
            // Use setTimeout to ensure all state updates have been applied
            setTimeout(() => fetchActionPending(), 0);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <Label>Action Type</Label>
                            <Input
                                placeholder="Filter by action type..."
                                value={actionType}
                                onChange={(e) => setActionType(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Target ID</Label>
                            <Input
                                placeholder="Filter by target ID..."
                                value={targetId}
                                onChange={(e) => setTargetId(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Rule ID</Label>
                            <Input
                                placeholder="Filter by rule ID..."
                                value={ruleId}
                                onChange={(e) => setRuleId(e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Sort By</Label>
                            <Select value={sortBy} onValueChange={setSortBy}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select field to sort" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="requested_at">Requested At</SelectItem>
                                    <SelectItem value="updated_at">Updated At</SelectItem>
                                    <SelectItem value="action_type">Action Type</SelectItem>
                                    <SelectItem value="status">Status</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Sort Order</Label>
                            <Select value={sortOrder} onValueChange={(value: "asc" | "desc") => setSortOrder(value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select sort order" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="asc">Ascending</SelectItem>
                                    <SelectItem value="desc">Descending</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Items per page</Label>
                            <Select value={size.toString()} onValueChange={(value) => setSize(Number(value))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select page size" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="20">20</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Requested Date Range</Label>
                            <DatePickerWithRange
                                dateDefault={requestedDateRange}
                                handleDate={(date) => setRequestedDateRange(date || { from: undefined, to: undefined })}
                            />
                        </div>
                        <div>
                            <Label>Updated Date Range</Label>
                            <DatePickerWithRange
                                dateDefault={updatedDateRange}
                                handleDate={(date) => setUpdatedDateRange(date || { from: undefined, to: undefined })}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" onClick={handleClearFilters}>
                            Clear Filters
                        </Button>
                        <Button onClick={handleSearch}>
                            Search
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Action Type</TableHead>
                            <TableHead>Target Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Requested At</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.items.map((row) => (
                            <TableRow key={row.id}>
                                <TableCell>{row.action_type}</TableCell>
                                <TableCell>{row.target_type}</TableCell>
                                <TableCell>{row.status}</TableCell>
                                <TableCell>
                                    {new Date(row.requested_at).toLocaleString()}
                                </TableCell>
                                <TableCell className="space-x-2">
                                    {/* <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleReject(row)}
                                    >
                                        Reject
                                    </Button>
                                    <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleApprove(row)}
                                    >
                                        Approve
                                    </Button> */}
                                    <Link href={`/campaign-rules/queue-actions/detail?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&id=${row.id}`}>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                        >
                                            Show Detail
                                        </Button>
                                    </Link>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Modal with Detail */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Action Detail</DialogTitle>
                        <DialogDescription>View full action data</DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-2 gap-4 text-sm max-h-[60vh] overflow-y-auto">
                        {selected &&
                            Object.entries(selected).map(([key, value]) => (
                                <div key={key}>
                                    <span className="font-medium">{key}:</span>{" "}
                                    <span className="text-gray-600">
                                        {typeof value === 'object'
                                            ? JSON.stringify(value, null, 2)
                                            : String(value)}
                                    </span>
                                </div>
                            ))}
                    </div>

                    <DialogFooter className="pt-4">
                        <DialogClose asChild>
                            <Button variant="outline">Close</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add pagination controls */}
            {data.metadata.pages > 1 && (
                <div className="mt-4 flex justify-center">
                    <Pagination>
                        <PaginationContent>
                            {page > 1 && (
                                <PaginationItem>
                                    <PaginationPrevious
                                        onClick={() => setPage(prev => Math.max(1, prev - 1))}
                                    />
                                </PaginationItem>
                            )}

                            {Array.from({ length: data.metadata.pages }, (_, i) => i + 1).map((pageNum) => (
                                <PaginationItem key={pageNum}>
                                    <PaginationLink
                                        onClick={() => setPage(pageNum)}
                                        isActive={page === pageNum}
                                    >
                                        {pageNum}
                                    </PaginationLink>
                                </PaginationItem>
                            ))}

                            {page < data.metadata.pages && (
                                <PaginationItem>
                                    <PaginationNext
                                        onClick={() => setPage(prev => Math.min(data.metadata.pages, prev + 1))}
                                    />
                                </PaginationItem>
                            )}
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
};
