"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ReportResponse } from "@/components/layout/pages/budget-report/types-budget-report";
import { cn, formatCurrency } from "@/lib/utils";
import { ChevronRightIcon, InfoIcon } from "lucide-react";



function formatPercentage(value: number | string): string {
  const numValue = typeof value === "string" ? parseFloat(value) : value;
  const sign = numValue >= 0 ? "+" : "";
  return `${sign}${numValue.toFixed(1)}%`;
}

interface BudgetTableProps {
  data: ReportResponse[];
  groupBy?: string[];
}

export function BudgetTable({ data, groupBy = [] }: BudgetTableProps) {
  // Determine which columns to show based on groupBy
  const showCountry = groupBy.length === 0 || groupBy.includes("country");
  const showGameGroup = groupBy.length === 0 || groupBy.includes("game_group");
  const showPortal = groupBy.length === 0 || groupBy.includes("portal");
  const showPlatform = groupBy.length === 0 || groupBy.includes("platform");

  // Calculate total column count for colSpan
  const visibleGroupingColumns = [showCountry, showGameGroup, showPortal, showPlatform].filter(Boolean).length;
  const totalColumns = visibleGroupingColumns + 14; // 14 other columns (gross_rev, net_rev, ..., action)

  return (
    <Table className="overflow-auto max-h-200" wrapperClassName="max-h-200
 rounded-lg border">
      <TableHeader className="sticky top-0 z-10 bg-background ">
        <TableRow>
          {showCountry && <TableHead className="rounded-lg whitespace-nowrap">Country</TableHead>}
          {showGameGroup && <TableHead className="whitespace-nowrap">Game Group</TableHead>}
          {showPortal && <TableHead className="whitespace-nowrap">Portal</TableHead>}
          {showPlatform && <TableHead className="whitespace-nowrap">Platform</TableHead>}
          <TableHead className="whitespace-nowrap">Gross Rev</TableHead>
          <TableHead className="whitespace-nowrap">Net Rev</TableHead>
          <TableHead className="whitespace-nowrap">FB - App Install</TableHead>
          <TableHead className="whitespace-nowrap">FB - Boost Post</TableHead>
          <TableHead className="whitespace-nowrap">Google</TableHead>
          <TableHead className="whitespace-nowrap">Apple</TableHead>
          <TableHead className="whitespace-nowrap">Avow</TableHead>
          <TableHead className="whitespace-nowrap">Apploving</TableHead>
          <TableHead className="whitespace-nowrap">Total MKT</TableHead>
          <TableHead className="whitespace-nowrap">% Diff Last Month</TableHead>
          <TableHead className="whitespace-nowrap">MKT / Net Rev</TableHead>
          <TableHead className="whitespace-nowrap">Profit</TableHead>
          <TableHead className="whitespace-nowrap">Status</TableHead>
          <TableHead className="whitespace-nowrap">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={totalColumns} className="text-center py-8">
              No data found
            </TableCell>
          </TableRow>
        ) : (
          data.map((row, index) => (
            <TableRow key={index} className="hover:bg-muted/30">
              {showCountry && (
                <TableCell className="whitespace-nowrap">
                  {row.country}
                </TableCell>
              )}
              {showGameGroup && (
                <TableCell className="whitespace-nowrap">
                  {row.game_group}
                </TableCell>
              )}
              {showPortal && (
                <TableCell className="whitespace-nowrap">
                  {row.portal}
                </TableCell>
              )}
              {showPlatform && (
                <TableCell className="whitespace-nowrap">
                  {row.platform}
                </TableCell>
              )}
              <TableCell className="font-medium whitespace-nowrap">
                {formatCurrency(row.gross_rev)}
              </TableCell>
              <TableCell className="font-medium whitespace-nowrap">
                {formatCurrency(row.net_rev)}
              </TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.fb_app_install)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.fb_boost_post)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.google)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.apple)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.avow)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.apploving)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatCurrency(row.total_mkt)}</TableCell>
              <TableCell className="whitespace-nowrap">
                <span
                  className={cn(
                    row.pct_diff_last_month && row.pct_diff_last_month >= 0
                      ? "text-green-600 dark:text-green-400"
                      : "text-red-600 dark:text-red-400"
                  )}
                >
                  {row.pct_diff_last_month
                    ? formatPercentage(row.pct_diff_last_month)
                    : "-"}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {row.mkt_net_rev_ratio
                  ? formatPercentage(row.mkt_net_rev_ratio)
                  : "-"}
              </TableCell>
              <TableCell className="font-medium whitespace-nowrap">
                {formatCurrency(row.profit)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                    row.status === "Approved"
                      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                      : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      row.status === "Approved"
                        ? "bg-green-600 dark:bg-green-400"
                        : "bg-yellow-600 dark:bg-yellow-400"
                    )}
                  />
                  {row.status}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                  >
                    <ChevronRightIcon className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                  >
                    <InfoIcon className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
