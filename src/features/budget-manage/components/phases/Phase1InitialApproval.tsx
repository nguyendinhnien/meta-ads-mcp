import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircleIcon, CalculatorIcon, EyeIcon, Loader2Icon, PercentIcon, SendIcon, TrendingUpIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { MonthOverviewData, PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetManage, useBudgetRole } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { KPICard } from "../shared/KPICard";
import { PendingApprovalsList } from "../shared/PendingApprovalsList";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";

export const Phase1InitialApproval = () => {
  const { role } = useBudgetRole();
  const { filters } = useBudgetManage();
  const {
    getLastMonthOverview,
    getPendingApprovals,
    submitBudgetRequest,
    isLoading,
    isError
  } = useApiBudgetManage();
  const [formData, setFormData] = useState({
    marketingCost: "",
    forecastedRevenue: "",
    installs: "",
    rationales: "",
  });

  const [previousMonthData, setPreviousMonthData] = useState<MonthOverviewData[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApprovalItem[]>([]);

  // Fetch data on mount and when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getLastMonthOverview(filters);
      if (result.data) {
        setPreviousMonthData(result.data);
      }
    };

    fetchData();
  }, [filters, getLastMonthOverview]);
  useEffect(() => {
    const fetchData = async () => {
      const approvalsResult = await getPendingApprovals(filters);

      if (approvalsResult.data) {
        setPendingApprovals(approvalsResult.data);
      }
    };

    fetchData();
  }, [filters, role, getPendingApprovals]);

  const calculatedCPI = formData.marketingCost && formData.installs
    ? (parseFloat(formData.marketingCost) / parseFloat(formData.installs)).toFixed(2)
    : "0.00";

  const handleSubmit = useCallback(async () => {
    const result = await submitBudgetRequest({
      appName: filters.appName || "",
      channel: filters.channel || "",
      platform: filters.platform || "",
      expectedGrossRevenue: formData.forecastedRevenue,
      marketingCost: formData.marketingCost,
      installs: formData.installs,
      justification: formData.rationales,
    });

    if (result.error) {
      toast.error("Submission Failed", {
        description: result.error,
      });
    } else {
      toast.success("Request Submitted", {
        description: "Your budget request has been sent to Finance for approval. CEO has been notified.",
      });
      // Reset form
      setFormData({
        marketingCost: "",
        forecastedRevenue: "",
        installs: "",
        rationales: "",
      });
    }
  }, [formData, filters, submitBudgetRequest]);

  // Loading state
  if (isLoading && !previousMonthData) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          Failed to load data. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  // No data state
  if (!previousMonthData) {
    return (
      <Alert>
        <AlertCircleIcon className="h-4 w-4" />
        <AlertDescription>
          No previous month data available.
        </AlertDescription>
      </Alert>
    );
  }

  // Requester View
  <Card className="border shadow-sm">
    <CardHeader className="border-b bg-muted/30">
      <div className="flex items-center justify-between">
        <div>
          <CardTitle className="text-lg">Previous Month Actual Overview</CardTitle>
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
            <TableHead className="text-right">Actual MKT</TableHead>
            <TableHead className="text-right">Actual Install</TableHead>
            <TableHead className="text-right">Actual CPI</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {previousMonthData.map((item) => {
            const channelCount = item.channels.length;
            return item.channels.map((channel, channelIndex) => (
              <TableRow key={`${item.app_name}-${item.platform}-${channelIndex}`}>
                <TableCell className="font-medium">{item.app_name}</TableCell>
                <TableCell>{item.platform}</TableCell>
                <TableCell>{channel.channel}</TableCell>
                <TableCell>{(channel.actual_cost / 1000).toFixed(0)}K</TableCell>
                <TableCell>{(channel.actual_install / 1000).toFixed(0)}K</TableCell>
                <TableCell>{channel.actual_cpi.toFixed(2)}</TableCell>
              </TableRow>
            ));
          })}
        </TableBody>
      </Table>
    </CardContent>
  </Card>

  // Finance/CEO Approval View
  return (
    <div className="space-y-6">

      <Alert className="bg-blue-50 border-blue-200">
        <EyeIcon className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>{role === "finance" ? "Finance" : "CEO"} View:</strong> Review and approve initial budget requests from PMs.
          {role === "ceo" && " You can also see requests pending Finance approval."}
        </AlertDescription>
      </Alert>



      {/* Pending Approvals List */}
      <PendingApprovalsList
        data={pendingApprovals}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
};

export default Phase1InitialApproval;
