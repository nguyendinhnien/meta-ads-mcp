import { useEffect, useMemo, useState } from "react";

import { AlertCircleIcon, ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, EyeIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { cn } from "@/lib/utils";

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
  const { getCurMonthOverview, getPhase2PendingApprovals, isLoading, isError } = useApiBudgetManage();

  const [monthOverviewData, setMonthOverviewData] = useState<MonthOverviewData[]>([]);
  const [pendingPlans, setPendingPlans] = useState<PendingApprovalItem[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  const toggleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key !== key) return { key, direction: "asc" };
      if (prev.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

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
  const totals = useMemo(() => calculateMonthOverviewTotals(monthOverviewData), [monthOverviewData]);

  const flattenedRows = useMemo(() => {
    if (!sortConfig) {
      return monthOverviewData.flatMap((item) =>
        sortChannels(item.channels)
          .filter((ch) => !(ch.init_cost === 0 && ch.actual_cost === 0))
          .map((channel) => ({ app_name: item.app_name, platform: item.platform, channel })),
      );
    }

    const rows = monthOverviewData.flatMap((item) =>
      item.channels
        .filter((ch) => !(ch.init_cost === 0 && ch.actual_cost === 0))
        .map((channel) => ({ app_name: item.app_name, platform: item.platform, channel })),
    );

    const { key, direction } = sortConfig;
    return [...rows].sort((a, b) => {
      const aVal = a.channel[key as keyof typeof a.channel] as number;
      const bVal = b.channel[key as keyof typeof b.channel] as number;
      return direction === "asc" ? aVal - bVal : bVal - aVal;
    });
  }, [monthOverviewData, sortConfig]);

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
          },
        }}
        icon={EyeIcon}
        className="border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300"
      />
      <div>
        {(!monthOverviewData || monthOverviewData.length === 0) && (
          <RoleBasedAlert staticContent="No overview month data available." icon={AlertCircleIcon} />
        )}
        {/* Performance Overview */}
        {/* // Requester View */}
        <Card className="overflow-hidden border shadow-sm">
          <CardHeader className="bg-accent border-b">
            <CardTitle className="text-lg">Current Month Performance Overview</CardTitle>
          </CardHeader>
          <CardContent className="max-h-[30vh] overflow-x-auto overflow-y-auto p-0">
            <Table className="data-table min-w-250" wrapperClassName="">
              <TableHeader className="bg-accent sticky top-0 z-20">
                <TableRow>
                  <TableHead className="text-accent-foreground w-1/9 font-bold">AppName</TableHead>
                  <TableHead className="text-accent-foreground w-1/9 font-bold">Platform</TableHead>
                  <TableHead className="text-accent-foreground w-1/9 font-bold">Channel</TableHead>
                  <TableHead
                    className="text-accent-foreground w-1/6 cursor-pointer text-right font-bold select-none"
                    onClick={() => toggleSort("run_rate")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Run Rate Rev</span>
                      {sortConfig?.key === "run_rate" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUpIcon className="h-3 w-3" />
                        ) : (
                          <ArrowDownIcon className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDownIcon className="h-3 w-3 opacity-40" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead
                    className="text-accent-foreground w-1/6 cursor-pointer text-right font-bold select-none"
                    onClick={() => toggleSort("init_cost")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Initial MKT Cost</span>
                      {sortConfig?.key === "init_cost" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUpIcon className="h-3 w-3" />
                        ) : (
                          <ArrowDownIcon className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDownIcon className="h-3 w-3 opacity-40" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead
                    className="text-accent-foreground w-1/6 cursor-pointer text-right font-bold select-none"
                    onClick={() => toggleSort("actual_cost")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Actual MKT Cost</span>
                      {sortConfig?.key === "actual_cost" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUpIcon className="h-3 w-3" />
                        ) : (
                          <ArrowDownIcon className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDownIcon className="h-3 w-3 opacity-40" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead
                    className="text-accent-foreground w-1/6 cursor-pointer text-right font-bold select-none"
                    onClick={() => toggleSort("actual_cpi")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Actual CPI</span>
                      {sortConfig?.key === "actual_cpi" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUpIcon className="h-3 w-3" />
                        ) : (
                          <ArrowDownIcon className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDownIcon className="h-3 w-3 opacity-40" />
                      )}
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="[&_tr:nth-child(even)]:bg-muted/50">
                {flattenedRows.map((row, index) => (
                  <TableRow key={`${row.app_name}-${row.platform}-${index}`}>
                    <TableCell>{row.app_name}</TableCell>
                    <TableCell>{row.platform}</TableCell>
                    <TableCell>{row.channel.channel}</TableCell>
                    <TableCell
                      className={cn("text-right", getRunRateBackgroundClass(row.channel.run_rate, "rev", true))}
                    >
                      {formatPagePercentage(row.channel.run_rate)}
                    </TableCell>
                    <TableCell className="text-right">{formatPageCurrency(row.channel.init_cost)}</TableCell>
                    <TableCell className="text-right">{formatPageCurrency(row.channel.actual_cost)}</TableCell>
                    <TableCell className="text-right">{formatPageCurrency(row.channel.actual_cpi)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>

              {/* Sticky Total Row */}
              <TableFooter className="bg-accent sticky bottom-0 z-20">
                <TableRow>
                  <TableCell className="text-accent-foreground font-bold" colSpan={3}>
                    Total
                  </TableCell>
                  <TableCell className="text-accent-foreground text-right font-bold">-</TableCell>
                  <TableCell className="text-accent-foreground text-right font-bold">
                    {formatPageCurrency(totals.init_cost)}
                  </TableCell>
                  <TableCell className="text-accent-foreground text-right font-bold">
                    {formatPageCurrency(totals.actual_cost)}
                  </TableCell>
                  <TableCell className="text-accent-foreground text-right font-bold">
                    {formatPageCurrency(totals.actual_cpi)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Pending Offcial Plans List */}
      <PendingApprovalsList data={pendingPlans} isLoading={isLoading} isError={isError} phase={2} />
    </div>
  );
};

export default Phase2OfficialApproval;
