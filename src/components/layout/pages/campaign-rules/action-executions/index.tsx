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
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 20;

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

// Component hiển thị chi tiết kết quả thực thi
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
    const [isSearchTriggered, setIsSearchTriggered] = useState(false);
    const hasFetchedInitially = useRef(false);

    useEffect(() => {
        const fetchActionExecutions = async () => {
            if (!isSearchTriggered && hasFetchedInitially.current) return;
            hasFetchedInitially.current = true;

            try {
                const requestedAfter = dateRange.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined;
                const requestedBefore = dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined;

                const response = await getActionExecutions({
                    page: currentPage,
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
            }
        };
        fetchActionExecutions();
    }, [currentPage, itemsPerPage, isSearchTriggered, sortBy, sortOrder]);

    useEffect(() => {
        setIsSearchTriggered(false);
    }, [actionType, status, targetId, targetType, ruleId, requestedBy, dateRange]);

    useEffect(() => {
        setCurrentPage(1);
    }, [actionType, status, targetType, dateRange]);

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
            <div className="mb-6 space-y-4">
                <h1 className="text-2xl font-bold">Action Executions</h1>
                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Filter</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-4">
                                <div>
                                    <Label className="text-sm font-semibold">Action Type</Label>
                                    <Select value={actionType} onValueChange={setActionType}>
                                        <SelectTrigger className="w-full">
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
                                    <Label className="text-sm font-semibold">Status</Label>
                                    <Select value={status} onValueChange={setStatus}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="All statuses" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All statuses</SelectItem>
                                            <SelectItem value="requested">Requested</SelectItem>
                                            <SelectItem value="pending_approval">Pending Approval</SelectItem>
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
                                    <Label className="text-sm font-semibold">Target Type</Label>
                                    <Select value={targetType} onValueChange={setTargetType}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="All target types" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All target types</SelectItem>
                                            <SelectItem value="campaign">Campaign</SelectItem>
                                            <SelectItem value="adset">Ad Set</SelectItem>
                                            <SelectItem value="ad">Ad</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label className="text-sm font-semibold">Target ID</Label>
                                    <Input
                                        placeholder="Target ID..."
                                        value={targetId}
                                        onChange={(e) => setTargetId(e.target.value)}
                                        className="w-full"
                                    />
                                </div>

                                <div>
                                    <Label className="text-sm font-semibold">Rule ID</Label>
                                    <Input
                                        placeholder="Rule ID..."
                                        value={ruleId}
                                        onChange={(e) => setRuleId(e.target.value)}
                                        className="w-full"
                                    />
                                </div>

                                <div>
                                    <Label className="text-sm font-semibold">Requested By</Label>
                                    <Input
                                        placeholder="Requested by..."
                                        value={requestedBy}
                                        onChange={(e) => setRequestedBy(e.target.value)}
                                        className="w-full"
                                    />
                                </div>

                                <div>
                                    <Label className="text-sm font-semibold">Date Range</Label>
                                    <DatePickerWithRange
                                        dateDefault={dateRange}
                                        handleDate={(date) => setDateRange(date || { from: undefined, to: undefined })}
                                    />
                                </div>

                                <div>
                                    <Label className="text-sm font-semibold">Sort By</Label>
                                    <Select value={sortBy} onValueChange={setSortBy}>
                                        <SelectTrigger className="w-full">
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
                                    <Label className="text-sm font-semibold">Sort Order</Label>
                                    <Select value={sortOrder} onValueChange={setSortOrder}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Sort order" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="asc">Ascending</SelectItem>
                                            <SelectItem value="desc">Descending</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="flex justify-start gap-4">
                    <Button variant="outline" onClick={() => {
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
                        setIsSearchTriggered(false);
                    }}>
                        Clear Filter
                    </Button>

                    <Button variant="default" onClick={() => setIsSearchTriggered(true)}>
                        Search
                    </Button>
                </div>
            </div>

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
                        {actionExecutions.map((item) => (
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
                        ))}
                    </TableBody>
                </Table>
            </div>

            {totalItems > ITEMS_PER_PAGE && (
                <div className="mt-4 flex justify-center">
                    <Pagination>
                        <PaginationContent>
                            <div className="mt-4 flex justify-center">
                                <Button
                                    variant="outline"
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={currentPage === 1}
                                >
                                    Trang trước
                                </Button>

                                <span className="mx-2">{currentPage} / {Math.ceil(totalItems / itemsPerPage)}</span>

                                <Button
                                    variant="outline"
                                    onClick={() => setCurrentPage(prev => prev + 1)}
                                    disabled={currentPage >= Math.ceil(totalItems / itemsPerPage)}
                                >
                                    Trang sau
                                </Button>
                            </div>

                            <div className="mt-2 text-center text-sm text-muted-foreground">
                                Hiển thị {(currentPage - 1) * itemsPerPage + 1} đến {Math.min(currentPage * itemsPerPage, totalItems)} của {totalItems} mục
                            </div>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}
