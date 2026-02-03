import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircleIcon, CheckCheckIcon, ClockIcon, UserIcon } from "lucide-react";
import { useCallback, useState } from "react";
import type { PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";
import useApiBudgetManage from "../../hooks/use-api-budget-manage";
import { getRoleDescription } from "../../utils/description-helper";
import { ApprovalActions } from "./ApprovalActions";
import { RationalesList } from "./RationalesList";
import { RoleBasedAlert } from "./RoleBasedAlert";
import { StatusBadge } from "./StatusBadge";
import { formatPageCurrency, formatPageNumber } from "../../utils/format-utils";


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
  const {
    approveInitPlan, requestPlanChange
  } = useApiBudgetManage();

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


  // Handle approval
  const handleApprove = useCallback(async (requestId: number) => {
    const result = await approveInitPlan(requestId, "approve", "");
    // Remove item from list if successful
    if (!result.error) {
      setRemovedItemIds(prev => new Set(prev).add(requestId));
    }
  }, [approveInitPlan]);

  // Handle rejection
  const handleReject = useCallback(async (requestId: number, reason: string) => {
    const result = await approveInitPlan(requestId, "reject", reason);
    // Remove item from list if successful
    if (!result.error) {
      setRemovedItemIds(prev => new Set(prev).add(requestId));
    }
  }, [approveInitPlan]);

  // Send request change
  const handleRequestChanges = useCallback(async (requestId: number, reason: string) => {
    const result = await requestPlanChange(requestId, reason);
    if (!result.error) {
    }
  }, [requestPlanChange]);

  // Loading state
  if (isLoading) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="py-12 text-center">
          <ClockIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4 animate-pulse" />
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
      <Card className="border overflow-hidden shadow-sm">
        <CardContent className="py-12 text-center">
          <CheckCheckIcon className="h-12 w-12 mx-auto text-green-600 mb-4" />
          <h3 className="text-lg font-medium text-green-600 mb-1">No Pending Approvals</h3>
          <p className="text-muted-foreground">All requests have been processed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border overflow-hidden shadow-sm">
      <CardHeader className="border-b bg-accent">
        <div className="flex items-center gap-3">
          <ClockIcon className="h-12 w-12 text-amber-600 fill-amber-300" />
          <div>
            <CardTitle className="text-lg">Pending Approvals</CardTitle>
            <CardDescription>
              {getRoleDescription(role, phase, "pendingPlans")}
            </CardDescription>
          </div>
          <Badge variant="outline" className="ml-auto">
            {filteredRequests.length} pending
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        <Table className="data-table min-w-250" wrapperClassName="">
          <TableHeader className="bg-accent sticky top-0 z-20">
            <TableRow>
              <TableHead className="w-1/15 font-bold text-accent-foreground">AppName</TableHead>
              <TableHead className="w-1/15 font-bold text-accent-foreground">Platform</TableHead>

              <TableHead className="w-1/15 font-bold text-accent-foreground">Channel</TableHead>

              <TableHead className="w-1/15 font-bold text-accent-foreground text-right">
                {phase === 1 ? "Marketing Cost" : "Revised MKT"}
              </TableHead>
              <TableHead className="w-1/15 font-bold text-accent-foreground text-right">
                {phase === 1 ? "Installs" : "Revised Installs"}
              </TableHead>
              <TableHead className="w-1/15 font-bold text-accent-foreground text-right">
                {phase === 1 ? "CPI" : "Revised CPI"}
              </TableHead>
              <TableHead className="w-1/5 font-bold text-accent-foreground text-center">Rationales</TableHead>

              <TableHead className="w-1/10 font-bold text-accent-foreground">Submitted By</TableHead>
              <TableHead className="w-1/10 font-bold text-accent-foreground">Status</TableHead>
              <TableHead className="w-1/5 font-bold text-accent-foreground">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
            {filteredRequests.map((item) => (
              <TableRow key={item.id} >
                <TableCell>{item.app_name}</TableCell>
                <TableCell>{item.platform}</TableCell>

                {/* This container spans 3 header columns */}
                <TableCell colSpan={5} className="p-0 align-top">
                  {item.plan_channels.map((channel, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-[1fr_1fr_1fr_1fr_3fr] gap-4 border-b last:border-0 py-2"
                    >
                      <span className="truncate">{channel.channel}</span>
                      <span className="text-right">
                        {formatPageCurrency(channel.plan_cost)}
                      </span>
                      <span className="text-right">
                        {formatPageNumber(channel.plan_install)}
                      </span>
                      <span className="text-right">
                        {formatPageCurrency(channel.plan_cpi)}
                      </span>
                      <span className="">
                        <RationalesList rationales={channel.rationales} maxVisible={2} />
                      </span>
                    </div>
                  ))}
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4" />
                    <span>{item.created_by}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {StatusBadge({ status: item.approval_status })}
                </TableCell>
                <TableCell>
                  <ApprovalActions
                    itemName={`${item.app_name} - ${item.platform}`}
                    role={role}
                    onApprove={() => handleApprove(item.id)}
                    onReject={(reason) => handleReject(item.id, reason)}
                    onRequestChanges={(reason) => handleRequestChanges(item.id, reason)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card >
  );
};
