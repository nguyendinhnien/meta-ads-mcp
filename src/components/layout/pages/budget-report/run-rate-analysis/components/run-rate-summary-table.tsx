"use client";

import React, { useMemo } from "react";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { capitalizeFirstLetter, cn } from "@/lib/utils";
import { formatPageCurrency, formatPagePercentage } from "../../budget-projection/budget-table.extensions";
import {
    calculateForecast,
    isForecastHigh as checkIsForecastHigh,
    isRunRateHigh as checkIsRunRateHigh
} from "../../budget-report-colors";
import { sortByBudgetDimensions } from "../../budget-report-utils";
import { RunRateMonthItemStats } from "../run-rate-types";

interface RunRateTableProps {
    data: RunRateMonthItemStats[];
    groupBy: string[];
    month: string;
}

export function RunRateSummaryTable({ data, groupBy, month }: RunRateTableProps) {
    const formatCurrency = (value: number | null) => {
        if (value === null) return '-';
        return formatPageCurrency(value);
    };

    const formatPercent = (value: number) => {
        return formatPagePercentage(value);
    };

    // Determine visible columns based on group_by
    const visibleColumns = groupBy.length > 0
        ? groupBy
        : ['portal', 'platform', 'country', 'game_group', 'channel'];

    // Calculate conditional coloring helpers using centralized utilities
    const isForecastHigh = (row: RunRateMonthItemStats) => {
        const actual = row.actual || 0;
        const projection = row.projection || 0;
        return checkIsForecastHigh(actual, projection, month);
    };

    const isRunRateHigh = (row: RunRateMonthItemStats) => {
        return checkIsRunRateHigh(row.run_rate, month);
    };

    const getForecast = (row: RunRateMonthItemStats) => {
        const actual = row.actual || 0;
        return calculateForecast(actual, month);
    };

    // Column configuration
    const columnConfig: Record<string, { label: string; render: (row: RunRateMonthItemStats) => React.ReactNode }> = {
        country: {
            label: "Country",
            render: (row) => <TableCell className="font-medium">{row.country || '-'}</TableCell>
        },
        game_group: {
            label: "Game Group",
            render: (row) => <TableCell>{capitalizeFirstLetter(row.game_group || '-')}</TableCell>
        },
        portal: {
            label: "Portal",
            render: (row) => <TableCell>{row.portal || '-'}</TableCell>
        },
        platform: {
            label: "Platform",
            render: (row) => <TableCell>{row.platform || '-'}</TableCell>
        },
        channel: {
            label: "Channel",
            render: (row) => <TableCell>{row.channel || '-'}</TableCell>
        }
    };

    // Apply sorting to ensure "other" values appear at bottom
    const sortedData = useMemo(() => sortByBudgetDimensions(data), [data]);

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        {visibleColumns.map((col) => (
                            <TableHead key={col}>{columnConfig[col]?.label || col}</TableHead>
                        ))}
                        <TableHead className="text-right">Projected</TableHead>
                        <TableHead className="text-right">Actual</TableHead>
                        <TableHead className="text-right">Forecast</TableHead>
                        <TableHead className="text-right">Run Rate</TableHead>
                        <TableHead className="text-right">vs Last Month</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sortedData.map((row, index) => (
                        <TableRow key={index}>
                            {visibleColumns.map((col) => (
                                <React.Fragment key={col}>
                                    {columnConfig[col]?.render(row)}
                                </React.Fragment>
                            ))}
                            <TableCell className="text-right">{formatCurrency(row.projection)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.actual)}</TableCell>
                            <TableCell className={cn("text-right", isForecastHigh(row) && "text-red-500")}>
                                {formatCurrency(getForecast(row))}
                            </TableCell>
                            <TableCell className={cn("text-right", isRunRateHigh(row) && "text-red-500")}>
                                {formatPercent(row.run_rate)}
                            </TableCell>
                            <TableCell className="text-right">{formatPercent(row.vs_last_month)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
