"use client";
import { Badge } from "@/components/ui/badge";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type { DecreaseBudgetParams, IncreaseBudgetParams, RebalanceBudgetParams, RuleAction, RulePending } from "@/lib/types-rule";
import { AlertTriangleIcon, ClockIcon, InfoIcon } from "lucide-react";
import { useCallback, useMemo } from "react";

interface ConflictDialogProps {
    open: boolean;
    onClose: () => void;
    targetId: string | null;
    ruleId: string | null;
    actionId: string | null;
    conflictRules: RulePending[];
    isLoading?: boolean;
}

export const ConflictDialog: React.FC<ConflictDialogProps> = ({
    open,
    onClose,
    targetId,
    ruleId,
    actionId,
    conflictRules,
    isLoading = false
}) => {
    // Helper functions to extract budget information with better error handling
    const getCurrentBudget = useCallback((rule: RulePending): string => {
        try {
            const actions = rule.actions || [];
            for (const action of actions) {
                if (action.type === 'budget' && action.value) {
                    const value = Number(action.value);
                    return isNaN(value) ? 'N/A' : `$${value.toLocaleString()}`;
                }
            }
            return 'N/A';
        } catch {
            return 'N/A';
        }
    }, []);

    const getBudgetAfterChange = useCallback((rule: RulePending): string => {
        try {
            const pendingActions = rule.pending_actions || [];
            for (const action of pendingActions) {
                if (action.value_change) {
                    const currentBudget = getCurrentBudget(rule);
                    if (currentBudget !== 'N/A') {
                        const current = parseFloat(currentBudget.replace(/[$,]/g, ''));
                        const change = parseFloat(action.value_change.toString());
                        if (!isNaN(current) && !isNaN(change)) {
                            return `$${(current + change).toLocaleString()}`;
                        }
                    }
                }
            }
            return 'N/A';
        } catch {
            return 'N/A';
        }
    }, [getCurrentBudget]);

    const formatAction = (rule: RulePending): string => {
        return rule.actions.map((action: RuleAction) => {
            let valueText = "";
            const value = action.params?.value;
            console.log("action =", action);
            const params = action.params as (IncreaseBudgetParams | DecreaseBudgetParams | RebalanceBudgetParams | null);

            switch (action.type) {
                case 'increase_budget':
                case 'decrease_budget':
                    if (typeof value === 'number') {
                        const sign = action.type === 'increase_budget' ? '+' : '-';
                        const unit = params?.method === 'percentage' ? '%' : '';
                        valueText = `${sign}${value}${unit}`;
                    } else {
                        valueText = '[Invalid Value]';
                    }
                    return `${action.type === 'increase_budget' ? 'Increase Budget by' : 'Decrease Budget by'} ${valueText}`;

                case 'rebalance_budget':
                    if (params?.method === 'shift') {
                        valueText = 'Shift';
                    } else if (typeof value === 'number') {
                        const unit = params?.method === 'percentage' ? '%' : '';
                        valueText = `${value}${unit}`;
                    } else {
                        valueText = '[Invalid Value]';
                    }
                    return `Switch Budget: ${valueText}`;

                case 'set_budget':
                    if (typeof value === 'number') {
                        valueText = `${value}`;
                    } else if (typeof value === 'string' && value.trim() !== '') {
                        valueText = value; // Keep string if not empty
                    } else {
                        valueText = '[No Value]';
                    }
                    return `Set Budget to ${valueText}`;

                case 'pause':
                    return 'Pause Target';

                case 'start':
                    return 'Start Target';

                // Handle potential old types or unexpected types gracefully
                default:
                    if (typeof value === 'number') {
                        // Basic formatting for unknown number values
                        valueText = value.toString();
                    } else if (value !== null && value !== undefined) {
                        valueText = String(value);
                    } else {
                        valueText = '[No Value]';
                    }
                    return `${action.type} ${valueText}`;
            }
        }).join("\n");
    };

    const getActionStatus = useCallback((rule: RulePending): { status: string; variant: "default" | "secondary" | "destructive" | "outline" } => {
        try {
            const status = rule.pending_actions?.[0]?.action_status || 'unknown';
            const statusLower = status.toLowerCase();

            if (statusLower.includes('pending')) {
                return { status, variant: "secondary" };
            } else if (statusLower.includes('error') || statusLower.includes('failed')) {
                return { status, variant: "destructive" };
            } else if (statusLower.includes('processing')) {
                return { status, variant: "outline" };
            }
            return { status, variant: "default" };
        } catch {
            return { status: 'Unknown', variant: "default" };
        }
    }, []);



    const conflictSummary = useMemo(() => {
        if (!conflictRules.length) return null;

        const totalRules = conflictRules.length;
        const pendingActions = conflictRules.reduce((acc, rule) =>
            acc + (rule.pending_actions?.length || 0), 0
        );

        return { totalRules, pendingActions };
    }, [conflictRules]);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent
                className="w-full max-w-[95vw] lg:max-w-[85vw] max-h-[90vh] p-0"
                aria-describedby="conflict-description"
            >
                <DialogHeader className="p-6 pb-4 border-b">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                            <AlertTriangleIcon className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                        </div>
                        <div className="flex-1">
                            <DialogTitle className="text-xl font-semibold text-left">
                                Action Blocked - Conflicting Rules Detected
                            </DialogTitle>
                            <DialogDescription id="conflict-description" className="text-left mt-2">
                                The requested action cannot be executed because there are {conflictRules.length} conflicting budget rules that must be resolved first.
                            </DialogDescription>

                            {conflictSummary && (
                                <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                                    <div className="flex items-center gap-1">
                                        <InfoIcon className="h-4 w-4" />
                                        <span>{conflictSummary.totalRules} conflicting rules</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <ClockIcon className="h-4 w-4" />
                                        <span>{conflictSummary.pendingActions} pending actions</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </DialogHeader>

                <div className="flex-1 overflow-hidden">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="flex items-center gap-3">
                                <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                <span className="text-muted-foreground">Loading conflict details...</span>
                            </div>
                        </div>
                    ) : conflictRules.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center px-6">
                            <div className="p-4 bg-muted/50 rounded-full mb-4">
                                <InfoIcon className="h-8 w-8 text-muted-foreground" />
                            </div>
                            <h3 className="font-medium text-lg mb-2">No Conflicting Rules Found</h3>
                            <p className="text-muted-foreground max-w-md">
                                The system could not find any conflicting rules. This might be a temporary issue.
                            </p>
                        </div>
                    ) : (
                        <ScrollArea className="h-[50vh] p-6">
                            <div className="space-y-4">
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                                        Why is this action blocked?
                                    </h4>
                                    <p className="text-sm text-blue-800 dark:text-blue-200">
                                        Budget changes must be processed sequentially to prevent conflicts.
                                        Please wait for the pending actions below to complete before retrying.
                                    </p>
                                </div>

                                <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/50">
                                                <TableHead className="font-semibold">Rule Details</TableHead>
                                                <TableHead className="font-semibold">Status</TableHead>
                                                <TableHead className="font-semibold">Actions</TableHead>
                                                <TableHead className="font-semibold">Current Budget</TableHead>
                                                <TableHead className="font-semibold">Estimated Budget</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {conflictRules.map((rule, index) => {
                                                const { status, variant } = getActionStatus(rule);
                                                const currentBudget = getCurrentBudget(rule);
                                                const budgetAfterChange = getBudgetAfterChange(rule);

                                                return (
                                                    <TableRow key={rule.rule_id || index} className="hover:bg-muted/30">
                                                        <TableCell>
                                                            <div className="space-y-2">
                                                                <div className="font-medium text-foreground">
                                                                    {rule.rule_name || 'Unnamed Rule'}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-xs">
                                                                    <Badge variant="outline" className="font-mono">
                                                                        ID: {rule.rule_id || 'N/A'}
                                                                    </Badge>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={variant} className="font-medium">
                                                                {status.replace(/_/g, ' ')}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="text-sm text-muted-foreground">
                                                                {formatAction(rule)}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="space-y-1 text-sm">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-muted-foreground">Current:</span>
                                                                    <span className="font-medium">{currentBudget}</span>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="space-y-1 text-sm">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-muted-foreground">After:</span>
                                                                    <span className="font-medium">{budgetAfterChange}</span>
                                                                </div>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </ScrollArea>
                    )}
                </div>

                <DialogFooter className="p-6 pt-4 border-t bg-muted/20">
                    <div className="flex items-center justify-between w-full">
                        <div className="text-sm text-muted-foreground">
                            Target: <span className="font-medium">{targetId || 'Unknown'}</span>
                        </div>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                                        Loading...
                                    </>
                                ) : (
                                    'Close'
                                )}
                            </Button>
                        </DialogClose>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ConflictDialog;
