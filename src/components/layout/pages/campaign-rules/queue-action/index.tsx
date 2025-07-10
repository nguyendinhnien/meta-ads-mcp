"use client";
import { CountrySelector } from "@/components/custom/country-selector";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { GameSelector } from "@/components/custom/game-selector";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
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
import { CreateRuleConst } from "@/constants/rules-constants";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import type { PaginatedResponse, PendingActionDetail, RuleHasActionPendingData, RulePending, TargetHasActionPendingData, TargetPending } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { addDays } from "date-fns";
import { Trash2Icon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { CannotApproveDialog } from "./dialog/cannot-approve-dialog";
import { ConflictDialog } from './dialog/conflict-dialog';



export default function QueueActions() {
    const { keys } = useKeys();
    const games = keys.games;
    const countries = keys.countries;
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

    // Filter states
    const [gameIdSelected, setGameIdSelected] = useState<string>("");
    const [platform, setPlatform] = useState<string>("all");
    const [country, setCountry] = useState<string>("all");
    const [nameContains, setNameContains] = useState<string>("");

    const [page, setPage] = useState(1);
    const [size, setSize] = useState(100);
    const [targetType, setTargetType] = useState("campaign");

    const [requestedDateRange, setRequestedDateRange] = useState<DateRange>({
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
    const gameId = params.get("gameId") ?? "";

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
            console.log("fetchRuleHasActionPending", targetId, targetType, response);

            setRulesOfTarget(response.items);
        } catch (error) {
            console.error("Failed to fetch rules has action pending:", error);
        } finally {

        }
    }, [selected, postActionPending]);

    const fetchActionPending = useCallback(async () => {
        const formatDate = (date: Date | undefined) => {
            if (!date) return "undefined";
            return date.toISOString().split('T')[0]; // Returns YYYY-MM-DD format
        };

        // Prevent duplicate calls
        if (isFetchingRef.current) return;

        isFetchingRef.current = true;
        setIsLoading(true);

        try {
            const response = await getTargetHasActionPending({
                target_type: targetType,
                app_code: gameIdSelected,
                platform: platform === "all" ? undefined : platform,
                country_code: country === "all" ? undefined : country,
                name_contains: nameContains === "" ? undefined : nameContains,
                request_date_from: formatDate(requestedDateRange.from),
                request_date_to: formatDate(requestedDateRange.to),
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
    }, [page, size, requestedDateRange, targetType, gameIdSelected, platform, country, nameContains]);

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
        setGameIdSelected("");
        setPlatform("all");
        setTargetType("campaign");
        setRequestedDateRange({
            from: addDays(new Date(), -7),
            to: new Date(),
        });

        // Reset page last to trigger a fetch with the new filters
        setPage(1);

        // If we're already on page 1, manually trigger the fetch
        // since changing page won't trigger the useEffect
        if (page === 1) {
            // Use setTimeout to ensure all state updates have been applied
            setTimeout(() => fetchActionPending(), 0);
        }
    };

    const handleChangeGame = (gameId: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("gameId", gameId);
        window.history.pushState({}, "", url.toString());
        setGameIdSelected(gameId)
    }

    const handleChangeCountry = (country: string) => {
        const url = new URL(window.location.href);
        url.searchParams.set("country", country);
        window.history.pushState({}, "", url.toString());
        setCountry(country)
    };

    const handleChangeTarget = (val: string) => {
        console.log("handleChangeTarget", val);
        setTargetType(val);
        console.log("targetType", targetType);
    };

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
            await fetchActionPending();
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
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="space-y-6">
                        {/* Main Filters */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Target Type</Label>
                                <Select value={targetType} onValueChange={handleChangeTarget}>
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
                                <Label className="text-sm font-medium">Requested Date Range</Label>
                                <DatePickerWithRange
                                    dateDefault={requestedDateRange}
                                    handleDate={(date) => setRequestedDateRange(date || { from: undefined, to: undefined })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium block w-full mb-0 mt-1">App</Label>
                                <GameSelector games={games} handleChangeGame={handleChangeGame} defaultGameId={gameId} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium block w-full mb-0 mt-1">Platform</Label>
                                <Select value={platform} onValueChange={setPlatform}>
                                    <SelectTrigger className="dark:bg-input/40 dark:border-input">
                                        <SelectValue placeholder="Select platform" />
                                    </SelectTrigger>
                                    <SelectContent className="dark:bg-background dark:border-input">
                                        <SelectItem value="ios" className="dark:text-foreground dark:focus:bg-accent/50">IOS</SelectItem>
                                        <SelectItem value="and" className="dark:text-foreground dark:focus:bg-accent/50">AND</SelectItem>
                                        <SelectItem value="all" className="dark:text-foreground dark:focus:bg-accent/50">All</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium block w-full mb-0 mt-1">Country</Label>
                                <CountrySelector
                                    countries={filteredCountries}
                                    handleChangeCountry={handleChangeCountry}
                                    defaultCountry={country}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">Search name target</Label>
                                <Input
                                    placeholder="Search campaigns..."
                                    className="w-full"
                                    onChange={(e) => {
                                        setNameContains(e.target.value);
                                    }}
                                />
                            </div>

                            {/* <div className="space-y-2">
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
                            </div> */}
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
                                                                disabled={isProcessingAction === rule.rule_id || isRefreshingData}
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
                                                                onClick={async () => {
                                                                    await updateActionToExpired(rule.pending_actions[0].action_request_id);
                                                                    fetchActionPending()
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
