"use client";
import { Button } from "@/components/ui/button";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { convertTimeToGMT7 } from "@/lib/rule-util";
import { useCallback, useEffect, useState } from "react";

import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import PaginationComponent from "@/components/custom/campaign-rules/PaginationComponent";
import { createDefaultFilters, OptimizerFilter, OptimizerFilterOptions, OptimizerFilters, OptimizerFilterType } from "@/components/custom/campaign-rules/rule-filter";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { ExecutionFilter } from "@/lib/types-rule";
import { addDays, format } from "date-fns";
import { SlidersHorizontalIcon } from "lucide-react";
import { AccountSelector } from "../../campaigns/account-selector";
import { useKeysProvider } from "../hooks/use-keys-provider";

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
    campaign_id: string | null;
    campaign_name: string | null;
    adset_id: string | null;
    adset_name: string | null;
    rule_id: string;
    requested_at: string;
    requested_by: string;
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
    const {
        adAccountId, adAccounts, defaultAdAccountId,
        handleChangeAdAccount
    } = useKeysProvider();

    const { getActionExecutions } = useApiRule();
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);

    const [actionExecutions, setActionExecutions] = useState<ActionExecution[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isFiltersOpen, setIsFiltersOpen] = useState(true);

    // Initialize filters with default values
    const initialFilters: Partial<OptimizerFilters> = {
        dateRange: {
            from: addDays(new Date(), -7),
            to: new Date()
        },
        sortBy: "requested_at",
        sortOrder: "desc",
    }
    const [ruleFilters, setRuleFilters] = useState<OptimizerFilters>(createDefaultFilters(initialFilters));

    function toExecutionFilter(filters: OptimizerFilters): ExecutionFilter {
        const requestedAfter = filters.dateRange.from ? format(filters.dateRange.from, 'yyyy-MM-dd') : undefined;
        const requestedBefore = filters.dateRange.to ? format(filters.dateRange.to, 'yyyy-MM-dd') : undefined;
        return {
            actionType: filters.actionType,
            status: filters.status,
            targetType: filters.target,
            ruleNamesOrIds: [filters.ruleName],
            //target_id: [filters.targetName], //dont send targetNamesOrIds key since not check name in backend
            target_mixed: [filters.targetName],
            dateAfter: requestedAfter,
            dateBefore: requestedBefore
        };
    }

    const filterOptions: OptimizerFilterOptions = {
        actionTypeOptions: [
            { label: "All action types", value: "*" },
            { label: "Increase Budget", value: "increase_budget" },
            { label: "Decrease Budget", value: "decrease_budget" },
            { label: "Set Budget", value: "set_budget" },
            { label: "Pause", value: "pause" },
            { label: "Start", value: "start" },
        ],
        statusOptions: [
            { label: "All Statuses", value: "*" },
            { label: "Requested", value: "requested" },
            { label: "Pending Approval", value: "pending_approval" },
            { label: "Pending Provider Approval", value: "pending_provider_approval" },
            { label: "Approved", value: "approved" },
            { label: "Rejected", value: "rejected" },
            { label: "Pending Execution", value: "pending_execution" },
            { label: "Executing", value: "executing" },
            { label: "Completed", value: "completed" },
            { label: "Failed", value: "failed" },
            { label: "Failed Validation", value: "failed_validation" },
            { label: "Skipped", value: "skipped" },
            { label: "Blocked (Limit)", value: "blocked_limit" },
            { label: "Blocked (Frequency)", value: "blocked_frequency" },
            { label: "Expired", value: "expired" }
        ],
        targetOptions: getEnabledOptions('typeTarget'),
        sortByOptions: [
            { label: "Time Requested", value: "requested_at" },
            { label: "Time Executed", value: "executed_at" },
            { label: "Status", value: "status" },
            { label: "Action Type", value: "action_type" },
            { label: "Target Type", value: "target_type" }
        ],
        sortOrderOptions: [
            { label: "Ascending", value: "asc" },
            { label: "Descending", value: "desc" }
        ]
    };

    const enabledFilters: OptimizerFilterType[] = [
        'actionType', 'status', 'target', 'targetName', 'ruleName', 'dateRange',
        'sortBy', 'sortOrder'
    ];

    // Handle filter changes from the reusable component
    const handleFiltersChange = useCallback((newFilters: OptimizerFilters) => {
        setRuleFilters(newFilters);
    }, []);

    // Fetch action executions when component mounts or filters change
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const forceRefreshData = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const sortBy = ruleFilters.sortBy || "requested_at";
                const sortOrder = ruleFilters.sortOrder || "desc";

                const response = await getActionExecutions({
                    page: currentPage,
                    size: itemsPerPage,
                    sort_by: sortBy,
                    sort_order: sortOrder,
                    filters: toExecutionFilter(ruleFilters),
                });
                setActionExecutions(response.items);
                setTotalItems(response.metadata.total);

            } catch (error) {
                console.error("Failed to fetch action executions:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [refreshTrigger, currentPage, ruleFilters, getActionExecutions, itemsPerPage, adAccountId]);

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
                <div className="flex items-center gap-2">
                    <AccountSelector
                        adAccounts={adAccounts}
                        handleChangeAdAccount={handleChangeAdAccount}
                        defaultAdAccountId={adAccountId ?? defaultAdAccountId}
                    />
                    <Button variant="outline" onClick={() => setIsFiltersOpen(!isFiltersOpen)}>
                        <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                        Filters
                    </Button>
                </div>
            </div>

            <OptimizerFilter
                filters={ruleFilters}
                onFiltersChange={handleFiltersChange}
                enabledFilters={enabledFilters}
                filterOptions={filterOptions}
                isVisible={isFiltersOpen}
                onToggleVisibility={() => setIsFiltersOpen(!isFiltersOpen)}
                onSearch={() => {
                    if (currentPage !== 1) setCurrentPage(1);
                }}
                onClear={() => {
                    setCurrentPage(1);
                }}
            />

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[120px]">Time Requested</TableHead>
                            <TableHead className="w-[120px]">Time Executed</TableHead>
                            <TableHead className="w-[80px]">Status</TableHead>
                            <TableHead className="w-[100px]">Action Type</TableHead>
                            <TableHead className="w-[80px]">Target Type</TableHead>
                            <TableHead className="w-[300px]">Campaign</TableHead>
                            <TableHead className="w-[300px]">Adset</TableHead>
                            <TableHead className="w-[100px]">Requested By</TableHead>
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
                                    <TableCell className=" w-[300px]">
                                        <NameIdCell maxLength={50} name={item.campaign_name || ""} id={item.campaign_id || ""} />
                                    </TableCell>
                                    <TableCell className="w-[300px]">
                                        <NameIdCell maxLength={50} name={item.adset_name || ""} id={item.adset_id || ""} />
                                    </TableCell>
                                    <TableCell className="text-xs w-[100px]">
                                        <NameIdCell maxLength={20} name={item.requested_by} id="" />
                                    </TableCell>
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

            <PaginationComponent
                currentPage={currentPage}
                totalPages={Math.ceil(totalItems / itemsPerPage)}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
            />
        </div>
    );
}