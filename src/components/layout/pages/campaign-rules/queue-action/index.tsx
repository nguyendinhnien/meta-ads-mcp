// components/queue-actions/QueueActions.tsx
"use client";

import PaginationComponent from "@/components/custom/campaign-rules/PaginationComponent";
import { OptimizerFilter } from "@/components/custom/campaign-rules/rule-filter";
import { Button } from "@/components/ui/button";
import type { TargetPending } from "@/lib/types-rule";
import { SlidersHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { AccountSelector } from "../../campaigns/account-selector";
import QueueActionsDialog from "./components/QueueActionsDialog";
import QueueActionsTable from "./components/QueueActionsTable";
import { useQueueActions } from "./hooks/use-queue-actions";
import { useQueueActionsDialog } from "./hooks/use-queue-actions-dialog";
import { useQueueActionsFilters } from "./hooks/use-queue-actions-filters";

export default function QueueActions() {
    const [selected, setSelected] = useState<TargetPending | null>(null);
    const [targetDetailOpen, setTargetDetailOpen] = useState(false);

    const {
        ruleFilters, filterOptions, enabledFilters,
        handleFiltersChange,
        isFiltersOpen, setIsFiltersOpen,
        adAccounts, defaultAdAccountId, adAccountId,
        handleChangeAdAccount
    } = useQueueActionsFilters();

    const {
        dataConvert,
        isLoading,
        currentPage,
        setCurrentPage,
        targetType,
        forceRefreshData
    } = useQueueActions(ruleFilters, adAccountId);

    const {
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
    } = useQueueActionsDialog(selected, forceRefreshData);

    if (isLoading) {
        return <div className="flex justify-center items-center h-64">Loading...</div>;
    }

    return (
        <div className="container mx-auto py-6 px-6">
            <div className="mb-6 flex justify-between items-center">
                <h1 className="text-2xl font-bold">Queue Actions</h1>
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

            <QueueActionsTable
                data={dataConvert.items}
                targetType={targetType}
                onActionClick={(row) => {
                    setSelected(row);
                    setTargetDetailOpen(true);
                    handleDialogOpen(row);
                }}
            />

            <QueueActionsDialog
                detailOpen={targetDetailOpen}
                onDetailOpenChange={setTargetDetailOpen}
                detailSelected={selected}
                detailRules={detailRulesOfTarget}
                targetType={targetType}
                isProcessingAction={isProcessingAction}
                isRefreshingData={isRefreshingData}
                onPendingAction={handlePendingAction}
                conflictDialogOpen={conflictDialogOpen}
                conflictRuleId={conflictRuleId}
                conflictActionId={conflictActionId}
                conflictRules={conflictRules}
                onSetConflictIds={handleSetConflictIds}
                onConflictClose={handleConflictClose}
                cannotApproveDialogOpen={cannotApproveDialogOpen}
                cannotApproveFailDetails={cannotApproveFailDetails}
                onCannotApproveClose={handleCannotApproveClose}
                onCannotApproveDialog={handleCannotApproveDialog}
                forceRefreshData={forceRefreshData}
                fetchRuleHasActionPending={fetchRuleHasActionPending}
            />

            <PaginationComponent
                currentPage={currentPage}
                totalPages={dataConvert.metadata.pages}
                totalItems={dataConvert.metadata.total}
                onPageChange={setCurrentPage}
            />
        </div>
    );
}