"use client";
import { useEffect, useState, useRef } from "react";
import { DateRange } from "react-day-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { convertTimeToGMT7 } from "@/lib/rule-util";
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
} from "@/components/ui/table";
import { addDays } from "date-fns";
import { format } from 'date-fns';
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { SlidersHorizontalIcon } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const ITEMS_PER_PAGE = 20;

// Helper function to generate smart pagination range
const generatePaginationRange = (currentPage: number, totalPages: number, maxVisible: number = 7) => {
    // If total pages is less than or equal to maxVisible, show all pages
    if (totalPages <= maxVisible) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const sideWidth = Math.floor((maxVisible - 3) / 2); // Pages on each side of current page
    const leftRange = Math.max(1, currentPage - sideWidth);
    const rightRange = Math.min(totalPages, currentPage + sideWidth);

    const range: (number | string)[] = [];

    // Always include first page
    if (leftRange > 1) {
        range.push(1);
        if (leftRange > 2) {
            range.push('ellipsis-start');
        }
    }

    // Add pages around current page
    for (let i = leftRange; i <= rightRange; i++) {
        range.push(i);
    }

    // Always include last page
    if (rightRange < totalPages) {
        if (rightRange < totalPages - 1) {
            range.push('ellipsis-end');
        }
        range.push(totalPages);
    }

    return range;
};

// Định nghĩa các loại dữ liệu
interface ExecutionResult {
    success: boolean;
    details: string;
    final_budget?: number;
    old_daily_budget?: number;
    [key: string]: any;
}

interface ActionExecution {
    id: string;
    status: string;
    execution_result: ExecutionResult | null;
    executed_at: string | null;
    action_type: string;
    target_type: string;
    target_id: string;
    rule_id: string;
    requested_at: string;
    requested_by: string;
}

interface PaginatedResponse<T> {
    items: T[];
    metadata: {
        page: number;
        page_size: number;
        total: number;
        pages: number;
        has_next: boolean;
        has_prev: boolean;
    };
}

// Component show details of execution result
const ExecutionResultViewer = ({ result }: { result: ExecutionResult | null }) => {
    if (!result) {
        return <span className="text-xs text-muted-foreground">No details available</span>;
    }

    return (
        <div className="text-xs space-y-1">
            <div className={`font-medium ${result.success ? 'text-green-600' : 'text-red-600'}`}>
                {result.success ? 'Success' : 'Failed'}
            </div>
            <div>{result.details}</div>
            {result.old_daily_budget !== undefined && (
                <div>
                    Budget: <span className="text-red-600">${result.old_daily_budget}</span> →
                    <span className="text-green-600 font-medium"> ${result.final_budget}</span>
                </div>
            )}
            {Object.entries(result)
                .filter(([key]) => !['success', 'details', 'old_daily_budget', 'final_budget'].includes(key))
                .map(([key, value]) => (
                    <div key={key}>
                        <span className="font-medium">{key.replace(/_/g, ' ')}:</span> {JSON.stringify(value)}
                    </div>
                ))}
        </div>
    );
};

export function ActionExecutionsSection() {
    const { getActionExecutions } = useApiRule();
    const [actionType, setActionType] = useState("all");
    const [status, setStatus] = useState("all");
    const [targetId, setTargetId] = useState("");
    const [targetType, setTargetType] = useState("all");
    const [ruleId, setRuleId] = useState("");
    const [requestedBy, setRequestedBy] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
    const [sortBy, setSortBy] = useState("requested_at");
    const [sortOrder, setSortOrder] = useState("desc");
    const [dateRange, setDateRange] = useState<DateRange>({
        from: addDays(new Date(), -7),
        to: new Date(),
    });
    const [actionExecutions, setActionExecutions] = useState<ActionExecution[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isFiltersOpen, setIsFiltersOpen] = useState(true);

    const fetchActionExecutions = async (pageToFetch: number) => {
        setIsLoading(true);
        try {
            const requestedAfter = dateRange.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
            const requestedBefore = dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;

            const response = await getActionExecutions({
                page: pageToFetch,
                size: itemsPerPage,
                sort_by: sortBy,
                sort_order: sortOrder,
                action_type: actionType === "all" ? undefined : actionType,
                status: status === "all" ? undefined : status,
                target_id: targetId || undefined,
                target_type: targetType === "all" ? undefined : targetType,
                rule_id: ruleId || undefined,
                requested_after: requestedAfter,
                requested_before: requestedBefore,
                requested_by: requestedBy || undefined,
            });
            setActionExecutions(response.items);
            setTotalItems(response.metadata.total);
        } catch (error) {
            console.error("Failed to fetch action executions:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchActionExecutions(currentPage);
    }, [currentPage, itemsPerPage, sortBy, sortOrder, actionType, status, targetId, targetType, ruleId, requestedBy, dateRange]);

    useEffect(() => {
        setCurrentPage(1);
    }, [actionType, status, targetType, ruleId, requestedBy, dateRange, sortBy, sortOrder, itemsPerPage]);

    const handleClearFilters = () => {
        setActionType("all");
        setStatus("all");
        setTargetId("");
        setTargetType("all");
        setRuleId("");
        setRequestedBy("");
        setSortBy("requested_at");
        setSortOrder("desc");
        setDateRange({
            from: addDays(new Date(), -7),
            to: new Date(),
        });
    };

    const handleApplyFilters = () => {
        setCurrentPage(1);
    };

    const getStatusBadgeClass = (status: string) => {
        switch (status) {
            case 'requested':
                return 'bg-blue-100 text-blue-800 border border-blue-200';
            case 'pending_approval':
                return 'bg-yellow-100 text-yellow-800 border border-yellow-200';
            case 'approved':
                return 'bg-green-100 text-green-800 border border-green-200';
            case 'rejected':
                return 'bg-red-100 text-red-800 border border-red-200';
            case 'pending_execution':
                return 'bg-indigo-100 text-indigo-800 border border-indigo-200';
            case 'executing':
                return 'bg-purple-100 text-purple-800 border border-purple-200';
            case 'completed':
                return 'bg-green-100 text-green-800 border border-green-200';
            case 'failed':
                return 'bg-red-100 text-red-800 border border-red-200';
            case 'failed_validation':
                return 'bg-orange-100 text-orange-800 border border-orange-200';
            case 'skipped':
                return 'bg-gray-100 text-gray-800 border border-gray-200';
            case 'blocked_limit':
                return 'bg-amber-100 text-amber-800 border border-amber-200';
            case 'blocked_frequency':
                return 'bg-amber-100 text-amber-800 border border-amber-200';
            case 'expired':
                return 'bg-slate-100 text-slate-800 border border-slate-200';
            default:
                return 'bg-gray-100 text-gray-800 border border-gray-200';
        }
    };

    const renderActionType = (type: string) => {
        switch (type) {
            case 'increase_budget':
                return 'Increase Budget';
            case 'decrease_budget':
                return 'Decrease Budget';
            case 'rebalance_budget':
                return 'Rebalance Budget';
            case 'set_budget':
                return 'Set Budget';
            case 'pause':
                return 'Pause';
            case 'start':
                return 'Start';
            default:
                return type.replace(/_/g, ' ');
        }
    };

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">
            <div className="mb-6 flex justify-between items-center">
                <h1 className="text-2xl font-bold">Action Executions</h1>
                <Button variant="outline" onClick={() => setIsFiltersOpen(!isFiltersOpen)}>
                    <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                    Filters
                </Button>
            </div>

            <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="mb-6">
                <CollapsibleContent>
                    <Card>
                        <CardHeader>
                            <CardTitle>Filter Action Executions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <div>
                                    <Label htmlFor="actionType">Action Type</Label>
                                    <Select value={actionType} onValueChange={setActionType} name="actionType">
                                        <SelectTrigger id="actionType">
                                            <SelectValue placeholder="All action types" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All action types</SelectItem>
                                            <SelectItem value="increase_budget">Increase Budget</SelectItem>
                                            <SelectItem value="decrease_budget">Decrease Budget</SelectItem>
                                            <SelectItem value="set_budget">Set Budget</SelectItem>
                                            <SelectItem value="pause">Pause</SelectItem>
                                            <SelectItem value="start">Start</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="status">Status</Label>
                                    <Select value={status} onValueChange={setStatus} name="status">
                                        <SelectTrigger id="status">
                                            <SelectValue placeholder="All statuses" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All statuses</SelectItem>
                                            <SelectItem value="requested">Requested</SelectItem>
                                            <SelectItem value="pending_approval">Pending Approval</SelectItem>
                                            <SelectItem value="pending_provider_approval">Pending Provider Approval</SelectItem>
                                            <SelectItem value="approved">Approved</SelectItem>
                                            <SelectItem value="rejected">Rejected</SelectItem>
                                            <SelectItem value="pending_execution">Pending Execution</SelectItem>
                                            <SelectItem value="executing">Executing</SelectItem>
                                            <SelectItem value="completed">Completed</SelectItem>
                                            <SelectItem value="failed">Failed</SelectItem>
                                            <SelectItem value="failed_validation">Failed Validation</SelectItem>
                                            <SelectItem value="skipped">Skipped</SelectItem>
                                            <SelectItem value="blocked_limit">Blocked (Limit)</SelectItem>
                                            <SelectItem value="blocked_frequency">Blocked (Frequency)</SelectItem>
                                            <SelectItem value="expired">Expired</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="targetType">Target Type</Label>
                                    <Select value={targetType} onValueChange={setTargetType} name="targetType">
                                        <SelectTrigger id="targetType">
                                            <SelectValue placeholder="All target types" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All target types</SelectItem>
                                            <SelectItem value="campaign">Campaign</SelectItem>
                                            <SelectItem value="adset">Adset</SelectItem>
                                            <SelectItem value="ad">Ad</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="targetId">Target ID</Label>
                                    <Input
                                        id="targetId"
                                        placeholder="Target ID..."
                                        value={targetId}
                                        onChange={(e) => setTargetId(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="ruleId">Rule ID</Label>
                                    <Input
                                        id="ruleId"
                                        placeholder="Rule ID..."
                                        value={ruleId}
                                        onChange={(e) => setRuleId(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="requestedBy">Requested By</Label>
                                    <Input
                                        id="requestedBy"
                                        placeholder="Requested by..."
                                        value={requestedBy}
                                        onChange={(e) => setRequestedBy(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="dateRange">Date Range</Label>
                                    <DatePickerWithRange
                                        dateDefault={dateRange}
                                        handleDate={(date) => setDateRange(date || { from: undefined, to: undefined })}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="sortBy">Sort By</Label>
                                    <Select value={sortBy} onValueChange={setSortBy} name="sortBy">
                                        <SelectTrigger id="sortBy">
                                            <SelectValue placeholder="Sort by" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="requested_at">Requested At</SelectItem>
                                            <SelectItem value="executed_at">Executed At</SelectItem>
                                            <SelectItem value="action_type">Action Type</SelectItem>
                                            <SelectItem value="status">Status</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="sortOrder">Sort Order</Label>
                                    <Select value={sortOrder} onValueChange={setSortOrder} name="sortOrder">
                                        <SelectTrigger id="sortOrder">
                                            <SelectValue placeholder="Sort order" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="asc">Ascending</SelectItem>
                                            <SelectItem value="desc">Descending</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button variant="outline" onClick={handleClearFilters}>
                                    Clear Filters
                                </Button>
                                <Button onClick={handleApplyFilters}>Apply Filters</Button>
                            </div>
                        </CardContent>
                    </Card>
                </CollapsibleContent>
            </Collapsible>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[120px]">Time Requested</TableHead>
                            <TableHead className="w-[120px]">Time Executed</TableHead>
                            <TableHead className="w-[100px]">Status</TableHead>
                            <TableHead className="w-[150px]">Action Type</TableHead>
                            <TableHead className="w-[100px]">Target Type</TableHead>
                            <TableHead className="w-[150px]">Target ID</TableHead>
                            <TableHead className="w-[200px]">Requested By</TableHead>
                            <TableHead>Execution Result</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    Loading action executions...
                                </TableCell>
                            </TableRow>
                        ) : actionExecutions.length > 0 ? (
                            actionExecutions.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="text-xs">
                                        <div className="flex flex-col">
                                            {(() => {
                                                const timeInBangkok = convertTimeToGMT7(new Date(item.requested_at))
                                                return (
                                                    <>
                                                        <span>{format(timeInBangkok, 'yyyy-MM-dd')}</span>
                                                        <span className="text-muted-foreground">{format(timeInBangkok, 'HH:mm:ss')}</span>
                                                    </>
                                                );
                                            })()}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs">
                                        {item.executed_at ? (
                                            <div className="flex flex-col">
                                                {(() => {
                                                    const timeInBangkok = convertTimeToGMT7(new Date(item.executed_at))
                                                    return (
                                                        <>
                                                            <span>{format(timeInBangkok, 'yyyy-MM-dd')}</span>
                                                            <span className="text-muted-foreground">{format(timeInBangkok, 'HH:mm:ss')}</span>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusBadgeClass(item.status)}`}>
                                            {item.status.replace(/_/g, ' ')}
                                        </span>
                                    </TableCell>
                                    <TableCell>{renderActionType(item.action_type)}</TableCell>
                                    <TableCell>{item.target_type}</TableCell>
                                    <TableCell className="text-xs font-mono">{item.target_id}</TableCell>
                                    <TableCell className="text-xs">{item.requested_by}</TableCell>
                                    <TableCell>
                                        <ExecutionResultViewer result={item.execution_result} />
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">
                                    No action executions found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {totalItems > 0 && Math.ceil(totalItems / itemsPerPage) > 1 && (
                <div className="mt-4 flex justify-center">
                    <Pagination>
                        <PaginationContent>
                            {currentPage > 1 && (
                                <PaginationItem>
                                    <PaginationPrevious onClick={() => setCurrentPage(prev => prev - 1)} />
                                </PaginationItem>
                            )}
                            {generatePaginationRange(currentPage, Math.ceil(totalItems / itemsPerPage)).map((item, index) => {
                                if (typeof item === 'string') {
                                    return (
                                        <PaginationItem key={`${item}-${index}`}>
                                            <PaginationEllipsis />
                                        </PaginationItem>
                                    );
                                }
                                return (
                                    <PaginationItem key={item}>
                                        <PaginationLink
                                            onClick={() => setCurrentPage(item)}
                                            isActive={currentPage === item}
                                        >
                                            {item}
                                        </PaginationLink>
                                    </PaginationItem>
                                );
                            })}
                            {currentPage < Math.ceil(totalItems / itemsPerPage) && (
                                <PaginationItem>
                                    <PaginationNext onClick={() => setCurrentPage(prev => prev + 1)} />
                                </PaginationItem>
                            )}
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
            {totalItems > 0 && (
                <div className="mt-1 text-center text-xs text-muted-foreground">
                    Page {currentPage} of {Math.ceil(totalItems / itemsPerPage)} ({totalItems} items)
                </div>
            )}
        </div>
    );
}
