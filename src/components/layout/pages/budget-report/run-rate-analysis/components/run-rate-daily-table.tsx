"use client";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import React from "react";
import { DateRange } from "react-day-picker";
import { formatPageCurrency } from "../../budget-projection/budget-table.extensions";
import { RunRateDayItemStats } from "../run-rate-types";

interface RunRateTableProps {
    data: RunRateDayItemStats[];
    dateRange: DateRange;
    groupBy: string[];
}

export function RunRateDailyTable({ data, dateRange, groupBy }: RunRateTableProps) {
    const formatCurrency = (value: number | null) => {
        if (value === null) return '-';
        return formatPageCurrency(value);
    };

    const formatDiff = (value: number) => {
        return `${value > 0 ? '+' : ''}${(value * 100).toFixed(1)}%`;
    };

    // Determine visible columns based on group_by
    const visibleColumns = groupBy.length > 0
        ? groupBy
        : ['portal', 'platform', 'country', 'game_group'];

    // Column configuration
    const columnConfig: Record<string, { label: string; render: (row: RunRateDayItemStats) => React.ReactNode }> = {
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
                        <TableHead className="text-right">Actual</TableHead>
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
                            <TableCell className="text-right">{formatCurrency(row.actual)}</TableCell>
                            <TableCell className={cn("text-right", row.vs_last_month >= 0 ? "text-green-500" : "text-red-500")}>
                                {formatDiff(row.vs_last_month)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
