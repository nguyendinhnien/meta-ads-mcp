// components/queue-actions/QueueActionsDialog.tsx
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
import { getRuleLabel } from "@/lib/campaign-rules";
import type {
    PendingActionDetail,
    RuleHasActionPendingData,
    RulePending
} from '@/lib/types-rule';
import QueueActionDetailTable from "./QueueActionDetailTable";
import QueueCannotApproveDialog from "./QueueCannotApproveDialog";
import QueueConflictDialog from "./QueueConflictDialog";

export interface QueueActionsDialogProps {
    detailOpen: boolean;
    onDetailOpenChange: (open: boolean) => void;
    detailSelected: { target_id: string; target_type: string; target_name?: string } | null;
    detailRules: RuleHasActionPendingData[]; // Use backend type directly
    targetType: string;
    isProcessingAction: string | null;
    isRefreshingData: boolean;
    onPendingAction: (ruleId: string, ruleName: string, pendingActions: PendingActionDetail[], apply: boolean) => Promise<void>;
    conflictDialogOpen: boolean;
    conflictRuleId: string;
    conflictActionId: string;
    conflictRules: RulePending[];
    onSetConflictIds: (ruleId: string, actionId: string) => void;
    onConflictClose: () => void;
    cannotApproveDialogOpen: boolean;
    cannotApproveFailDetails: PendingActionDetail[];
    onCannotApproveDialog: (failDetails: PendingActionDetail[]) => void;
    onCannotApproveClose: () => void;
    forceRefreshData: () => void;
    fetchRuleHasActionPending: (targetId: string, targetType: string) => Promise<void>;
}

function QueueActionsDialog(props: QueueActionsDialogProps) {
    return (
        <>
            <Dialog open={props.detailOpen} onOpenChange={props.onDetailOpenChange}>
                <DialogContent className="w-full max-w-[90vw] lg:max-w-[80vw] max-h-[85vh] overflow-y-auto p-6 dark:border-gray-500">
                    <DialogHeader>
                        <DialogTitle>
                            {getRuleLabel("typeTarget", props.detailSelected?.target_type)} Action Details
                            {props.isRefreshingData && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                    Refreshing...
                                </div>
                            )}
                        </DialogTitle>
                        <DialogDescription>
                            {props.detailSelected?.target_name && (
                                <span className="font-medium">{props.detailSelected.target_name || props.detailSelected.target_id}</span>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="max-h-[60vh] overflow-y-auto mt-4">
                        {props.detailRules.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                No rules with pending actions found for this campaign.
                            </div>
                        ) : (
                            <QueueActionDetailTable
                                rulesOfTarget={props.detailRules}
                                selected={props.detailSelected}
                                targetType={props.targetType}
                                isProcessingAction={props.isProcessingAction}
                                isRefreshingData={props.isRefreshingData}
                                onPendingAction={props.onPendingAction}
                                onCannotApproveDialog={props.onCannotApproveDialog}
                                onSetConflictIds={props.onSetConflictIds}
                                onForceRefresh={props.forceRefreshData}
                                onFetchRuleDetails={props.fetchRuleHasActionPending}
                            />
                        )}
                    </div>

                    <DialogFooter className="pt-4">
                        <DialogClose asChild>
                            <Button variant="outline">Close</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <QueueCannotApproveDialog
                open={props.cannotApproveDialogOpen}
                onClose={props.onCannotApproveClose}
                failDetails={props.cannotApproveFailDetails}
            />

            <QueueConflictDialog
                open={props.conflictDialogOpen}
                onClose={props.onConflictClose}
                targetId={props.detailSelected?.target_id ?? null}
                ruleId={props.conflictRuleId}
                actionId={props.conflictActionId}
                conflictRules={props.conflictRules}
            />
        </>
    );
}

QueueActionsDialog.displayName = "QueueActionsDialog";

export default QueueActionsDialog;
