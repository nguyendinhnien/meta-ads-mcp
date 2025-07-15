"use client";
import { createDefaultFilters, OptimizerFilter, OptimizerFilterOptions, OptimizerFilters, OptimizerFilterType } from "@/components/custom/campaign-rules/rule-filter";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import type { PaginatedResponse, PendingActionDetail, QueueActionFilter, RuleHasActionPendingData, RulePending, TargetHasActionPendingData, TargetPending } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { addDays, format } from "date-fns";
import { SlidersHorizontalIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CannotApproveDialog } from "./dialog/cannot-approve-dialog";
import { ConflictDialog } from './dialog/conflict-dialog';

export default function QueueActions() {
    const { keys } = useKeys();
    const games = keys.games || [];
    const user = keys.userInfo || { username: "unknown" };
    const countries = keys.countries || [];
    const workspace = keys.workspace;
    const filteredCountries =
        Array.isArray(countries) &&
            Array.isArray(workspace?.manageCountries)
            ? countries.filter(
                (country: any) =>
                    workspace.manageCountries.includes(country.code)
            ).sort((a: any, b: any) => a.code.localeCompare(b.code))
            : [];

    const { getActionPending, getTargetHasActionPending, getRuleHasActionPending, postActionPending, getConflictActionPending, updateActionToExpired } = useApiRule();
    const [selected, setSelected] = useState<TargetPending | null>(null);
    const [rulesOfTarget, setRulesOfTarget] = useState<RuleHasActionPendingData[]>([]);
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [page, setPage] = useState(1);
    const [size, setSize] = useState(100);
    const [targetType, setTargetType] = useState("campaign");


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

    // Initialize filters with default values
    const initialFilters: Partial<OptimizerFilters> = {
        dateRange: {
            from: addDays(new Date(), -7),
            to: new Date()
        },
        targetSingle: "campaign",
    }
    const [isFiltersOpen, setIsFiltersOpen] = useState(true);
    const [ruleFilters, setRuleFilters] = useState<OptimizerFilters>(createDefaultFilters(initialFilters));

    function toQueueActionFilter(filters: OptimizerFilters): QueueActionFilter {
        const requestedAfter = filters.dateRange.from ? format(filters.dateRange.from, 'yyyy-MM-dd') : undefined;
        const requestedBefore = filters.dateRange.to ? format(filters.dateRange.to, 'yyyy-MM-dd') : undefined;
        return {
            target_type: [],
            dateAfter: requestedAfter,
            dateBefore: requestedBefore,
            platform: filters.platform,
            app_code: filters.game,
            country_code: filters.countryCode,
            campaign_names_or_ids: [filters.campaignName],
            adset_names_or_ids: [filters.adsetName],
            rule_names_or_ids: [filters.ruleName],
        };
    }

    const filterOptions: OptimizerFilterOptions = {
        targetSingleOptions: getEnabledOptions('typeTarget'),
        gameOptions: games.map(game => ({
            value: game.appNameID,
            label: `${game.appNameID} (${game.appName})`
        })),
        platformOptions: getEnabledOptions("platformsDevice"),
        countryCodeOptions: filteredCountries.map((country: any) => ({
            value: country.code,
            label: `${country.code.toUpperCase()} - ${country.name}`
        })),
    };

    const enabledFilters: OptimizerFilterType[] = [
        'targetSingle', 'ruleName', 'dateRange', 'game', 'platform', 'countryCode',
        'campaignName',
        ...(targetType === "adset" ? ['adsetName'] as OptimizerFilterType[] : [])
    ];

    // Handle filter changes from the reusable component
    const handleFiltersChange = useCallback((newFilters: OptimizerFilters) => {
        setRuleFilters(newFilters);
    }, []);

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
                        target_type: target.target_type,
                        target_parent_id: target.target_parent_id,
                        target_parent_name: target.target_parent_name,
                        target_parent_type: target.target_parent_type,
                        date: formatDate,
                        rules: target.rules,
                    };
                }
            }
        }

        // Convert the grouped data to the expected PaginatedResponse format
        const finalData: TargetPending[] = Object.values(targetsData).map(target => ({
            target_name: target.target_name,
            target_id: target.target_id,
            target_type: target.target_type ? target.target_type : "campaign",
            target_parent_id: target.target_parent_id,
            target_parent_name: target.target_parent_name,
            target_parent_type: target.target_parent_type,
            date: target.date,
            rules: target.rules
        }));

        return {
            items: finalData,
            metadata: data.metadata
        }
    }

    const fetchRuleHasActionPending = useCallback(async (targetId: string, targetType: string) => {
        try {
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

    // Fetch action pending data
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const forceRefreshData = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    useEffect(() => {
        const fetchData = async () => {
            // Prevent duplicate calls
            if (isFetchingRef.current) return;

            isFetchingRef.current = true;
            setIsLoading(true);

            try {
                const filterTtargetType = ruleFilters.targetSingle || "campaign";
                if (filterTtargetType !== targetType) {
                    setTargetType(filterTtargetType);
                }

                const response = await getTargetHasActionPending({
                    page: page,
                    size: size,
                    target_type: filterTtargetType,
                    filters: toQueueActionFilter(ruleFilters),
                });
                const convertData = convertResponseData(response);
                setDataConvert(convertData);
                setData(response);
            } catch (error) {
                console.error("Failed to fetch action pending:", error);
            } finally {
                setIsLoading(false);
                isFetchingRef.current = false;
            }
        }

        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshTrigger, page, ruleFilters, getTargetHasActionPending, size]);


    const formatTimeRemaining = (seconds: number | null): string => {
        if (seconds === null) return "--";

        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        const parts = [];
        if (days > 0) parts.push(`${days}d`);
        if (hours > 0) parts.push(`${hours}h`);
        if (minutes > 0) parts.push(`${minutes}m`);

        return parts.length > 0 ? parts.join(' ') : '0m';
    };

    // Budget conflict confirmation dialog state
    const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
    const [conflictRuleId, setConflictRuleId] = useState<string>("");
    const [conflictActionId, setConflictActionId] = useState<string>("");
    const [conflictRules, setConflictRules] = useState<RulePending[]>([]);

    // Cannot approve dialog state
    const [cannotApproveDialogOpen, setCannotApproveDialogOpen] = useState(false);
    const [cannotApproveFailDetails, setCannotApproveFailDetails] = useState<PendingActionDetail[]>([]);
    const handleCannotApproveClose = () => {
        setCannotApproveDialogOpen(false);
        setCannotApproveFailDetails([]);
    };
    // Add loading states
    const [isProcessingAction, setIsProcessingAction] = useState<string | null>(null); // Store the rule_id being processed
    const [isRefreshingData, setIsRefreshingData] = useState(false);

    const handlePendingAction = async (conflictRuleId: string, pendingActions: PendingActionDetail[], isApproved: boolean) => {
        try {
            const actionHandleType = pendingActions[0]?.action_type;
            const isBudgetAction = actionHandleType === "rebalance_budget" || actionHandleType === "increase_budget"
                || actionHandleType === "decrease_budget" || actionHandleType === "set_budget";

            // Check conflict for budget actions
            if (isApproved && isBudgetAction) {
                // Get the target_id from the first pending action
                const targetId = selected?.target_id;

                if (targetId) {
                    const response = await getConflictActionPending(targetId);
                    // Filter conflict_rules to only include rules that have different rule_id
                    const filteredConflictRules = (response.conflict_rules || [])
                        .filter(rule => {
                            return rule.rule_id !== conflictRuleId;
                        })
                        // comment for test
                        .filter(rule => {
                            return rule.pending_actions.some(
                                a => a.action_status === "pending_provider_approval"
                                    || a.action_status === "executing");
                        });

                    setConflictRules(filteredConflictRules);

                    // If there are more than 1 conflicting rules, open the conflict dialog
                    if (filteredConflictRules && filteredConflictRules.length > 0) {
                        setConflictDialogOpen(true);
                        return;
                    }

                    // If no conflicts proceed directly with approval
                    await executeActionApproval(pendingActions, isApproved, conflictRuleId);
                    return;
                }
            } else {
                // If rejected, directly execute the action approval
                await executeActionApproval(pendingActions, isApproved, conflictRuleId);
                return;
            }
        } catch (error) {
            console.error("Failed to handle pending action:", error);
            toast.error("Failed to process action. Please try again.");
        }
    };

    const executeActionApproval = async (pendingActions: PendingActionDetail[],
        isApproved: boolean, ruleId: string) => {
        try {
            setIsProcessingAction(ruleId);
            const pendingActionIds = pendingActions.map(action => action.action_request_id);

            // Call the API to approve or reject the pending action
            const response = await postActionPending({
                action_request_ids: pendingActionIds,
                approved: isApproved
            });
            console.log("executeActionApproval response", response);

            // Show success toast after action is processed
            toast.success(
                isApproved
                    ? "Actions have been approved successfully"
                    : "Actions have been rejected successfully"
            );

            setIsRefreshingData(true);
            await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay

            // Refetch data
            await forceRefreshData();
            if (selected) {
                await fetchRuleHasActionPending(selected.target_id, selected.target_type);
            }
        } catch (error) {
            console.error("Failed to execute action approval:", error);
            toast.error("Failed to process action. Please try again.");
        } finally {
            // Clear loading states
            setIsProcessingAction(null);
            setIsRefreshingData(false);
        }
    };

    const handleConflictClose = () => {
        setConflictDialogOpen(false);
        setConflictRuleId("");
        setConflictActionId("");
        setConflictRules([]);
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    return (
        <div className="container mx-auto py-6 pl-6 pr-6">

            <div className="mb-6 flex justify-between items-center">
                <h1 className="text-2xl font-bold">Queue Actions</h1>
                <Button variant="outline" onClick={() => setIsFiltersOpen(!isFiltersOpen)}>
                    <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                    Filters
                </Button>
            </div>
            <OptimizerFilter
                filters={ruleFilters}
                onFiltersChange={handleFiltersChange}
                enabledFilters={enabledFilters}
                filterOptions={filterOptions}
                isVisible={isFiltersOpen}
                onToggleVisibility={() => setIsFiltersOpen(!isFiltersOpen)}
                onSearch={() => {
                    if (page !== 1) setPage(1);
                }}
                onClear={() => {
                    setPage(1);
                }}
            />

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                {(() => {
                                    switch (targetType) {
                                        case "campaign":
                                            return "Campaign";
                                        case "adset":
                                            return "Ad Set";
                                        case "ad":
                                            return "Ad";
                                        default:
                                            return "Target";
                                    }
                                })()}
                            </TableHead>
                            {(targetType !== "campaign") && (
                                <TableHead>Campaign</TableHead>
                            )}
                            <TableHead>Requested At</TableHead>
                            <TableHead>Remain time</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {dataConvert.items.map((row, index) => (
                            <TableRow key={`${row.target_id}-${index}`}>
                                <TableCell>
                                    <div className="font-medium">{row.target_name}</div>
                                    <div className="text-xs text-muted-foreground">ID: {row.target_id}</div>
                                </TableCell>
                                {/* Show campaign name and ID only if targetType is not campaign */}
                                {(targetType !== "campaign") && (
                                    <TableCell>
                                        <div className="font-medium">{row.target_parent_name}</div>
                                        <div className="text-xs text-muted-foreground">ID: {row.target_parent_id}</div>
                                    </TableCell>
                                )}
                                <TableCell>{row.date}</TableCell>
                                <TableCell>
                                    {row.rules.length > 0 && row.rules[0].pending_actions.length > 0
                                        ? formatTimeRemaining(row.rules[0].pending_actions[0].remaining_time)
                                        : "No pending actions"
                                    }
                                </TableCell>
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
                        <DialogTitle>
                            {(() => {
                                switch (selected?.target_type) {
                                    case "campaign":
                                        return "Campaign";
                                    case "adset":
                                        return "Ad Set";
                                    case "ad":
                                        return "Ad";
                                    default:
                                        return "Target";
                                }
                            })()} Action Details
                            {isRefreshingData && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                    Refreshing...
                                </div>
                            )}
                        </DialogTitle>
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
                                                <TableHead className="w-auto">Rule Name</TableHead>
                                                <TableHead className="w-auto">Actions</TableHead>
                                                <TableHead className="w-1/2">Details</TableHead>
                                                <TableHead className="w-auto text-right">Frequency</TableHead>
                                                <TableHead className="w-[180px]"></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {item.rules.map((rule) => {
                                                return (
                                                    <TableRow key={rule.rule_id}>
                                                        <TableCell>
                                                            <div className="font-medium">{rule.rule_name}</div>
                                                            <div className="text-xs text-muted-foreground">ID: {rule.rule_id}</div>
                                                        </TableCell>
                                                        <TableCell>
                                                            {rule.actions.map((action, actionIndex) => (
                                                                <div key={actionIndex} className="mb-1">
                                                                    <span className="capitalize font-medium">
                                                                        {action.type.replace(/_/g, ' ')}{' '}
                                                                    </span>
                                                                    {action.params?.method && action.params?.method == "shift" && (
                                                                        <span className="capitalize font-medium">Shift</span>
                                                                    )}
                                                                    {action.params?.method && action.params?.method !== "shift" && (
                                                                        <span className="capitalize font-medium">
                                                                            {action.params?.value}{action.params.method === "percentage" ? `%` : ``}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </TableCell>
                                                        <TableCell>
                                                            {rule.actions.map((action, actionIndex) => (
                                                                <div key={actionIndex} className="mb-1">
                                                                    {/* Display relative actions if the action type is rebalance_budget */}
                                                                    {action.type === 'rebalance_budget' && rule.relative_actions && (
                                                                        <div className="w-full">
                                                                            <Table>
                                                                                <TableHeader>
                                                                                    <TableRow>
                                                                                        <TableHead>Target Type</TableHead>
                                                                                        <TableHead>Target Name</TableHead>
                                                                                        {(targetType !== "campaign") && (
                                                                                            <TableHead>Campaign Name</TableHead>
                                                                                        )}
                                                                                        <TableHead>Current State</TableHead>
                                                                                        <TableHead>New State</TableHead>
                                                                                        <TableHead>Value Change</TableHead>
                                                                                    </TableRow>
                                                                                </TableHeader>
                                                                                <TableBody>
                                                                                    {rule.relative_actions.map((relativeAction, relativeIndex) => (
                                                                                        <TableRow
                                                                                            key={relativeIndex}
                                                                                            className={relativeAction.target_id === selected?.target_id ? 'font-bold' : ''}
                                                                                        >
                                                                                            <TableCell>{relativeAction.target_type}</TableCell>
                                                                                            <TableCell>{relativeAction.target_name}</TableCell>
                                                                                            {(targetType !== "campaign") && (
                                                                                                <TableCell>{relativeAction.target_parent_name}</TableCell>
                                                                                            )}
                                                                                            <TableCell>{relativeAction.budget_current}</TableCell>
                                                                                            <TableCell>{relativeAction.budget_estimated} {relativeAction.status_update && `(${relativeAction.status_update})`}</TableCell>
                                                                                            <TableCell>{relativeAction.value_change}</TableCell>
                                                                                        </TableRow>
                                                                                    ))}
                                                                                    <TableRow>
                                                                                        <TableCell colSpan={2} className="font-medium text-right">
                                                                                            Total Increase:
                                                                                        </TableCell>
                                                                                        <TableCell className="font-medium">
                                                                                            {rule.relative_actions
                                                                                                .filter(ra => ra.value_change && ra.value_change > 0)
                                                                                                .reduce((sum, ra) => sum + (ra.value_change || 0), 0)}
                                                                                        </TableCell>
                                                                                    </TableRow>
                                                                                    <TableRow>
                                                                                        <TableCell colSpan={2} className="font-medium text-right">
                                                                                            Total Decrease:
                                                                                        </TableCell>
                                                                                        <TableCell className="font-medium">
                                                                                            {rule.relative_actions
                                                                                                .filter(ra => ra.value_change && ra.value_change < 0)
                                                                                                .reduce((sum, ra) => sum + (ra.value_change || 0), 0)}
                                                                                        </TableCell>
                                                                                    </TableRow>
                                                                                    {Math.abs(rule.relative_actions.filter(ra => ra.value_change != null).reduce((sum, ra) => sum + (ra.value_change || 0), 0)) > 0.001 && (
                                                                                        <TableRow>
                                                                                            <TableCell colSpan={3} className="text-red-500 text-center">
                                                                                                <div>
                                                                                                    Alert: Applying this action will change the total budget: {rule.relative_actions.filter(ra => ra.value_change != null).reduce((sum, ra) => sum + (ra.value_change || 0), 0)}
                                                                                                </div>
                                                                                            </TableCell>
                                                                                        </TableRow>
                                                                                    )}
                                                                                </TableBody>
                                                                            </Table>
                                                                        </div>
                                                                    )}
                                                                    {action.type !== 'rebalance_budget' && (
                                                                        <div className="w-full">
                                                                            <Table>
                                                                                <TableHeader>
                                                                                    <TableRow>
                                                                                        <TableHead>Target Type</TableHead>
                                                                                        <TableHead>Target Name</TableHead>
                                                                                        {(targetType !== "campaign") && (
                                                                                            <TableHead>Campaign Name</TableHead>
                                                                                        )}
                                                                                        <TableHead>Current State</TableHead>
                                                                                        <TableHead>New State</TableHead>
                                                                                        <TableHead>Value Change</TableHead>
                                                                                    </TableRow>
                                                                                </TableHeader>
                                                                                <TableBody>
                                                                                    {rule.pending_actions.map((pendingAction, pendingIndex) => (
                                                                                        <TableRow
                                                                                            key={pendingIndex}
                                                                                            className={pendingAction.target_id === selected?.target_id ? 'font-bold' : ''}
                                                                                        >
                                                                                            <TableCell>{pendingAction.target_type}</TableCell>
                                                                                            <TableCell>{pendingAction.target_name}</TableCell>
                                                                                            {(targetType !== "campaign") && (
                                                                                                <TableCell>{pendingAction.target_parent_name}</TableCell>
                                                                                            )}
                                                                                            <TableCell>{pendingAction.budget_current}</TableCell>
                                                                                            <TableCell>{pendingAction.budget_estimated} {pendingAction.status_update && `(${pendingAction.status_update})`}</TableCell>
                                                                                            <TableCell>{pendingAction.value_change}</TableCell>
                                                                                        </TableRow>
                                                                                    ))}
                                                                                </TableBody>
                                                                            </Table>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            {rule.actions[0]?.action_frequency ?
                                                                `${rule.actions[0].action_frequency} mins` : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            <div className="flex space-x-2 space-y-2">
                                                                <Button
                                                                    className="bg-emerald-300 hover:bg-emerald-400 w-[80px]"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    disabled={isProcessingAction === rule.rule_id || isRefreshingData || rule.rule_created_by !== user.username}
                                                                    onClick={async () => {
                                                                        let failedAction: PendingActionDetail[] = [];
                                                                        if (rule.relative_actions && rule.relative_actions.length > 0) {
                                                                            failedAction = rule.relative_actions
                                                                                ?.filter(action => action.fail_reason)
                                                                                ?.sort((a, b) => (a.target_name || '').localeCompare(b.target_name || ''));
                                                                        }
                                                                        else {
                                                                            failedAction = rule.pending_actions
                                                                                ?.filter(action => action.fail_reason)
                                                                                ?.sort((a, b) => (a.target_name || '').localeCompare(b.target_name || ''));
                                                                        }

                                                                        if (failedAction && failedAction.length > 0) {
                                                                            setCannotApproveFailDetails(failedAction);
                                                                            setCannotApproveDialogOpen(true);
                                                                            return;
                                                                        }

                                                                        setConflictRuleId(rule.rule_id);
                                                                        setConflictActionId(rule.pending_actions[0].action_request_id || "");

                                                                        // const needShowConfirmation = rule.relative_actions && rule.relative_actions.length > 0;
                                                                        // if (needShowConfirmation) {
                                                                        //     handleOpenRelativeConfirmDialog(rule.pending_actions, rule.relative_actions);
                                                                        // }
                                                                        await handlePendingAction(rule.rule_id, rule.pending_actions, true);

                                                                    }}
                                                                >
                                                                    {isProcessingAction === rule.rule_id ? (
                                                                        <div className="flex items-center gap-1">
                                                                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                                                            <span className="text-xs">...</span>
                                                                        </div>
                                                                    ) : (
                                                                        "Apply"
                                                                    )}
                                                                </Button>
                                                                <Button
                                                                    className="bg-red-300 hover:bg-red-400 w-[80px]"
                                                                    variant="outline"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        handlePendingAction(rule.rule_id, rule.pending_actions, false);
                                                                    }}
                                                                    disabled={rule.rule_created_by !== user.username}
                                                                >
                                                                    {isProcessingAction === rule.rule_id ? (
                                                                        <div className="flex items-center gap-1">
                                                                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                                                            <span className="text-xs">...</span>
                                                                        </div>
                                                                    ) : (
                                                                        "Decline"
                                                                    )}

                                                                </Button>
                                                                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (<Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    aria-label="Expire"
                                                                    disabled={rule.rule_created_by !== user.username}
                                                                    onClick={async () => {
                                                                        await updateActionToExpired(rule.pending_actions[0].action_request_id);
                                                                        forceRefreshData();
                                                                        if (selected) {
                                                                            fetchRuleHasActionPending(selected.target_id, selected.target_type);
                                                                        }
                                                                    }}
                                                                >
                                                                    {isProcessingAction === rule.rule_id ? (
                                                                        <div className="flex items-center gap-1">
                                                                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                                                            <span className="text-xs">...</span>
                                                                        </div>
                                                                    ) : (
                                                                        <Trash2Icon className="w-4 h-4" />
                                                                    )}

                                                                </Button>)}
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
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

            <CannotApproveDialog
                open={cannotApproveDialogOpen}
                onClose={handleCannotApproveClose}
                failDetails={cannotApproveFailDetails}
            />

            <ConflictDialog
                open={conflictDialogOpen}
                onClose={handleConflictClose}
                targetId={selected?.target_id ?? null}
                ruleId={conflictRuleId}
                actionId={conflictActionId}
                conflictRules={conflictRules}
            />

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
