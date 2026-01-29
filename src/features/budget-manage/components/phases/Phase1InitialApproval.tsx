import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertCircleIcon, CalculatorIcon, EyeIcon, Loader2Icon, PercentIcon, SendIcon, TrendingUpIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { PendingApprovalItem, PreviousMonthData } from "../../budget-manage-types";
import { useBudgetManage, useRole } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { FilterBar } from "../filters/FilterBar";
import { KPICard } from "../shared/KPICard";
import { PendingApprovalsList } from "../shared/PendingApprovalsList";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";

export const Phase1InitialApproval = () => {
  const { role } = useRole();
  const { filters } = useBudgetManage();
  const {
    getPreviousMonthData,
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

  const [previousMonthData, setPreviousMonthData] = useState<PreviousMonthData | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApprovalItem[]>([]);

  // Fetch data on mount and when filters change
  useEffect(() => {
    const fetchData = async () => {
      const [prevMonthResult, approvalsResult] = await Promise.all([
        getPreviousMonthData(filters),
        role !== 'requester' ? getPendingApprovals(role, filters) : Promise.resolve({ data: [] })
      ]);

      if (prevMonthResult.data) {
        setPreviousMonthData(prevMonthResult.data);
      }
      if (approvalsResult.data) {
        setPendingApprovals(approvalsResult.data);
      }
    };

    fetchData();
  }, [filters, role, getPreviousMonthData, getPendingApprovals]);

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
  if (role === "requester") {
    return (
      <div className="space-y-6">
        <FilterBar />

        {/* Previous Month Comparison */}
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">Previous Month Performance (January 2025)</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <KPICard
              title="MKT Spending"
              value={`$${previousMonthData.total_cost.toLocaleString()}`}
              icon={<TrendingUpIcon className="h-5 w-5 text-primary" />}
            />
            <KPICard
              title="Installs"
              value={previousMonthData.total_install.toLocaleString()}
              variant="accent"
              icon={<PercentIcon className="h-5 w-5 text-accent" />}
            />
            <KPICard
              title="CPI"
              value={`$${previousMonthData.total_cpi.toFixed(2)}`}
              variant="success"
              icon={<CalculatorIcon className="h-5 w-5 text-success" />}
            />
          </div>
        </div>

        {/* Request Form */}
        <Card className="border shadow-sm">
          <CardHeader className="border-b bg-muted/30">
            <CardTitle className="text-lg">Budget Request Form</CardTitle>
            <CardDescription>
              Submit your marketing budget request for next month (February 2025)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="marketingCost">Marketing Cost</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                    <Input
                      id="marketingCost"
                      type="number"
                      placeholder="Enter amount"
                      className="pl-7"
                      value={formData.marketingCost}
                      onChange={(e) => setFormData({ ...formData, marketingCost: e.target.value })}
                    />
                  </div>
                </div>


                <div className="space-y-2">
                  <Label htmlFor="installs">Installs</Label>
                  <Input
                    id="installs"
                    type="number"
                    placeholder="Enter number of installs"
                    value={formData.installs}
                    onChange={(e) => setFormData({ ...formData, installs: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rationales">Rationales</Label>
                  <Textarea
                    id="rationales"
                    placeholder="Explain the reasoning behind your budget request..."
                    rows={4}
                    value={formData.rationales}
                    onChange={(e) => setFormData({ ...formData, rationales: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4 space-y-4">
                  <h4 className="font-medium text-sm text-foreground">Calculated Metrics</h4>

                  <div className="bg-card rounded-lg p-4 border">
                    <p className="text-xs text-muted-foreground mb-1">CPI (Auto-calculated)</p>
                    <p className="text-2xl font-bold text-accent">${calculatedCPI}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      vs ${previousMonthData.total_cpi.toFixed(2)} last month
                    </p>
                  </div>
                </div>

                <div className="bg-secondary/50 rounded-lg p-4 border border-dashed">
                  <h4 className="font-medium text-sm mb-2">Submission Workflow</h4>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="bg-primary text-primary-foreground px-2 py-1 rounded">You</span>
                    <span>→</span>
                    <span className="bg-warning/20 text-warning-foreground px-2 py-1 rounded">Finance</span>
                    <span>→</span>
                    <span className="bg-muted text-muted-foreground px-2 py-1 rounded">CEO (Notified)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6 pt-6 border-t">
              <Button onClick={handleSubmit} size="lg" className="gap-2" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2Icon className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <SendIcon className="h-4 w-4" />
                    Submit Request
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Finance/CEO Approval View
  return (
    <div className="space-y-6">
      <FilterBar />

      <Alert className="bg-blue-50 border-blue-200">
        <EyeIcon className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>{role === "finance" ? "Finance" : "CEO"} View:</strong> Review and approve initial budget requests from PMs.
          {role === "ceo" && " You can also see requests pending Finance approval."}
        </AlertDescription>
      </Alert>

      {/* Summary KPIs */}
      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">Previous Month Performance (Reference)</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <KPICard
            title="MKT Spending"
            value={`$${previousMonthData.total_cost.toLocaleString()}`}
            icon={<TrendingUpIcon className="h-5 w-5 text-primary" />}
          />
          <KPICard
            title="Installs"
            value={previousMonthData.total_install.toLocaleString()}
            variant="accent"
            icon={<PercentIcon className="h-5 w-5 text-accent" />}
          />
          <KPICard
            title="CPI"
            value={`$${previousMonthData.total_cpi.toFixed(2)}`}
            variant="success"
            icon={<CalculatorIcon className="h-5 w-5 text-success" />}
          />
        </div>
      </div>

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
