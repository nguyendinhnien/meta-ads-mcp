import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircleIcon, EyeIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { MonthOverviewData, PendingApprovalItem } from "../../budget-manage-types";
import { useBudgetManage, useBudgetRole } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";
import { calculatePhase1Totals } from "../../utils/common-utils";
import { getRoleDescription } from "../../utils/description-helper";
import { formatMonthLabel, formatPageCurrency, formatPageNumber } from "../../utils/format-utils";
import { PendingApprovalsList } from "../shared/PendingApprovalsList";
import { PhaseSkeleton } from "../shared/PhaseSkeleton";
import { RoleBasedAlert } from "../shared/RoleBasedAlert";

export const Phase1InitialApproval = () => {
  const { role } = useBudgetRole();
  const { filters } = useBudgetManage();
  const {
    getLastMonthOverview,
    getPendingApprovals,
    isLoading,
    isError
  } = useApiBudgetManage();


  const [monthOverviewData, setMonthOverviewData] = useState<MonthOverviewData[]>([]);
  const [pendindPlans, setPendingPlans] = useState<PendingApprovalItem[]>([]);
  const [lastMonth, setLastMonth] = useState<string>('');

  // Fetch data on mount and when filters change
  useEffect(() => {
    const fetchData = async () => {
      const result = await getLastMonthOverview(filters);
      if (result.data) {
        setMonthOverviewData(result.data);
        setLastMonth(result?.data?.[0]?.report_month ?? '');
      }
    };

    fetchData();
  }, [filters, getLastMonthOverview]);

  // Calculate totals with memoization
  const totals = useMemo(
    () => calculatePhase1Totals(monthOverviewData),
    [monthOverviewData]
  );

  useEffect(() => {
    const fetchData = async () => {
      const result = await getPendingApprovals(filters);

      if (result.data) {
        setPendingPlans(result.data);
      }
    };

    fetchData();
  }, [filters, role, getPendingApprovals]);

  // Loading state
  if (isLoading && !monthOverviewData) {
    return <PhaseSkeleton />;
  }

  // Error state
  if (isError) {
    return (
      <RoleBasedAlert
        staticContent="Failed to load data. Please try again later."
        icon={AlertCircleIcon}
        variant="destructive"
      />
    );
  }

  // Finance/CEO Approval View
  return (
    <div className="space-y-6">

      <RoleBasedAlert
        roleContent={{
          requester: {
            content: (
              <>
                <strong>Requester View:</strong> {getRoleDescription(role, 1, "role")}
              </>
            ),
          },
          finance: {
            content: (
              <>
                <strong>Finance View:</strong> {getRoleDescription(role, 1, "role")}
              </>
            ),
          },
          ceo: {
            content: (
              <>
                <strong>CEO View:</strong> {getRoleDescription(role, 1, "role")}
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
            staticContent="No previous month data available."
            icon={AlertCircleIcon}
          />
        )}

        {/* // Requester View */}
        <Card className="border overflow-hidden shadow-sm">
          <CardHeader className="border-b bg-accent">
            <CardTitle className="text-lg">
              Previous Month Actual Overview
              {lastMonth?.length > 0 && ` (Reference - ${formatMonthLabel(lastMonth)})`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto max-h-[30vh] overflow-y-auto">
            <Table className="data-table min-w-250" wrapperClassName="">
              <TableHeader className="bg-accent sticky top-0 z-20">
                <TableRow>
                  <TableHead className="w-1/6 font-bold text-accent-foreground">AppName</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground">Platform</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground">Channel</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Actual MKT</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Actual Install</TableHead>
                  <TableHead className="w-1/6 font-bold text-accent-foreground text-right">Actual CPI</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
                {monthOverviewData.map((item) => {
                  return item.channels.map((channel, channelIndex) => (
                    <TableRow
                      key={`${item.app_name}-${item.platform}-${channelIndex}`}

                    >
                      <TableCell>{item.app_name}</TableCell>
                      <TableCell>{item.platform}</TableCell>
                      <TableCell>{channel.channel}</TableCell>
                      <TableCell className="text-right">{formatPageCurrency(channel.actual_cost)}</TableCell>
                      <TableCell className="text-right">{formatPageNumber(channel.actual_install)}</TableCell>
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
                    {formatPageCurrency(totals.actual_cost)}
                  </TableCell>
                  <TableCell className="font-bold text-accent-foreground text-right">
                    {formatPageNumber(totals.actual_install)}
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


      {/* Pending Init Plans List */}
      <PendingApprovalsList
        data={pendindPlans}
        isLoading={isLoading}
        isError={isError}
        phase={1}
      />
    </div>
  );
};

export default Phase1InitialApproval;
