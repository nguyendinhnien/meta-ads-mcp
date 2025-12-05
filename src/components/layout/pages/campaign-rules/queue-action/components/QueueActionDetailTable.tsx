// components/queue-actions/QueueActionDetailTable.tsx
import NameIdCell from "@/components/custom/campaign-rules/name-id-cell";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { formatCurrencyDollar, formatRuleAction } from "@/lib/rule-util";
import { PendingActionDetail, RuleHasActionPendingData, RulePending } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export interface QueueActionDetailTableProps {
    rulesOfTarget: RuleHasActionPendingData[];
    selected: { target_id: string; target_type: string; target_name?: string } | null;
    isProcessingAction: string | null;
    isRefreshingData: boolean;
    onPendingAction: (ruleId: string, ruleName: string, pendingActions: PendingActionDetail[], isApproved: boolean) => Promise<void>;
    onCannotApproveDialog: (failDetails: PendingActionDetail[]) => void;
    onSetConflictIds: (ruleId: string, actionId: string) => void;
    onForceRefresh: () => void;
    onFetchRuleDetails: (targetId: string, targetType: string) => void;
}

function QueueActionDetailTable({
    rulesOfTarget,
    selected,
    isProcessingAction,
    isRefreshingData,
    onPendingAction,
    onCannotApproveDialog,
    onSetConflictIds,
    onForceRefresh,
    onFetchRuleDetails
}: QueueActionDetailTableProps) {
    const { keys } = useKeys();
    const user = keys.userInfo || { username: "unknown" };
    const { updateActionToExpired } = useApiRule();
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [pendingRule, setPendingRule] = useState<RulePending | null>(null);
    const handleConfirmAction = async () => {
        if (!pendingRule) return;

        setShowConfirmDialog(false);

        // Continue with the original logic
        await onPendingAction(pendingRule.rule_id, pendingRule.rule_name, pendingRule.pending_actions, true);

        setPendingRule(null);
    };

    const handleExpireAction = async (actionRequestId: string, ruleId: string) => {
        try {
            await updateActionToExpired(actionRequestId);
            toast.success("Action has been expired successfully");

            // Trigger refresh - match original behavior
            onForceRefresh();
            if (selected) {
                onFetchRuleDetails(selected.target_id, selected.target_type);
            }
        } catch (error) {
            console.error("Failed to expire action:", error);
            toast.error("Failed to expire action. Please try again.");
        }
    };

    const renderActionDetails = (rule: RulePending) => {
        return rule.actions.map((action, actionIndex) => (
            <div key={actionIndex} className="mb-1">
                <span className="capitalize font-medium">
                    {formatRuleAction(action)}
                </span>
            </div>
        ));
    };

    const renderDetailsTable = (rule: RulePending) => {
        const firstAction = rule.pending_actions[0];
        const targetType = firstAction?.target_type;
        const isAdTarget = targetType === 'ad';

        return rule.actions.map((action, actionIndex) => (
            <div key={actionIndex} className="mb-1">
                {/* Display relative actions if the action type is rebalance_budget */}
                {action.type === 'rebalance_budget' && rule.relative_actions && (
                    <div className="w-full">
                        <Table className="border">
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="border font-bold text-foreground">Target Type</TableHead>
                                    <TableHead className="border font-bold text-foreground">Campaign</TableHead>
                                    <TableHead className="border font-bold text-foreground">Adset</TableHead>
                                    <TableHead className="border font-bold text-foreground">Current State</TableHead>
                                    <TableHead className="border font-bold text-foreground">New State</TableHead>
                                    <TableHead className="border font-bold text-foreground">Value Change</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rule.relative_actions.map((relativeAction, relativeIndex) => (
                                    <TableRow
                                        key={relativeIndex}
                                        className={relativeAction.target_id === selected?.target_id ? 'font-bold' : ''}
                                    >
                                        <TableCell className="border">{relativeAction.target_type}</TableCell>
                                        <TableCell className="border">
                                            <NameIdCell maxLength={20} name={relativeAction.campaign_name ?? ""} id={relativeAction.campaign_id ?? ""} />
                                        </TableCell>
                                        <TableCell className="border">
                                            <NameIdCell maxLength={20} name={relativeAction.adset_name ?? ""} id={relativeAction.adset_id ?? ""} />
                                        </TableCell>
                                        <TableCell className="border">
                                            <div>
                                                <ul className="space-y-1">
                                                    <li>Budget: {formatCurrencyDollar(relativeAction.budget_current)}</li>
                                                    <li className="font-normal">Metrics:</li>
                                                    {relativeAction.conditions.map((condition, index) => (
                                                        <li className="font-normal" key={index}>{condition}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </TableCell>
                                        <TableCell className="border">
                                            Budget: {formatCurrencyDollar(relativeAction.budget_estimated)}<br />
                                            {relativeAction.status_update && `(${relativeAction.status_update})`}
                                        </TableCell>
                                        <TableCell className="border">{formatCurrencyDollar(relativeAction.value_change)}</TableCell>
                                    </TableRow>
                                ))}
                                <TableRow className="border">
                                    <TableCell colSpan={targetType !== "campaign" ? 3 : 2} className="border font-medium text-right">
                                        Total Increase:
                                    </TableCell>
                                    <TableCell className="border font-medium">
                                        {rule.relative_actions
                                            .filter(ra => ra.value_change && ra.value_change > 0)
                                            .reduce((sum, ra) => sum + (ra.value_change || 0), 0)}
                                    </TableCell>
                                </TableRow>
                                <TableRow className="border">
                                    <TableCell colSpan={targetType !== "campaign" ? 3 : 2} className="border font-medium text-right">
                                        Total Decrease:
                                    </TableCell>
                                    <TableCell className="border font-medium">
                                        {rule.relative_actions
                                            .filter(ra => ra.value_change && ra.value_change < 0)
                                            .reduce((sum, ra) => sum + (ra.value_change || 0), 0)}
                                    </TableCell>
                                </TableRow>
                                {Math.abs(rule.relative_actions.filter(ra => ra.value_change != null).reduce((sum, ra) => sum + (ra.value_change || 0), 0)) > 0.001 && (
                                    <TableRow>
                                        <TableCell colSpan={targetType !== "campaign" ? 6 : 5} className="border text-red-500 text-center">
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

                {/* Display regular pending actions for non-rebalance actions */}
                {action.type !== 'rebalance_budget' && (
                    <div className="w-full">
                        <Table className="border">
                            <TableHeader className="border">
                                <TableRow>
                                    <TableHead className="border font-bold text-foreground">Target Type</TableHead>
                                    <TableHead className="border font-bold text-foreground">Campaign</TableHead>
                                    <TableHead className="border font-bold text-foreground">Adset</TableHead>
                                    {isAdTarget ? (
                                        <>
                                            <TableHead className="border font-bold text-foreground">Ads</TableHead>
                                        </>
                                    ) : (
                                        <>
                                            <TableHead className="border font-bold text-foreground">Current State</TableHead>
                                            <TableHead className="border font-bold text-foreground">New State</TableHead>
                                            <TableHead className="border font-bold text-foreground">Value Change</TableHead>
                                        </>
                                    )}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rule.pending_actions && rule.pending_actions.length > 0 ? (
                                    <TableRow
                                        key={firstAction.action_request_id}
                                        className={'font-bold border'}
                                    >
                                        <TableCell className="border">{firstAction.target_type}</TableCell>
                                        <TableCell className="border">
                                            <NameIdCell maxLength={20} name={firstAction.campaign_name ?? ""} id={firstAction.campaign_id ?? ""} />
                                        </TableCell>
                                        <TableCell className="border">
                                            <NameIdCell maxLength={20} name={firstAction.adset_name ?? ""} id={firstAction.adset_id ?? ""} />
                                        </TableCell>

                                        {isAdTarget ? (
                                            <TableCell className="border">
                                                <div className={`${rule.pending_actions && rule.pending_actions.length > 5 ? 'max-h-32 overflow-y-auto' : ''}`}>
                                                    <ul className="space-y-1">
                                                        {rule.pending_actions.map((adAction, index) => (
                                                            <li key={index}>
                                                                {adAction.target_name}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </TableCell>
                                        ) : (
                                            <>
                                                <TableCell className="border">
                                                    <div>
                                                        <ul className="space-y-1">
                                                            <li>Budget: {formatCurrencyDollar(firstAction.budget_current)}</li>
                                                            <li className="font-normal">Metrics:</li>
                                                            {firstAction.conditions.map((condition, index) => (
                                                                <li className="font-normal" key={index}>{condition}</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </TableCell>

                                                <TableCell className="border">
                                                    Budget: {formatCurrencyDollar(firstAction.budget_estimated)}<br />
                                                    {firstAction.status_update && `(${firstAction.status_update})`}
                                                </TableCell>
                                                <TableCell className="border">{formatCurrencyDollar(firstAction.value_change)}</TableCell>
                                            </>
                                        )}
                                    </TableRow>
                                ) : (
                                    <TableRow>
                                        <TableCell>No actions</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </div>
        ));
    };

    const renderActionButtons = (rule: RulePending) => {
        const handleApprove = async () => {
            // Replicate original logic exactly
            let failedAction: PendingActionDetail[] = [];
            if (rule.relative_actions && rule.relative_actions.length > 0) {
                failedAction = rule.relative_actions
                    ?.filter(action => action.fail_reason)
                    ?.sort((a, b) => (a.target_name || '').localeCompare(b.target_name || ''));
            } else {
                failedAction = rule.pending_actions
                    ?.filter(action => action.fail_reason)
                    ?.sort((a, b) => (a.target_name || '').localeCompare(b.target_name || ''));
            }

            // If there are failed actions, open the cannot approve dialog
            if (failedAction && failedAction.length > 0) {
                onCannotApproveDialog(failedAction);
                return;
            }

            // Set conflict IDs before calling handlePendingAction
            onSetConflictIds(rule.rule_id, rule.pending_actions[0].action_request_id || "");

            if (rule.pending_actions[0].target_type === "ad") {
                const pauseAdCount = rule.pending_actions.length;
                const activeAdCount = rule.pending_actions[0].ad_count || 0;
                console.log("pauseAdCount", pauseAdCount, "activeAdCount", activeAdCount);
                if (pauseAdCount >= activeAdCount) {
                    setPendingRule(rule);
                    setShowConfirmDialog(true);
                    return;
                }
            }

            // Call the pending action handler
            await onPendingAction(rule.rule_id, rule.rule_name, rule.pending_actions, true);
        };

        const handleDecline = async () => {
            await onPendingAction(rule.rule_id, rule.rule_name, rule.pending_actions, false);
        };

        const isUserAuthorized = rule.rule_created_by === user.username;
        const isProcessing = isProcessingAction === rule.rule_id;

        return (
            <div className="flex flex-col space-y-2">
                <Button
                    className="bg-emerald-400 hover:bg-emerald-300 w-[80px]"
                    variant="secondary"
                    size="sm"
                    disabled={isProcessing || isRefreshingData || !isUserAuthorized}
                    onClick={handleApprove}
                >
                    {isProcessing ? (
                        <div className="flex items-center gap-1">
                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-xs">...</span>
                        </div>
                    ) : (
                        "Apply"
                    )}
                </Button>

                <Button
                    className="bg-red-400 hover:bg-red-300 w-[80px]"
                    variant="secondary"
                    size="sm"
                    onClick={handleDecline}
                    disabled={!isUserAuthorized || isProcessing}
                >
                    {isProcessing ? (
                        <div className="flex items-center gap-1">
                            <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-xs">...</span>
                        </div>
                    ) : (
                        "Decline"
                    )}
                </Button>

                {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                    <Button
                        variant="outline"
                        size="sm"
                        aria-label="Expire"
                        disabled={!isUserAuthorized || isProcessing}
                        onClick={() => handleExpireAction(rule.pending_actions[0].action_request_id, rule.rule_id)}
                    >
                        {isProcessing ? (
                            <div className="flex items-center gap-1">
                                <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-xs">...</span>
                            </div>
                        ) : (
                            <Trash2Icon className="w-4 h-4" />
                        )}
                    </Button>
                )}
            </div>
        );
    };

    if (rulesOfTarget.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500">
                No rules with pending actions found for this campaign.
            </div>
        );
    }

    return (
        <>
            {rulesOfTarget.map((item, index) => (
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
                                <TableHead className="w-1/6">Rule Name</TableHead>
                                <TableHead className="w-1/6">Actions</TableHead>
                                <TableHead className="w-auto">Details</TableHead>
                                <TableHead className="w-[90px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {item.rules.map((rule) => (
                                <TableRow key={rule.rule_id}>
                                    <TableCell>
                                        <NameIdCell name={rule.rule_name} id="" />
                                        <div className="text-xs text-muted-foreground font-normal whitespace-nowrap mt-1">
                                            Creator: {rule.rule_created_by}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {renderActionDetails(rule)}
                                    </TableCell>
                                    <TableCell>
                                        {renderDetailsTable(rule)}
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {renderActionButtons(rule)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            ))}

            <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Pause all ads</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action will pause all active ads in ad set
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={handleConfirmAction}>
                            Confirm
                        </AlertDialogAction>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

QueueActionDetailTable.displayName = "QueueActionDetailTable";
export default QueueActionDetailTable;