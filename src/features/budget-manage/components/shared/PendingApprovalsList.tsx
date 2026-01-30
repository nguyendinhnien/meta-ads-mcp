import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircleIcon, ClockIcon, UserIcon } from "lucide-react";
import { useCallback, useState } from "react";
import type { PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";
import useApiBudgetManage from "../../hooks/use-api-budget-manage";
import { ApprovalActions } from "./ApprovalActions";


// Props interface
interface PendingApprovalsListProps {
  data: PendingApprovalItem[];
  isLoading?: boolean;
  isError?: boolean;
}

export const PendingApprovalsList = ({
  data,
  isLoading = false,
  isError = false,
}: PendingApprovalsListProps) => {
  const { role } = useBudgetRole();
  const {
    approveInitPlan
  } = useApiBudgetManage();

  // Track removed items locally
  const [removedItemIds, setRemovedItemIds] = useState<Set<number>>(new Set());

  // Filter requests based on role and remove approved/rejected items
  const filteredRequests = data.filter((item) => {
    // Filter out removed items
    if (removedItemIds.has(item.id)) {
      return false;
    }
    // Filter based on role
    if (role === "finance" || role === "ceo") {
      return true;
    }
    return false;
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
  const handleReject = useCallback(async (requestId: number) => {
    const result = await approveInitPlan(requestId, "reject", "");
    // Remove item from list if successful
    if (!result.error) {
      setRemovedItemIds(prev => new Set(prev).add(requestId));
    }
  }, [approveInitPlan]);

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
      <Card className="border shadow-sm">
        <CardContent className="py-12">
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertDescription>
              Failed to load pending approvals. Please try again later.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (filteredRequests.length === 0) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="py-12 text-center">
          <ClockIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-1">No Pending Approvals</h3>
          <p className="text-muted-foreground">All requests have been processed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border shadow-sm">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-100 rounded-lg">
            <ClockIcon className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <CardTitle className="text-lg">Pending Approvals</CardTitle>
            <CardDescription>
              {role === "finance"
                ? "Review and approve budget requests from PMs"
                : "Review requests approved by Finance or requiring CEO decision"}
            </CardDescription>
          </div>
          <Badge variant="secondary" className="ml-auto">
            {filteredRequests.length} pending
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>AppName</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead className="text-right">Marketing Cost</TableHead>
              <TableHead className="text-right">CPI</TableHead>
              <TableHead>Submitted By</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.map((request) => (
              <TableRow key={request.id} className="hover:bg-slate-50/50">
                <TableCell className="font-medium">{request.app_name}</TableCell>
                <TableCell>{request.platform}</TableCell>

                {/* This container spans 3 header columns */}
                <TableCell colSpan={3} className="p-0 align-top">
                  {request.plan_channels.map((channel, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-[150px_120px_100px] gap-0 border-b last:border-0 py-3 px-4"
                    >
                      <span className="truncate">{channel.channel}</span>
                      <span className="text-right">
                        ${(channel.plan_cost / 1000).toFixed(0)}K
                      </span>
                      <span className="text-right">
                        ${channel.plan_cpi.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </TableCell>

                {/* <TableCell>{request.channels}</TableCell>
                <TableCell className="text-right font-mono">
                  ${(request.plan_total_cost / 1000).toFixed(0)}K
                </TableCell>
                <TableCell className="text-right font-mono">${request.cpi.toFixed(2)}</TableCell> */}
                <TableCell>
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{request.created_by}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={request.approval_status === "pending_ceo" ? "outline" : "secondary"}
                    className="text-xs"
                  >
                    {request.approval_status === "pending_finance" ? "Pending Finance" : "Pending CEO"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ApprovalActions
                    itemName={request.app_name}
                    showRequestChanges={role === "finance"}
                    onApprove={() => handleApprove(request.id)}
                    onReject={() => handleReject(request.id)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
