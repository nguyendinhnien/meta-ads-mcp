import { useState, useCallback, useMemo } from "react";
import { SendIcon, EyeIcon, ClockIcon } from "lucide-react";
import { FilterBar } from "../filters/FilterBar";
import { StatusBadge } from "../shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRole } from "../../contexts/BudgetManageContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ApprovalActions } from "../shared/ApprovalActions";
import { Badge } from "@/components/ui/badge";

// Current performance data with initial approval data
const currentPerformance = [
  {
    appName: "Puzzle Quest",
    channel: "Facebook",
    platform: "iOS",
    // Initial Approval (from Phase 1)
    initialGrossRevenue: 60000,
    initialMarketingCost: 20000,
    initialMktGross: 33.3,
    initialInstalls: 16667,
    initialCPI: 1.20,
    // Actual Performance
    actualGrossRevenue: 52000,
    actualMarketingCost: 15000,
    actualMktGross: 28.8,
    actualInstalls: 13000,
    actualCPI: 1.15,
    status: "approved" as const,
    // Revision data for Finance/CEO view
    hasRevision: true,
    revisedMarketingCost: 18000,
    revisedForecast: 55000,
    revisionStatus: "pending_finance" as const,
    submittedBy: "John PM",
    submittedAt: "2025-01-15 14:30",
  },
  {
    appName: "Dragon Strike",
    channel: "Google",
    platform: "Android",
    initialGrossRevenue: 45000,
    initialMarketingCost: 15000,
    initialMktGross: 33.3,
    initialInstalls: 12500,
    initialCPI: 1.20,
    actualGrossRevenue: 28000,
    actualMarketingCost: 12000,
    actualMktGross: 42.9,
    actualInstalls: 8000,
    actualCPI: 1.50,
    status: "pending" as const,
    hasRevision: true,
    revisedMarketingCost: 14000,
    revisedForecast: 32000,
    revisionStatus: "pending_ceo" as const,
    submittedBy: "Sarah PM",
    submittedAt: "2025-01-15 10:00",
  },
  {
    appName: "Farm Heroes",
    channel: "Facebook",
    platform: "Android",
    initialGrossRevenue: 25000,
    initialMarketingCost: 10000,
    initialMktGross: 40.0,
    initialInstalls: 8333,
    initialCPI: 1.20,
    actualGrossRevenue: 12000,
    actualMarketingCost: 8000,
    actualMktGross: 66.7,
    actualInstalls: 4000,
    actualCPI: 2.00,
    status: "pending" as const,
    hasRevision: false,
    revisedMarketingCost: 0,
    revisedForecast: 0,
    revisionStatus: "none" as const,
    submittedBy: "",
    submittedAt: "",
  },
  {
    appName: "Space Wars",
    channel: "3rd Parties",
    platform: "iOS",
    initialGrossRevenue: 24000,
    initialMarketingCost: 8000,
    initialMktGross: 33.3,
    initialInstalls: 8000,
    initialCPI: 1.00,
    actualGrossRevenue: 18000,
    actualMarketingCost: 5000,
    actualMktGross: 27.8,
    actualInstalls: 6000,
    actualCPI: 0.83,
    status: "approved" as const,
    hasRevision: false,
    revisedMarketingCost: 0,
    revisedForecast: 0,
    revisionStatus: "none" as const,
    submittedBy: "",
    submittedAt: "",
  },
];

// Calculate run rate (Actual / Target * 100)
const getRunRate = (actual: number, target: number) => {
  return (actual / target) * 100;
};

// Calculate variance (for MKT change display)
const getVariance = (actual: number, initial: number) => {
  return ((actual - initial) / initial) * 100;
};

// Calculate totals
const totals = {
  initialGrossRevenue: currentPerformance.reduce((sum, d) => sum + d.initialGrossRevenue, 0),
  initialMarketingCost: currentPerformance.reduce((sum, d) => sum + d.initialMarketingCost, 0),
  initialInstalls: currentPerformance.reduce((sum, d) => sum + d.initialInstalls, 0),
  actualGrossRevenue: currentPerformance.reduce((sum, d) => sum + d.actualGrossRevenue, 0),
  actualMarketingCost: currentPerformance.reduce((sum, d) => sum + d.actualMarketingCost, 0),
  actualInstalls: currentPerformance.reduce((sum, d) => sum + d.actualInstalls, 0),
};

const initialCPI = totals.initialMarketingCost / totals.initialInstalls;
const actualCPI = totals.actualMarketingCost / totals.actualInstalls;

const totalCalc = {
  initialMktGross: (totals.initialMarketingCost / totals.initialGrossRevenue) * 100,
  initialCPI: initialCPI,
  actualMktGross: (totals.actualMarketingCost / totals.actualGrossRevenue) * 100,
  actualCPI: actualCPI,
};

export const Phase2OfficialApproval = () => {
  const { role } = useRole();
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [revisionData, setRevisionData] = useState({
    revisedBudget: "",
    revisedForecast: "",
    justification: "",
  });

  const handleSubmit = useCallback(() => {
    toast.success("Revision Submitted", {
      description: "Your budget revision has been sent to Finance → CEO for official approval.",
    });
    setSelectedGame(null);
    setRevisionData({ revisedBudget: "", revisedForecast: "", justification: "" });
  }, []);

  // Get pending revisions for Finance/CEO
  const pendingRevisions = currentPerformance.filter(item => {
    if (role === "finance") {
      return item.hasRevision && item.revisionStatus === "pending_finance";
    }
    if (role === "ceo") {
      return item.hasRevision && (item.revisionStatus === "pending_ceo" || item.revisionStatus === "pending_finance");
    }
    return false;
  });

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
          <CardContent className="p-0 overflow-x-auto">
            <Table className="data-table min-w-[1000px]">
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="font-bold">AppName</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead className="text-right">Run Rate Gross Rev</TableHead>
                  <TableHead className="text-right">Initial MKT</TableHead>
                  <TableHead className="text-right">Actual MKT</TableHead>
                  <TableHead className="text-right">CPI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentPerformance.map((item, index) => {
                  const runRateGrossRevenue = getRunRate(item.actualGrossRevenue, item.initialGrossRevenue);
                  return (
                    <TableRow key={index} className="hover:bg-slate-50/50">
                      <TableCell className="font-medium">{item.appName}</TableCell>
                      <TableCell>{item.channel}</TableCell>
                      <TableCell>{item.platform}</TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          "text-xs font-medium px-1.5 py-0.5 rounded",
                          runRateGrossRevenue >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                        )}>
                          {runRateGrossRevenue.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-muted-foreground">
                        ${(item.initialMarketingCost / 1000).toFixed(0)}K
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-semibold">
                        ${(item.actualMarketingCost / 1000).toFixed(0)}K
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          "font-semibold text-sm",
                          item.actualCPI <= 1.2 && "text-emerald-600",
                          item.actualCPI > 1.5 && "text-red-600"
                        )}>
                          ${item.actualCPI.toFixed(2)}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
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
                    ? "Review and approve/reject budget revisions from PMs"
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
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>AppName</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead className="text-right">Initial MKT</TableHead>
                    <TableHead className="text-right">Revised MKT</TableHead>
                    <TableHead className="text-right">Change</TableHead>
                    <TableHead>Submitted By</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingRevisions.map((item, index) => {
                    const mktChange = getVariance(item.revisedMarketingCost, item.initialMarketingCost);
                    return (
                      <TableRow key={index} className="hover:bg-slate-50/50">
                        <TableCell className="font-medium">{item.appName}</TableCell>
                        <TableCell>{item.channel}</TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          ${(item.initialMarketingCost / 1000).toFixed(0)}K
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm font-semibold">
                          ${(item.revisedMarketingCost / 1000).toFixed(0)}K
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={cn(
                            "text-xs font-medium px-1.5 py-0.5 rounded",
                            mktChange <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          )}>
                            {mktChange >= 0 ? "+" : ""}{mktChange.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-sm">{item.submittedBy}</TableCell>
                        <TableCell>
                          <Badge
                            variant={item.revisionStatus === "pending_ceo" ? "outline" : "secondary"}
                            className="text-xs"
                          >
                            {item.revisionStatus === "pending_finance" ? "Pending Finance" : "Pending CEO"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <ApprovalActions
                            itemName={item.appName}
                            showRequestChanges={role === "finance"}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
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
          <Table className="data-table min-w-[1200px]">
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead rowSpan={2} className="align-bottom border-r font-bold">AppName</TableHead>
                <TableHead rowSpan={2} className="align-bottom font-bold">Channel</TableHead>
                <TableHead rowSpan={2} className="align-bottom border-r font-bold">Platform</TableHead>
                <TableHead colSpan={3} className="text-center border-r bg-blue-50 font-bold">Initial Approval</TableHead>
                <TableHead colSpan={3} className="text-center border-r bg-emerald-50 font-bold">Actual Performance</TableHead>
                <TableHead colSpan={4} className="text-center border-r bg-amber-50 font-bold">% Variance</TableHead>
                <TableHead rowSpan={2} className="align-bottom text-center font-bold">Action</TableHead>
              </TableRow>
              <TableRow className="bg-slate-50">
                <TableHead className="text-right text-xs font-semibold">Marketing Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold border-r">CPI</TableHead>
                <TableHead className="text-right text-xs font-semibold">Marketing Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold border-r">CPI</TableHead>
                <TableHead className="text-right text-xs font-semibold">Run Rate Gross Rev</TableHead>
                <TableHead className="text-right text-xs font-semibold">Marketing Cost</TableHead>
                <TableHead className="text-right text-xs font-semibold">Installs</TableHead>
                <TableHead className="text-right text-xs font-semibold border-r">CPI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentPerformance.map((item, index) => {
                const runRateGrossRevenue = getRunRate(item.actualGrossRevenue, item.initialGrossRevenue);
                const varMarketingCost = getVariance(item.actualMarketingCost, item.initialMarketingCost);
                const varInstalls = getVariance(item.actualInstalls, item.initialInstalls);
                const varCPI = getVariance(item.actualCPI, item.initialCPI);

                return (
                  <TableRow
                    key={index}
                    className={cn(
                      "hover:bg-slate-50/50",
                      varCPI > 30 && "bg-red-50/50"
                    )}
                  >
                    <TableCell className="font-medium border-r">{item.appName}</TableCell>
                    <TableCell>{item.channel}</TableCell>
                    <TableCell className="border-r">{item.platform}</TableCell>
                    {/* Initial Approval */}
                    <TableCell className="text-right font-mono text-sm text-muted-foreground">${(item.initialMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm text-muted-foreground">{(item.initialInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm text-muted-foreground border-r">${item.initialCPI.toFixed(2)}</TableCell>
                    {/* Actual Performance */}
                    <TableCell className="text-right font-mono text-sm font-semibold">${(item.actualMarketingCost / 1000).toFixed(0)}K</TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">{(item.actualInstalls / 1000).toFixed(1)}K</TableCell>
                    <TableCell className="text-right border-r">
                      <span className={cn(
                        "font-semibold text-sm",
                        item.actualCPI <= 1.2 && "text-emerald-600",
                        item.actualCPI > 1.5 && "text-red-600"
                      )}>
                        ${item.actualCPI.toFixed(2)}
                      </span>
                    </TableCell>
                    {/* Variance */}
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-1.5 py-0.5 rounded",
                        runRateGrossRevenue >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      )}>
                        {runRateGrossRevenue.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-1.5 py-0.5 rounded",
                        varMarketingCost <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      )}>
                        {varMarketingCost >= 0 ? "+" : ""}{varMarketingCost.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={cn(
                        "text-xs font-medium px-1.5 py-0.5 rounded",
                        varInstalls >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      )}>
                        {varInstalls >= 0 ? "+" : ""}{varInstalls.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right border-r">
                      <span className={cn(
                        "text-xs font-medium px-1.5 py-0.5 rounded",
                        varCPI <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                      )}>
                        {varCPI >= 0 ? "+" : ""}{varCPI.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedGame(item.appName)}
                        className="text-xs"
                      >
                        Revise
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {/* Totals Row */}
              <TableRow className="bg-slate-100 font-bold">
                <TableCell className="border-r" colSpan={3}>Total</TableCell>
                <TableCell className="text-right font-mono text-sm">${(totals.initialMarketingCost / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono text-sm">{(totals.initialInstalls / 1000).toFixed(1)}K</TableCell>
                <TableCell className="text-right font-mono text-sm border-r">${totalCalc.initialCPI.toFixed(2)}</TableCell>
                <TableCell className="text-right font-mono text-sm">${(totals.actualMarketingCost / 1000).toFixed(0)}K</TableCell>
                <TableCell className="text-right font-mono text-sm">{(totals.actualInstalls / 1000).toFixed(1)}K</TableCell>
                <TableCell className="text-right font-mono text-sm border-r">${totalCalc.actualCPI.toFixed(2)}</TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-1.5 py-0.5 rounded",
                    getRunRate(totals.actualGrossRevenue, totals.initialGrossRevenue) >= 100 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  )}>
                    {getRunRate(totals.actualGrossRevenue, totals.initialGrossRevenue).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-1.5 py-0.5 rounded",
                    getVariance(totals.actualMarketingCost, totals.initialMarketingCost) <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  )}>
                    {getVariance(totals.actualMarketingCost, totals.initialMarketingCost) >= 0 ? "+" : ""}{getVariance(totals.actualMarketingCost, totals.initialMarketingCost).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "text-xs font-medium px-1.5 py-0.5 rounded",
                    getVariance(totals.actualInstalls, totals.initialInstalls) >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  )}>
                    {getVariance(totals.actualInstalls, totals.initialInstalls) >= 0 ? "+" : ""}{getVariance(totals.actualInstalls, totals.initialInstalls).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-right border-r">
                  <span className={cn(
                    "text-xs font-medium px-1.5 py-0.5 rounded",
                    getVariance(actualCPI, initialCPI) <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                  )}>
                    {getVariance(actualCPI, initialCPI) >= 0 ? "+" : ""}{getVariance(actualCPI, initialCPI).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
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

