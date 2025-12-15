"use client";

import React from "react";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { RunRateMonthItemStats } from "../run-rate-types";
import { formatPageCurrency, formatPagePercentage } from "../../budget-projection/budget-table.extensions";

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

    const formatDiff = (value: number) => {
        return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
    };

    // Determine visible columns based on group_by
    const visibleColumns = groupBy.length > 0
        ? groupBy
        : ['portal', 'platform', 'country', 'game_group'];

    // Calculate conditional coloring helpers
    const isForecastHigh = (row: RunRateMonthItemStats) => {
        const [year, monthNum] = month.split('-').map(Number);
        const daysInMonth = new Date(year, monthNum, 0).getDate();
        const currentDay = new Date().getDate();
        const actual = row.actual || 0;
        const projection = row.projection || 0;
        const forecast = currentDay > 0 ? (actual / currentDay) * daysInMonth : 0;
        return forecast > projection * 1.2;
    };

    const isRunRateHigh = (row: RunRateMonthItemStats) => {
        const [year, monthNum] = month.split('-').map(Number);
        const daysInMonth = new Date(year, monthNum, 0).getDate();
        const currentDay = new Date().getDate();
        const expectedProgress = (currentDay / daysInMonth) * 100;
        return row.run_rate > expectedProgress * 1.2;
    };

    const calculateForecast = (row: RunRateMonthItemStats) => {
        const [year, monthNum] = month.split('-').map(Number);
        const daysInMonth = new Date(year, monthNum, 0).getDate();
        const currentDay = new Date().getDate();
        const actual = row.actual || 0;
        return currentDay > 0 ? (actual / currentDay) * daysInMonth : 0;
    };

    // Column configuration
    const columnConfig: Record<string, { label: string; render: (row: RunRateMonthItemStats) => React.ReactNode }> = {
        country: {
            label: "Country",
            render: (row) => <TableCell className="font-medium">{row.country || '-'}</TableCell>
        },
        game_group: {
            label: "Game Group",
            render: (row) => <TableCell>{row.game_group || '-'}</TableCell>
        },
        portal: {
            label: "Portal",
            render: (row) => <TableCell>{row.portal || '-'}</TableCell>
        },
        platform: {
            label: "Platform",
            render: (row) => <TableCell>{row.platform || '-'}</TableCell>
        }
    };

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
                    {data.map((row, index) => (
                        <TableRow key={index}>
                            {visibleColumns.map((col) => (
                                <React.Fragment key={col}>
                                    {columnConfig[col]?.render(row)}
                                </React.Fragment>
                            ))}
                            <TableCell className="text-right">{formatCurrency(row.projection)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.actual)}</TableCell>
                            <TableCell className={cn("text-right", isForecastHigh(row) && "text-red-500")}>
                                {formatCurrency(calculateForecast(row))}
                            </TableCell>
                            <TableCell className={cn("text-right", isRunRateHigh(row) && "text-red-500")}>
                                {formatPercent(row.run_rate)}
                            </TableCell>
                            <TableCell className={cn("text-right", row.vs_last_month >= 0 ? "text-red-500" : "text-green-500")}>
                                {formatPercent(row.vs_last_month)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
