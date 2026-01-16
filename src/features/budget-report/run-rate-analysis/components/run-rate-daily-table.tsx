"use client";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { capitalizeFirstLetter } from "@/lib/utils";
import React, { useMemo } from "react";
import { DateRange } from "react-day-picker";
import { formatPageCurrency, formatPagePercentage } from "../../budget-projection/budget-table.extensions";
import { sortByBudgetDimensions } from "../../budget-report-utils";
import { RunRateDayItemStats } from "../run-rate-types";

interface RunRateTableProps {
    data: RunRateDayItemStats[];
    dateRange: DateRange;
    groupBy: string[];
}

export function RunRateDailyTable({ data, dateRange, groupBy }: RunRateTableProps) {
    // Determine visible columns based on group_by
    const visibleColumns = groupBy.length > 0
        ? groupBy
        : ['portal', 'platform', 'country', 'game_group', 'channel'];

    // Column configuration
    const columnConfig: Record<string, { label: string; render: (row: RunRateDayItemStats) => React.ReactNode }> = {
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
                        <TableHead className="text-right">Actual</TableHead>
                        <TableHead className="text-right">vs Last Period</TableHead>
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
                            <TableCell className="text-right">{formatPageCurrency(row.actual || 0)}</TableCell>
                            <TableCell className="text-right">{formatPagePercentage(row.vs_last_period)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
