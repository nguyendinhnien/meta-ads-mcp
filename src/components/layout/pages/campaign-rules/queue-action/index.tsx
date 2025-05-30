"use client";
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
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { CountrySelector } from "../../campaigns/country-selector";

interface ConfirmationDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    totalIncrease: number;
    totalDecrease: number;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({ open, onClose, onConfirm, totalIncrease, totalDecrease }) => {
    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Confirm Budget Change</DialogTitle>
                </DialogHeader>
                Are you sure you want to proceed with this action?
                <div className="mt-4">
                    <div className="text-red-500">
                        Total Increase: {totalIncrease}
                    </div>
                    <div className="text-red-500">
                        Total Decrease: {totalDecrease}
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" className="bg-emerald-300 hover:bg-emerald-400" variant="outline" size="sm" onClick={onConfirm}>Confirm</Button>
                    <Button type="button" className="bg-red-300 hover:bg-red-400" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

interface ConflictDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    targetId: string | null;
    ruleId: string | null;
    actionId: string | null;
}

const ConflictDialog: React.FC<ConflictDialogProps> = ({ open, onClose, onConfirm,
    targetId, ruleId, actionId }) => {
    const { getConflictActionPending } = useApiRule();
    const [conflictData, setConflictData] = useState<RulePending[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch conflict data when dialog opens and targetId is available
    useEffect(() => {
        const fetchConflictData = async () => {
            if (!open || !targetId) {
                setConflictData([]);
                return;
            }

            setIsLoading(true);
            setError(null);
            try {
                const response = await getConflictActionPending(targetId);
                // Filter conflict_rules to only include rules that have different rule_id
                const filteredConflictRules = (response.conflict_rules || [])
                    .filter(rule => {
                        return rule.rule_id !== ruleId;
                    });
                setConflictData(filteredConflictRules);
            } catch (error) {
                console.error("Failed to check conflicts:", error);
                setError("Failed to load conflict data. Please try again.");
                setConflictData([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchConflictData();
    }, [open, targetId, getConflictActionPending, ruleId]);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="w-full max-w-[90vw] lg:max-w-[80vw] max-h-[85vh] overflow-y-auto p-6">
                <DialogHeader>
                    <DialogTitle>Action Conflicts Detected</DialogTitle>
                    <DialogDescription>
                        The following conflicts were found. Please review before proceeding.
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[60vh] overflow-y-auto mt-4">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-32">
                            <div className="text-muted-foreground">Loading conflicts...</div>
                        </div>) : conflictData.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="text-green-600 font-medium mb-2">
                                    No relevant conflicts detected
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    No conflicting rules found that affect the target action (ID: {targetId})
                                </div>
                            </div>
                        ) : (<div className="space-y-4">
                            {conflictData.map((rule, index) => (
                                <div key={rule.rule_id || index} className="border rounded-md p-4 bg-yellow-50 dark:bg-yellow-900/20">
                                    <div className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                                        Rule Conflict {index + 1}
                                    </div>
                                    <div className="text-sm space-y-2">
                                        <div><span className="font-medium">Rule ID:</span> {rule.rule_id}</div>
                                        <div><span className="font-medium">Rule Name:</span> {rule.rule_name}</div>

                                        {rule.pending_actions && rule.pending_actions.length > 0 && (
                                            <div>
                                                <div className="font-medium mt-3 mb-2">Pending Actions:</div>
                                                <div className="space-y-1 ml-4">
                                                    {rule.pending_actions
                                                        .filter(action => action.action_request_id === targetId)
                                                        .map((action, actionIndex) => (
                                                            <div key={action.action_request_id || actionIndex} className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded">
                                                                <div><span className="font-medium">Action:</span> {action.action_type}</div>
                                                                <div><span className="font-medium">Target:</span> {action.target_name || action.target_id || 'N/A'}</div>
                                                                <div><span className="font-medium">Target Type:</span> {action.target_type || 'N/A'}</div>
                                                                {action.value_change !== null && (
                                                                    <div><span className="font-medium">Value Change:</span> {action.value_change}</div>
                                                                )}
                                                                {action.remaining_time !== null && (
                                                                    <div><span className="font-medium">Remaining Time:</span> {action.remaining_time}s</div>
                                                                )}
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        )}

                                        {rule.relative_actions && rule.relative_actions.length > 0 && (
                                            <div>
                                                <div className="font-medium mt-3 mb-2">Related Actions:</div>
                                                <div className="space-y-1 ml-4">
                                                    {rule.relative_actions.map((action, actionIndex) => (
                                                        <div key={action.action_request_id || actionIndex} className="text-xs bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                                                            <div><span className="font-medium">Action:</span> {action.action_type}</div>
                                                            <div><span className="font-medium">Target:</span> {action.target_name || action.target_id || 'N/A'}</div>
                                                            <div><span className="font-medium">Target Type:</span> {action.target_type || 'N/A'}</div>
                                                            {action.value_change !== null && (
                                                                <div><span className="font-medium">Value Change:</span> {action.value_change}</div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {rule.actions && rule.actions.length > 0 && (
                                            <div>
                                                <div className="font-medium mt-3 mb-2">Rule Actions:</div>
                                                <div className="space-y-1 ml-4">
                                                    {rule.actions.map((action, actionIndex) => (
                                                        <div key={actionIndex} className="text-xs bg-green-50 dark:bg-green-900/20 p-2 rounded">
                                                            <div><span className="font-medium">Type:</span> {action.type}</div>
                                                            <div><span className="font-medium">Value:</span> {action.value || 'N/A'}</div>
                                                            {action.params && Object.keys(action.params).length > 0 && (
                                                                <div className="mt-1">
                                                                    <div className="font-medium">Parameters:</div>
                                                                    <pre className="text-xs mt-1 whitespace-pre-wrap">{JSON.stringify(action.params, null, 2)}</pre>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <DialogFooter className="pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        className="bg-emerald-300 hover:bg-emerald-400"
                        variant="outline"
                        onClick={onConfirm}
                        disabled={isLoading}
                    >
                        Proceed Anyway
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default function QueueActions() {
    const { keys } = useKeys();
    const games = keys.games;
    const countries = keys.countries;

    const { getActionPending, getTargetHasActionPending, getRuleHasActionPending, postActionPending } = useApiRule();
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
                        date: formatDate,
                        target_type: target.target_type,
                        rules: target.rules,
                    };
                }
            }
        }

        // Convert the grouped data to the expected PaginatedResponse format
        const finalData: TargetPending[] = Object.values(targetsData).map(target => ({
            target_name: target.target_name,
            target_id: target.target_id,
            date: target.date,
            target_type: target.target_type ? target.target_type : "campaign",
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
        console.log("handleChangeCountry", country);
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

    // Switch budget confirmation dialog state
    const [relativeDialogOpen, setRelativeDialogOpen] = useState(false);
    const [relativePendingActions, setRelativePendingActions] = useState<PendingActionDetail[]>([]);
    const [relativeTotalIncrease, setRelativeTotalIncrease] = useState(0);
    const [relativeTotalDecrease, setRelativeTotalDecrease] = useState(0);

    // Budget conflict confirmation dialog state
    const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
    const [conflictRuleId, setConflictRuleId] = useState<string>("");
    const [conflictActionId, setConflictActionId] = useState<string>("");
    const [conflictPendingActions, setConflictPendingActions] = useState<PendingActionDetail[]>([]);

    const handleOpenRelativeConfirmDialog = (pendingActions: PendingActionDetail[],
        relativeActions: PendingActionDetail[]) => {
        // Calculate total increase and decrease
        const increase = relativeActions
            .filter(ra => ra.value_change && ra.value_change > 0)
            .reduce((sum, ra) => sum + (ra.value_change || 0), 0);

        const decrease = relativeActions
            .filter(ra => ra.value_change && ra.value_change < 0)
            .reduce((sum, ra) => sum + (ra.value_change || 0), 0);
        setRelativeTotalIncrease(increase);
        setRelativeTotalDecrease(decrease);
        setRelativePendingActions(pendingActions);
        setRelativeDialogOpen(true);
    };

    const handleRelativeConfirm = async () => {
        handlePendingAction(relativePendingActions, true);
        handleRelativeClose();
    };

    const handleRelativeClose = () => {
        setRelativeDialogOpen(false);
        setRelativeTotalIncrease(0);
        setRelativeTotalDecrease(0);
        setRelativePendingActions([]);
    };


    // Updated dialog handlers
    const handleConflictDialogConfirm = async () => {
        await executeActionApproval(conflictPendingActions, true);
        handleConflictClose();
    };

    const handleConflictClose = () => {
        setConflictDialogOpen(false);
        setConflictRuleId("");
        setConflictActionId("");
        setConflictPendingActions([]);
    };

    const handlePendingAction = async (pendingActions: PendingActionDetail[], isApproved: boolean) => {
        try {
            if (isApproved) {
                setConflictPendingActions(pendingActions);
                setConflictActionId(pendingActions[0].action_request_id || "");
                setConflictDialogOpen(true);
                return;
            }

            // Proceed with the actual approval/rejection
            await executeActionApproval(pendingActions, isApproved);
        } catch (error) {
            console.error("Failed to handle pending action:", error);
            toast.error("Failed to process action. Please try again.");
        }
    };

    const executeActionApproval = async (pendingActions: PendingActionDetail[], isApproved: boolean) => {
        try {
            const pendingActionIds = pendingActions.map(action => action.action_request_id);

            // Call the API to approve or reject the pending action
            const response = await postActionPending({
                action_request_ids: pendingActionIds,
                approved: isApproved
            });
            console.log("executeActionApproval response", JSON.stringify(response));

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
            console.error("Failed to execute action approval:", error);
            toast.error("Failed to process action. Please try again.");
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
                                    countries={countries}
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
                            <TableHead>Campaign</TableHead>
                            <TableHead>Requested At</TableHead>
                            <TableHead>Remain time</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {dataConvert.items.map((row) => (
                            <TableRow key={row.target_id}>
                                <TableCell>{row.target_name}</TableCell>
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
                                                <TableHead>Details</TableHead>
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
                                                                                    <TableHead>Value Change</TableHead>
                                                                                </TableRow>
                                                                            </TableHeader>
                                                                            <TableBody>
                                                                                {rule.relative_actions.map((relativeAction, relativeIndex) => (
                                                                                    <TableRow key={relativeIndex}>
                                                                                        <TableCell>{relativeAction.target_type}</TableCell>
                                                                                        <TableCell>{relativeAction.target_name}</TableCell>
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
                                                                setConflictRuleId(rule.rule_id);
                                                                setConflictActionId(rule.pending_actions[0].action_request_id || "");

                                                                const needShowConfirmation = rule.relative_actions && rule.relative_actions.length > 0;
                                                                if (needShowConfirmation) {
                                                                    handleOpenRelativeConfirmDialog(rule.pending_actions, rule.relative_actions);
                                                                } else {
                                                                    handlePendingAction(rule.pending_actions, true);
                                                                }
                                                            }}
                                                        >
                                                            Approve
                                                        </Button>
                                                        <Button
                                                            className="bg-red-300 hover:bg-red-400"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => {
                                                                handlePendingAction(rule.pending_actions, false);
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

            <ConfirmationDialog
                open={relativeDialogOpen}
                onClose={handleRelativeClose}
                onConfirm={handleRelativeConfirm}
                totalIncrease={relativeTotalIncrease}
                totalDecrease={relativeTotalDecrease}
            />

            <ConflictDialog
                open={conflictDialogOpen}
                onClose={handleConflictClose}
                onConfirm={handleConflictDialogConfirm}
                targetId={selected?.target_id ?? null}
                ruleId={conflictRuleId}
                actionId={conflictActionId}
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
