import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AlertCircleIcon, EyeIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { MonthOverviewData, PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetManage, useBudgetRole } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { calculatePhase1Totals as calculateMonthOverviewTotals, sortChannels } from "../../utils/common-utils";
import { getRoleDescription } from "../../utils/description-helper";
import { formatPageCurrency, formatPagePercentage, getRunRateBackgroundClass } from "../../utils/format-utils";
import { PendingApprovalsList } from "../shared/PendingApprovalsList";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { RoleBasedAlert } from "../shared/RoleBasedAlert";


export const Phase2OfficialApproval = () => {
  const { role } = useBudgetRole();
  const { filters } = useBudgetManage();
  const {
    getCurMonthOverview,
    getPhase2PendingApprovals,
    isLoading,
    isError
  } = useApiBudgetManage();

  const [monthOverviewData, setMonthOverviewData] = useState<MonthOverviewData[]>([]);
  const [pendingPlans, setPendingPlans] = useState<PendingApprovalItem[]>([]);

  // Fetch performance data when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getCurMonthOverview(filters);
      if (result.data) {
        setMonthOverviewData(result.data);
      }
    };

    fetchData();
  }, [filters, getCurMonthOverview]);

  // Calculate totals with memoization
  const totals = useMemo(
    () => calculateMonthOverviewTotals(monthOverviewData),
    [monthOverviewData]
  );

  // Fetch pending revisions for finance/CEO roles
  useEffect(() => {
    const fetchPendingRevisions = async () => {
      const result = await getPhase2PendingApprovals(filters);
      if (result.data) {
        setPendingPlans(result.data);
      }
    };

    fetchPendingRevisions();
  }, [role, filters, getPhase2PendingApprovals]);

  // Loading state
  if (isLoading && monthOverviewData.length === 0) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <RoleBasedAlert
        staticContent="Failed to load performance data. Please try again later."
        icon={AlertCircleIcon}
        variant="destructive"
      />
    );
  }

  return (
    <div className="space-y-6">

      <RoleBasedAlert
        roleContent={{
          requester: {
            content: (
              <>
                <strong>Requester View:</strong> {getRoleDescription(role, 2, "role")}
              </>
            ),
          },
          finance: {
            content: (
              <>
                <strong>Finance View:</strong> {getRoleDescription(role, 2, "role")}
              </>
            ),
          },
          ceo: {
            content: (
              <>
                <strong>CEO View:</strong> {getRoleDescription(role, 2, "role")}
              </>
            ),
          }
        }}
        icon={EyeIcon}
        className="bg-cyan-50 border-cyan-200 text-cyan-800"
      />
      <div>
        {(!monthOverviewData || monthOverviewData.length === 0) && (
          <RoleBasedAlert
            staticContent="No overview month data available."
            icon={AlertCircleIcon}
          />
        )}
        {/* Performance Overview */}
        {/* // Requester View */}
        <Card className="border overflow-hidden shadow-sm">
          <CardHeader className="border-b bg-accent">
            <CardTitle className="text-lg">
              Current Month Performance Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto max-h-[30vh] overflow-y-auto">
            <Table className="data-table min-w-250" wrapperClassName="">
              <TableHeader className="bg-accent sticky top-0 z-20">
                <TableRow>
                  <TableHead className="w-1/9 font-bold text-accent-foreground">AppName</TableHead>
                  <TableHead className="w-1/9 font-bold text-accent-foreground">Platform</TableHead>
                  <TableHead className="w-1/9 font-bold text-accent-foreground">Channel</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Run Rate Rev</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Initial MKT</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Actual MKT</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Actual CPI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
                {monthOverviewData.map((item) => {
                  return sortChannels(item.channels)
                    .filter(ch => !(ch.init_cost === 0 && ch.actual_cost === 0))
                    .map((channel, channelIndex) => (
                    <TableRow
                      key={`${item.app_name}-${item.platform}-${channelIndex}`}
                    >
                      <TableCell>{item.app_name}</TableCell>
                      <TableCell>{item.platform}</TableCell>
                      <TableCell>{channel.channel}</TableCell>
                      <TableCell className={cn("text-right", getRunRateBackgroundClass(channel.run_rate))}>
                        {formatPagePercentage(channel.run_rate)}
                      </TableCell>
                      <TableCell className="text-right">{formatPageCurrency(channel.init_cost)}</TableCell>
                      <TableCell className="text-right">{formatPageCurrency(channel.actual_cost)}</TableCell>
                      <TableCell className="text-right">{formatPageCurrency(channel.actual_cpi)}</TableCell>
                    </TableRow>
                  ));
                })}
              </TableBody>

              {/* Sticky Total Row */}
              <TableFooter className="bg-accent sticky bottom-0 z-20">
                <TableRow>
                  <TableCell className="font-bold text-accent-foreground" colSpan={3}>
                    Total
                  </TableCell>
                  <TableCell className="font-bold text-accent-foreground text-right">
                    -
                  </TableCell>
                  <TableCell className="font-bold text-accent-foreground text-right">
                    {formatPageCurrency(totals.init_cost)}
                  </TableCell>
                  <TableCell className="font-bold text-accent-foreground text-right">
                    {formatPageCurrency(totals.actual_cost)}
                  </TableCell>
                  <TableCell className="font-bold text-accent-foreground text-right">
                    {formatPageCurrency(totals.actual_cpi)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Pending Offcial Plans List */}
      <PendingApprovalsList
        data={pendingPlans}
        isLoading={isLoading}
        isError={isError}
        phase={2}
      />
    </div >
  );
};

export default Phase2OfficialApproval;

