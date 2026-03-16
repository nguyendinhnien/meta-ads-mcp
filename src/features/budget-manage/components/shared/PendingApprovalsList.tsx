import { useCallback, useState } from "react";

import { AlertCircleIcon, CheckCheckIcon, ClockIcon, UserIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";
import useApiBudgetManage from "../../hooks/use-api-budget-manage";
import { sortChannels } from "../../utils/common-utils";
import { getRoleDescription } from "../../utils/description-helper";
import { formatPageCurrency, formatPageNumber } from "../../utils/format-utils";

import { ApprovalActions } from "./ApprovalActions";
import { RationalesList } from "./RationalesList";
import { RoleBasedAlert } from "./RoleBasedAlert";
import { StatusBadge } from "./StatusBadge";

// Props interface
interface PendingApprovalsListProps {
  data: PendingApprovalItem[];
  isLoading?: boolean;
  isError?: boolean;
  phase?: number;
}

export const PendingApprovalsList = ({
  data,
  isLoading = false,
  isError = false,
  phase = 1,
}: PendingApprovalsListProps) => {
  const { role } = useBudgetRole();
  const { approveInitPlan, approveOfficialPlan, requestPlanChange } = useApiBudgetManage();

  // Track removed items locally
  const [removedItemIds, setRemovedItemIds] = useState<Set<number>>(new Set());

  // Filter requests based on role and remove approved/rejected items
  const filteredRequests = data.filter((item) => {
    // Filter out removed items
    if (removedItemIds.has(item.id)) {
      return false;
    }
    return true;
  });

  const appNameGroups = new Map<string, { firstIndex: number; count: number; itemIds: number[] }>();
  filteredRequests.forEach((item, index) => {
    if (!appNameGroups.has(item.app_name)) {
      appNameGroups.set(item.app_name, {
        firstIndex: index,
        count: 1,
        itemIds: [item.id],
      });
    } else {
      const group = appNameGroups.get(item.app_name)!;
      group.count++;
      group.itemIds.push(item.id);
    }
  });

  // Handle approval
  const handleApprove = useCallback(
    async (requestIds: number[]) => {
      const promises =
        phase === 1
          ? requestIds.map((id) => approveInitPlan(id, "approve", ""))
          : requestIds.map((id) => approveOfficialPlan(id, "approve", ""));
      const results = await Promise.all(promises);

      const successIds = requestIds.filter((id, idx) => !results[idx].error);
      if (successIds.length > 0) {
        setRemovedItemIds((prev) => {
          const newSet = new Set(prev);
          successIds.forEach((id) => newSet.add(id));
          return newSet;
        });
      }
    },
    [approveInitPlan, approveOfficialPlan, phase],
  );

  // Handle rejection
  const handleReject = useCallback(
    async (requestIds: number[], reason: string) => {
      const promises =
        phase === 1
          ? requestIds.map((id) => approveInitPlan(id, "reject", reason))
          : requestIds.map((id) => approveOfficialPlan(id, "reject", reason));
      const results = await Promise.all(promises);

      const successIds = requestIds.filter((id, idx) => !results[idx].error);
      if (successIds.length > 0) {
        setRemovedItemIds((prev) => {
          const newSet = new Set(prev);
          successIds.forEach((id) => newSet.add(id));
          return newSet;
        });
      }
    },
    [approveInitPlan, approveOfficialPlan, phase],
  );

  // Send request change
  const handleRequestChanges = useCallback(
    async (requestIds: number[], reason: string) => {
      const promises = requestIds.map((id) => requestPlanChange(id, reason));
      await Promise.all(promises);
    },
    [requestPlanChange],
  );

  // Loading state
  if (isLoading) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="py-12 text-center">
          <ClockIcon className="text-muted-foreground mx-auto mb-4 h-12 w-12 animate-pulse" />
          <p className="text-muted-foreground">Loading pending approvals...</p>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (isError) {
    return (
      <RoleBasedAlert
        staticContent="Failed to load pending plans. Please try again later."
        icon={AlertCircleIcon}
        variant="destructive"
      />
    );
  }

  if (filteredRequests.length === 0) {
    return (
      <Card className="overflow-hidden border shadow-sm">
        <CardContent className="py-12 text-center">
          <CheckCheckIcon className="mx-auto mb-4 h-12 w-12 text-green-600" />
          <h3 className="mb-1 text-lg font-medium text-green-600">No Pending Approvals</h3>
          <p className="text-muted-foreground">All requests have been processed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border shadow-sm">
      <CardHeader className="bg-accent border-b">
        <div className="flex items-center gap-3">
          <ClockIcon className="h-12 w-12 fill-amber-300 text-amber-600" />
          <div>
            <CardTitle className="text-lg">Pending Approvals</CardTitle>
            <CardDescription>{getRoleDescription(role, phase, "pendingPlans")}</CardDescription>
          </div>
          <Badge variant="outline" className="ml-auto">
            {filteredRequests.length} pending
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <Table className="data-table min-w-250" wrapperClassName="">
          <TableHeader className="bg-accent sticky top-0 z-20">
            <TableRow>
              <TableHead className="text-accent-foreground w-1/15 font-bold">AppName</TableHead>
              <TableHead className="text-accent-foreground w-1/15 font-bold">Platform</TableHead>

              <TableHead className="text-accent-foreground w-1/15 font-bold">Channel</TableHead>

              <TableHead className="text-accent-foreground w-1/15 text-right font-bold">
                {phase === 1 ? "Marketing Cost" : "Revised MKT"}
              </TableHead>
              <TableHead className="text-accent-foreground w-1/15 text-right font-bold">
                {phase === 1 ? "Installs" : "Revised Installs"}
              </TableHead>
              <TableHead className="text-accent-foreground w-1/15 text-right font-bold">
                {phase === 1 ? "CPI" : "Revised CPI"}
              </TableHead>
              <TableHead className="text-accent-foreground w-1/5 text-center font-bold">Rationales</TableHead>

              <TableHead className="text-accent-foreground w-1/10 font-bold">Submitted By</TableHead>
              <TableHead className="text-accent-foreground w-1/10 font-bold">Status</TableHead>
              <TableHead className="text-accent-foreground w-1/10 font-bold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
            {filteredRequests.map((item, index) => {
              const group = appNameGroups.get(item.app_name)!;
              const isFirstInGroup = group.firstIndex === index;

              return (
                <TableRow key={item.id}>
                  <TableCell className="border-r">{item.app_name}</TableCell>
                  <TableCell className="border-r">{item.platform}</TableCell>

                  <TableCell colSpan={5} className="border-r p-0 align-top">
                    {sortChannels(item.plan_channels)
                      .filter((ch) => ch.plan_cost !== 0 || ch.plan_install !== 0)
                      .map((channel, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-[1fr_1fr_1fr_1fr_3fr] gap-4 border-b py-2 last:border-0"
                        >
                          <span className="mx-2 truncate border-r">{channel.channel}</span>
                          <span className="text-right">{formatPageCurrency(channel.plan_cost)}</span>
                          <span className="text-right">{formatPageNumber(channel.plan_install)}</span>
                          <span className="text-right">{formatPageCurrency(channel.plan_cpi)}</span>
                          <span className="">
                            <RationalesList rationales={channel.rationales} maxVisible={2} />
                          </span>
                        </div>
                      ))}
                  </TableCell>

                  <TableCell className="border-r">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4" />
                      <span>{item.created_by}</span>
                    </div>
                  </TableCell>
                  <TableCell className="border-r">{StatusBadge({ status: item.approval_status })}</TableCell>
                  {isFirstInGroup && (
                    <TableCell rowSpan={group.count}>
                      <ApprovalActions
                        itemName={`${item.app_name}${group.count > 1 ? ` (${group.count} items)` : ""}`}
                        role={role}
                        onApprove={() => handleApprove(group.itemIds)}
                        onReject={(reason) => handleReject(group.itemIds, reason)}
                        onRequestChanges={(reason) => handleRequestChanges(group.itemIds, reason)}
                      />
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
