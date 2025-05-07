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
import type { PaginatedResponse, TargetHasActionPendingData, TargetPending, RuleHasActionPendingData, PendingActionDetail } from "@/lib/types-rule";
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
import { toast } from "sonner";
import { CreateRuleConst } from "@/constants/rules-constants";

export default function QueueActions() {
    const { getActionPending, getTargetHasActionPending, getRuleHasActionPending, postActionPending } = useApiRule();
    const [selected, setSelected] = useState<TargetPending | null>(null);
    const [rulesOfTarget, setRulesOfTarget] = useState<RuleHasActionPendingData[]>([]);
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    // Filter states
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(50);
    const [sortBy, setSortBy] = useState("requested_at");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [actionType, setActionType] = useState("");
    const [targetId, setTargetId] = useState("");
    const [ruleId, setRuleId] = useState("");
    const [targetType, setTargetType] = useState("campaign");

    const [requestedDateRange, setRequestedDateRange] = useState<DateRange>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });

    const [updatedDateRange, setUpdatedDateRange] = useState<DateRange>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });

    const [data, setData] = useState<PaginatedResponse<TargetHasActionPendingData>>({
        items: [],
        metadata: {
            page: 1,
            page_size: 10,
            total: 0,
            pages: 0,
            has_next: false,
            has_prev: false,
        }
    })

    const [dataConvert, setDataConvert] = useState<PaginatedResponse<TargetPending>>({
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

    const formatRequestedAt = (dateString: string) => {
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const convertResponseData = (data: PaginatedResponse<TargetHasActionPendingData>): PaginatedResponse<TargetPending> => {
        const targetsData: Record<string, TargetPending> = {};
        for (const item of data.items) {
            const formatDate = formatRequestedAt(item.date);
            for (const target of item.targets) {
                const key = `${target.target_id}|${formatDate}`;
                if (!targetsData[key]) {
                    targetsData[key] = {
                        target_id: target.target_id,
                        target_name: target.target_name,
                        status: target.status,
                        date: formatDate,
                        target_type: target.target_type,
                    };
                }
            }
        }

        // Convert the grouped data to the expected PaginatedResponse format
        const finalData: TargetPending[] = Object.values(targetsData).map(target => ({
            target_name: target.target_name,
            target_id: target.target_id,
            status: target.status,
            date: target.date,
            target_type: target.target_type ? target.target_type : "campaign",
        }));

        return {
            items: finalData,
            metadata: data.metadata
        }
    }

    const fetchRuleHasActionPending = useCallback(async (targetId: string, targetType: string) => {
        try {
            console.log("fetchRuleHasActionPending", targetId, targetType);
            const response = await getRuleHasActionPending(
                targetId,
                {
                    target_type: targetType,
                }
            );
            setRulesOfTarget(response.items);
        } catch (error) {
            console.error("Failed to fetch rules has action pending:", error);
        } finally {

        }
    }, [selected, postActionPending]);

    const fetchActionPending = useCallback(async () => {
        // Prevent duplicate calls
        if (isFetchingRef.current) return;

        isFetchingRef.current = true;
        setIsLoading(true);

        try {
            const response = await getTargetHasActionPending({
                target_type: targetType,
                page,
                size,
            });
            const convertData = convertResponseData(response);
            setDataConvert(convertData);
            setData(response);
        } catch (error) {
            console.error("Failed to fetch action pending:", error);
        } finally {
            setIsLoading(false);
            isFetchingRef.current = false;
            initialFetchDoneRef.current = true;
        }
    }, [page, size, sortBy, sortOrder, actionType, targetId, ruleId, requestedDateRange, updatedDateRange, targetType]);

    // Only fetch data on initial mount
    useEffect(() => {
        if (!initialFetchDoneRef.current) {
            fetchActionPending();
        }
    }, [fetchActionPending]);

    // Add effect to watch targetType changes
    useEffect(() => {
        fetchActionPending();
    }, [targetType, fetchActionPending]);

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
        setTargetType("campaign");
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

    const handlePendingAction = async (pendingActions: PendingActionDetail[], isApproved: boolean) => {
        try {
            const pendingActionIds = []
            for (let i = 0; i < pendingActions.length; ++i) {
                pendingActionIds.push(pendingActions[i].action_request_id)
            }
            // Call the API to approve or reject the pending action
            const response = await postActionPending({
                action_request_ids: pendingActionIds,
                approved: isApproved
            });
            console.log("handlePendingAction response", JSON.stringify(response));

            // Show success toast after action is processed
            toast.success(
                isApproved
                    ? "Actions have been approved successfully"
                    : "Actions have been rejected successfully"
            );

            // Refetch data
            fetchActionPending();
            if (selected) {
                fetchRuleHasActionPending(selected.target_id, selected.target_type);
            }
        } catch (error) {
            console.error("Failed to handle pending action:", error);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="space-y-6">
                        {/* Main Filters */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Target Type</Label>
                                <Select value={targetType} onValueChange={setTargetType}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select target type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CreateRuleConst.typeTarget.map((type) => (
                                            <SelectItem key={type.value} value={type.value}>
                                                {type.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Action Type</Label>
                                <Input
                                    placeholder="Filter by action type..."
                                    value={actionType}
                                    onChange={(e) => setActionType(e.target.value)}
                                    className="w-full"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Target ID</Label>
                                <Input
                                    placeholder="Filter by target ID..."
                                    value={targetId}
                                    onChange={(e) => setTargetId(e.target.value)}
                                    className="w-full"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Rule ID</Label>
                                <Input
                                    placeholder="Filter by rule ID..."
                                    value={ruleId}
                                    onChange={(e) => setRuleId(e.target.value)}
                                    className="w-full"
                                />
                            </div>
                        </div>

                        {/* Controls Row */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Sort By</Label>
                                <Select value={sortBy} onValueChange={setSortBy}>
                                    <SelectTrigger className="w-full">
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
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Sort Order</Label>
                                <Select value={sortOrder} onValueChange={(value: "asc" | "desc") => setSortOrder(value)}>
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select sort order" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="asc">Ascending</SelectItem>
                                        <SelectItem value="desc">Descending</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Requested Date Range</Label>
                                <DatePickerWithRange
                                    dateDefault={requestedDateRange}
                                    handleDate={(date) => setRequestedDateRange(date || { from: undefined, to: undefined })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Updated Date Range</Label>
                                <DatePickerWithRange
                                    dateDefault={updatedDateRange}
                                    handleDate={(date) => setUpdatedDateRange(date || { from: undefined, to: undefined })}
                                />
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex justify-start gap-3 pt-2">
                            <Button
                                variant="outline"
                                onClick={handleClearFilters}
                                className="min-w-[100px]"
                            >
                                Clear Filters
                            </Button>
                            <Button
                                onClick={handleSearch}
                                className="min-w-[100px]"
                            >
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
                            <TableHead>Campaign</TableHead>
                            <TableHead>Campaign Type</TableHead>
                            <TableHead>Requested At</TableHead>
                            <TableHead>Remain time</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {dataConvert.items.map((row) => (
                            <TableRow key={row.target_id}>
                                <TableCell>{row.target_name}</TableCell>
                                <TableCell>{row.status}</TableCell>
                                <TableCell>
                                    {row.date}
                                </TableCell>
                                <TableCell></TableCell>
                                <TableCell className="space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setSelected(row);
                                            setOpen(true);
                                            fetchRuleHasActionPending(row.target_id, row.target_type);
                                        }}
                                    >
                                        Action
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Modal with Detail */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="w-full max-w-[90vw] lg:max-w-[80vw] max-h-[85vh] overflow-y-auto p-6 dark:border-gray-500">
                    <DialogHeader>
                        <DialogTitle>Campaign Action Details</DialogTitle>
                        <DialogDescription>
                            {selected?.target_name && (
                                <span className="font-medium">{selected.target_name} ({selected.target_id})</span>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-[60vh] overflow-y-auto mt-4">
                        {rulesOfTarget.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                No rules with pending actions found for this campaign.
                            </div>
                        ) : (
                            rulesOfTarget.map((item, index) => (
                                <div key={index} className="mb-6 border rounded-md overflow-hidden">
                                    <div className="bg-muted py-2 px-4 font-semibold border-b">
                                        Trigger Date: {new Date(item.date).toLocaleDateString('en-GB', {
                                            weekday: 'long',
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Rule Name</TableHead>
                                                <TableHead>Actions</TableHead>
                                                <TableHead className="text-right">Frequency</TableHead>
                                                <TableHead></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {item.rules.map((rule) => (
                                                <TableRow key={rule.rule_id}>
                                                    <TableCell>
                                                        <div className="font-medium">{rule.rule_name}</div>
                                                        <div className="text-xs text-muted-foreground">ID: {rule.rule_id}</div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {rule.actions.map((action, actionIndex) => (
                                                            <div key={actionIndex} className="mb-1">
                                                                <span className="capitalize font-medium">
                                                                    {action.type.replace(/_/g, ' ')}
                                                                </span>
                                                                <span className="capitalize font-medium"> {action.params?.value}</span>
                                                                {action.params?.method && (
                                                                    <span className="font-medium">
                                                                        {''}{action.params.method === "percentage" ? `%` : ``}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        {rule.actions[0]?.action_frequency ?
                                                            `${rule.actions[0].action_frequency} mins` : '-'}
                                                    </TableCell>
                                                    <TableCell className="space-x-2 text-right">
                                                        <Button
                                                            className="bg-emerald-300 hover:bg-emerald-400"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => {
                                                                handlePendingAction(rule.pending_actions, true)
                                                            }}
                                                        >
                                                            Approve
                                                        </Button>
                                                        <Button
                                                            className="bg-red-300 hover:bg-red-400"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => {
                                                                handlePendingAction(rule.pending_actions, false)
                                                            }}
                                                        >
                                                            Reject
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            ))
                        )}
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
