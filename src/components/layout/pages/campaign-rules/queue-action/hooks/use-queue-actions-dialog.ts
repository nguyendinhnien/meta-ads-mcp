// components/queue-actions/hooks/useQueueActionsDialog.ts
import type {
  PendingActionDetail,
  RuleHasActionPendingData,
  RulePending,
  TargetPending,
} from "@/lib/types-rule";
import { useActionStatusPolling } from "./use-polling-action-status";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { useCallback, useState } from "react";
import { toast } from "sonner";

export function useQueueActionsDialog(
  selected: TargetPending | null,
  forceRefreshData: () => void,
) {
  const { getRuleHasActionPending, postActionPending, getConflictActionPending } = useApiRule();
  const { pollActionStatus } = useActionStatusPolling();

  // Dialog actions detail of the selected target
  const [detailRulesOfTarget, setDetailRulesOfTarget] = useState<RuleHasActionPendingData[]>([]);
  const [isProcessingAction, setIsProcessingAction] = useState<string | null>(null);
  const [isRefreshingData, setIsRefreshingData] = useState(false);

  const fetchRuleHasActionPending = useCallback(
    async (targetId: string, targetType: string) => {
      try {
        const response = await getRuleHasActionPending(targetId, {
          target_type: targetType,
        });
        setDetailRulesOfTarget(response.items);
      } catch (error) {
        console.error("Failed to fetch rules has action pending:", error);
      }
    },
    [getRuleHasActionPending],
  );

  const executeActionApproval = useCallback(
    async (
      pendingActions: PendingActionDetail[],
      isApproved: boolean,
      ruleId: string,
      ruleName: string,
    ) => {
      try {
        setIsProcessingAction(ruleId);
        const pendingActionIds = pendingActions.map((action) => action.action_request_id);

        await postActionPending({
          action_request_ids: pendingActionIds,
          approved: isApproved,
        });

        if (isApproved) {
          await pollActionStatus(pendingActionIds[0], ruleName);
        } else {
          toast.success("Actions have been rejected successfully");
        }

        setIsRefreshingData(true);
        await new Promise((resolve) => setTimeout(resolve, 1000));

        await forceRefreshData();
        if (selected) {
          await fetchRuleHasActionPending(selected.target_id, selected.target_type);
        }
      } catch (error) {
        console.error("Failed to execute action approval:", error);
        toast.error("Failed to process action. Please try again.");
      } finally {
        setIsProcessingAction(null);
        setIsRefreshingData(false);
      }
    },
    [postActionPending, forceRefreshData, selected, fetchRuleHasActionPending],
  );

  const handlePendingAction = useCallback(
    async (
      conflictRuleId: string,
      ruleName: string,
      pendingActions: PendingActionDetail[],
      isApproved: boolean,
    ) => {
      try {
        const actionHandleType = pendingActions[0]?.action_type;
        const isBudgetAction =
          actionHandleType === "rebalance_budget" ||
          actionHandleType === "increase_budget" ||
          actionHandleType === "decrease_budget" ||
          actionHandleType === "set_budget";

        // Check conflict for budget actions
        if (isApproved && isBudgetAction) {
          // Get the target_id from the first pending action
          const targetId = selected?.target_id;
          if (targetId) {
            const response = await getConflictActionPending(targetId);
            const filteredConflictRules = (response.conflict_rules || [])
              .filter((rule) => rule.rule_id !== conflictRuleId)
              .filter((rule) =>
                rule.pending_actions.some(
                  (a) =>
                    a.action_status === "pending_provider_approval" ||
                    a.action_status === "executing",
                ),
              );

            setConflictRules(filteredConflictRules);

            if (filteredConflictRules && filteredConflictRules.length > 0) {
              setConflictDialogOpen(true);
              return;
            }

            await executeActionApproval(pendingActions, isApproved, conflictRuleId, ruleName);
            return;
          }
        } else {
          await executeActionApproval(pendingActions, isApproved, conflictRuleId, ruleName);
          return;
        }
      } catch (error) {
        console.error("Failed to handle pending action:", error);
        toast.error("Failed to process action. Please try again.");
      }
    },
    [selected, getConflictActionPending, executeActionApproval],
  );

  const handleDialogOpen = useCallback(
    (row: TargetPending) => {
      fetchRuleHasActionPending(row.target_id, row.target_type);
    },
    [fetchRuleHasActionPending],
  );
  // Budget conflict confirmation dialog state
  const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
  const [conflictRuleId, setConflictRuleId] = useState<string>("");
  const [conflictActionId, setConflictActionId] = useState<string>("");
  const [conflictRules, setConflictRules] = useState<RulePending[]>([]);

  const handleSetConflictIds = useCallback((ruleId: string, actionId: string) => {
    setConflictRuleId(ruleId);
    setConflictActionId(actionId);
  }, []);

  const handleConflictClose = useCallback(() => {
    setConflictDialogOpen(false);
    setConflictRuleId("");
    setConflictActionId("");
    setConflictRules([]);
  }, []);

  // Cannot approve dialog state
  const [cannotApproveDialogOpen, setCannotApproveDialogOpen] = useState(false);
  const [cannotApproveFailDetails, setCannotApproveFailDetails] = useState<PendingActionDetail[]>(
    [],
  );
  const handleCannotApproveDialog = useCallback((failDetails: PendingActionDetail[]) => {
    setCannotApproveFailDetails(failDetails);
    setCannotApproveDialogOpen(true);
  }, []);
  const handleCannotApproveClose = useCallback(() => {
    setCannotApproveFailDetails([]);
    setCannotApproveDialogOpen(false);
  }, []);

  return {
    detailRulesOfTarget,
    isProcessingAction,
    isRefreshingData,
    conflictDialogOpen,
    conflictRuleId,
    conflictActionId,
    conflictRules,
    cannotApproveDialogOpen,
    cannotApproveFailDetails,
    handleDialogOpen,
    handlePendingAction,
    handleConflictClose,
    handleCannotApproveClose,
    handleCannotApproveDialog,
    handleSetConflictIds,
    fetchRuleHasActionPending,
  };
}
