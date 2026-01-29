import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, formatDateTime, formatNumberWithThousandSeparator, formatTimeAgo } from "@/lib/utils";
import { AlertCircleIcon, ClockIcon, EyeIcon, SendIcon, UserIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { CurrentPerformanceData, PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetManage, useRole } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { getApprovalStatusLabel, getApprovalStatusVariant } from "../../utils/format-helpers";
import { FilterBar } from "../filters/FilterBar";
import { ApprovalActions } from "../shared/ApprovalActions";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { RationalesList } from "../shared/RationalesList";
import { StatusBadge } from "../shared/StatusBadge";

// Helper functions
const getRunRate = (actual: number, target: number) => {
  return (actual / target) * 100;
};

const getVariance = (actual: number, initial: number) => {
  return ((actual - initial) / initial) * 100;
};

export const Phase2OfficialApproval = () => {
  const { role } = useRole();
  const { filters } = useBudgetManage();
  const {
    getCurrentPerformanceData,
    getPhase2PendingApprovals,
    submitRevision,
    approveOfficialPlan,
    isLoading,
    isError
  } = useApiBudgetManage();

  const [currentPerformance, setCurrentPerformance] = useState<CurrentPerformanceData[]>([]);
  const [pendingRevisions, setPendingRevisions] = useState<PendingApprovalItem[]>([]);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [revisionData, setRevisionData] = useState({
    revisedBudget: "",
    revisedForecast: "",
    justification: "",
  });

  // Fetch performance data when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getCurrentPerformanceData(filters);
      if (result.data) {
        setCurrentPerformance(result.data);
      }
    };

    fetchData();
  }, [filters, getCurrentPerformanceData]);

  // Fetch pending revisions for finance/CEO roles
  useEffect(() => {
    const fetchPendingRevisions = async () => {
      // Only fetch for finance/CEO roles
      if (role !== "finance" && role !== "ceo") {
        return;
      }

      const result = await getPhase2PendingApprovals(role, filters);
      if (result.data) {
        setPendingRevisions(result.data);
      }
    };

    fetchPendingRevisions();
  }, [role, filters, getPhase2PendingApprovals]);



  const handleSubmit = useCallback(async () => {
    if (!selectedGame) return;

    const result = await submitRevision(selectedGame, revisionData);

    if (result.error) {
      toast.error("Submission Failed", {
        description: result.error,
      });
    } else {
      toast.success("Revision Submitted", {
        description: "Your budget revision has been sent to Finance → CEO for official approval.",
      });
      setSelectedGame(null);
      setRevisionData({ revisedBudget: "", revisedForecast: "", justification: "" });
      // Refresh data
      const refreshResult = await getCurrentPerformanceData(filters);
      if (refreshResult.data) {
        setCurrentPerformance(refreshResult.data);
      }
    }
  }, [selectedGame, revisionData, submitRevision, getCurrentPerformanceData, filters]);

  // Refresh pending revisions data
  const refreshPendingRevisions = useCallback(async () => {
    if (role !== "finance" && role !== "ceo") {
      return;
    }
    const result = await getPhase2PendingApprovals(role, filters);
    if (result.data) {
      setPendingRevisions(result.data);
    }
  }, [role, filters, getPhase2PendingApprovals]);

  // Handle approval
  const handleApprove = useCallback(async (requestId: number) => {
    const result = await approveOfficialPlan(requestId, "approve", "");
    if (!result.error) {
      await refreshPendingRevisions();
    }
  }, [approveOfficialPlan, refreshPendingRevisions]);

  // Handle rejection
  const handleReject = useCallback(async (requestId: number) => {
    const result = await approveOfficialPlan(requestId, "reject", "");
    if (!result.error) {
      await refreshPendingRevisions();
    }
  }, [approveOfficialPlan, refreshPendingRevisions]);

  // Loading state
  if (isLoading && currentPerformance.length === 0) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          Failed to load performance data. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  // Finance/CEO Approval View
  if (role === "finance" || role === "ceo") {
    return (
      <div className="space-y-6">
        <FilterBar />

        <Alert className="bg-blue-50 border-blue-200">
          <EyeIcon className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>{role === "finance" ? "Finance" : "CEO"} View:</strong> Review budget revisions based on current performance data.
            {role === "ceo" && " You have final approval authority."}
          </AlertDescription>
        </Alert>

        {/* Performance Overview */}
        <Card className="border shadow-sm">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Current Month Performance Overview</CardTitle>
                <CardDescription>Reference data for approval decisions</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto max-h-[30vh] overflow-y-auto">
            <Table className="data-table min-w-250">
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="font-bold">AppName</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead className="text-right">Run Rate Gross Rev</TableHead>
                  <TableHead className="text-right">Initial MKT</TableHead>
                  <TableHead className="text-right">Actual MKT</TableHead>
                  <TableHead className="text-right">Actual CPI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentPerformance.map((item) => {
                  const channelCount = item.channels.length;
                  return item.channels.map((channel, channelIndex) => (
                    <TableRow key={`${item.app_name}-${item.platform}-${channelIndex}`}>
                      <TableCell className="font-medium">{item.app_name}</TableCell>
                      <TableCell>{item.platform}</TableCell>
                      <TableCell>{channel.channel}</TableCell>
                      {channelIndex === 0 && (
                        <TableCell rowSpan={channelCount} className={cn(
                          "text-xs font-medium px-1.5 py-0.5 rounded",
                          channel.run_rate >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700")}>
                          {channel.run_rate.toFixed(1)}%
                        </TableCell>
                      )}
                      <TableCell>{(channel.init_cost / 1000).toFixed(0)}K</TableCell>
                      <TableCell>{(channel.actual_cost / 1000).toFixed(0)}K</TableCell>
                      <TableCell>{channel.actual_cpi.toFixed(2)}</TableCell>
                    </TableRow>
                  ));
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pending Revisions */}
        <Card className="border shadow-sm">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <ClockIcon className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-lg">Pending Budget Revisions</CardTitle>
                <CardDescription>
                  {role === "finance"
                    ? "Review and approve budget revisions before forwarding to CEO"
                    : "Final approval for budget revisions"}
                </CardDescription>
              </div>
              <Badge variant="secondary" className="ml-auto">
                {pendingRevisions.length} pending
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {pendingRevisions.length === 0 ? (
              <div className="py-12 text-center">
                <ClockIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-1">No Pending Revisions</h3>
                <p className="text-muted-foreground">All revisions have been processed.</p>
              </div>
            ) : (
              <TooltipProvider>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead>AppName</TableHead>
                      <TableHead>Platform</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead className="text-right">Revised MKT</TableHead>
                      <TableHead className="text-right">Revised Installs</TableHead>
                      <TableHead className="text-right">Revised CPI</TableHead>
                      <TableHead>Rationales</TableHead>
                      <TableHead>Submitted By</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingRevisions.map((request) => (
                      <TableRow key={request.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <span>{request.app_name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{request.platform}</TableCell>

                        {/* Channel, Revised data columns merged with colSpan */}
                        <TableCell colSpan={5} className="p-0 align-top">
                          {request.plan_channels.map((channel, idx) => (
                            <div key={idx} className="flex items-center border-b last:border-0">
                              <div className="flex-1 py-2 px-3 truncate text-sm">{channel.channel}</div>
                              <div className="w-28 py-2 px-2 text-right font-mono text-sm">
                                ${formatNumberWithThousandSeparator(channel.plan_cost / 1000, false)}K
                              </div>
                              <div className="w-24 py-2 px-2 text-right font-mono text-sm">
                                {formatNumberWithThousandSeparator(channel.plan_install, false)}
                              </div>
                              <div className="w-20 py-2 px-2 text-right font-mono text-sm">
                                ${channel.plan_cpi.toFixed(2)}
                              </div>
                              <div className="w-40 py-2 px-2">
                                <RationalesList rationales={channel.rationales} maxVisible={2} />
                              </div>
                            </div>
                          ))}
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <UserIcon className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">{request.created_by}</span>
                            </div>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-xs text-muted-foreground cursor-help">
                                  {formatTimeAgo(request.created_at)}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{formatDateTime(request.created_at)}</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={getApprovalStatusVariant(request.approval_status)}
                            className="text-xs"
                          >
                            {getApprovalStatusLabel(request.approval_status)}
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
              </TooltipProvider>
            )}
          </CardContent>
        </Card>
      </div >
    );
  }

  // Requester View (original view)
  return (
    <div className="space-y-6">
      <FilterBar />

      {/* Current Month Performance */}
      <Card className="border shadow-sm">
        <CardHeader className="border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Current Month Performance vs Initial Approval</CardTitle>
              <CardDescription>Compare actual performance against initial budget request to evaluate adjustments</CardDescription>
            </div>
            <StatusBadge status="pending" />
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <Table className="data-table min-w-[1000px]">
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="font-bold">AppName</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead className="text-right">Run Rate Gross Rev</TableHead>
                <TableHead className="text-right">Initial MKT</TableHead>
                <TableHead className="text-right">Actual MKT</TableHead>
                <TableHead className="text-right">Actual CPI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentPerformance.map((item) => {
                const channelCount = item.channels.length;
                return item.channels.map((channel, channelIndex) => (
                  <TableRow key={`${item.app_name}-${item.platform}-${channelIndex}`}>
                    <TableCell className="font-medium">{item.app_name}</TableCell>
                    <TableCell>{item.platform}</TableCell>
                    <TableCell>{channel.channel}</TableCell>
                    {channelIndex === 0 && (
                      <TableCell rowSpan={channelCount} className={cn(
                        "text-xs font-medium px-1.5 py-0.5 rounded",
                        channel.run_rate >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700")}>
                        {channel.run_rate.toFixed(1)}%
                      </TableCell>
                    )}
                    <TableCell>{(channel.init_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell>{(channel.actual_cost / 1000).toFixed(0)}K</TableCell>
                    <TableCell>{channel.actual_cpi.toFixed(2)}</TableCell>
                  </TableRow>
                ));
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Revision Form */}
      {selectedGame && (
        <Card className="border-2 border-primary shadow-lg">
          <CardHeader className="border-b bg-primary/5">
            <CardTitle className="text-lg">Budget Revision: {selectedGame}</CardTitle>
            <CardDescription>Submit revised budget for CEO official approval</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Revised Marketing Cost</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input
                      type="number"
                      placeholder="Enter revised marketing cost"
                      className="pl-7"
                      value={revisionData.revisedBudget}
                      onChange={(e) => setRevisionData({ ...revisionData, revisedBudget: e.target.value })}
                    />
                  </div>
                </div>

              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Justification</Label>
                  <Textarea
                    placeholder="Explain the reason for this revision..."
                    rows={5}
                    value={revisionData.justification}
                    onChange={(e) => setRevisionData({ ...revisionData, justification: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="bg-secondary/50 rounded-lg px-4 py-2 border border-dashed">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="bg-primary text-primary-foreground px-2 py-1 rounded">You</span>
                  <span>→</span>
                  <span className="bg-warning/20 text-warning-foreground px-2 py-1 rounded">Finance</span>
                  <span>→</span>
                  <span className="bg-success/20 text-success-foreground px-2 py-1 rounded">CEO</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelectedGame(null)}
                >
                  Cancel
                </Button>
                <Button onClick={handleSubmit} className="gap-2">
                  <SendIcon className="h-4 w-4" />
                  Submit for Approval
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Phase2OfficialApproval;

