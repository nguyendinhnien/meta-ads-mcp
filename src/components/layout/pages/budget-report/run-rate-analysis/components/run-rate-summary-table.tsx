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
import { RunRateTableRow } from "../types";
import { DateRange } from "react-day-picker";

interface RunRateTableProps {
    data: RunRateTableRow[];
    dateRange: DateRange;
}

export function RunRateSummaryTable({ data, dateRange }: RunRateTableProps) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
    };

    const formatPercent = (value: number) => {
        return `${value.toFixed(1)}%`;
    };

    const formatDiff = (value: number) => {
        return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
    };

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        <TableHead className="w-[100px]">Country</TableHead>
                        <TableHead>Game Group</TableHead>
                        <TableHead>Portal</TableHead>
                        <TableHead>Platform</TableHead>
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
                            <TableCell className="font-medium">{row.country}</TableCell>
                            <TableCell>{row.game_group}</TableCell>
                            <TableCell>{row.portal}</TableCell>
                            <TableCell>{row.platform}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.projected)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.actual)}</TableCell>
                            <TableCell className="text-right text-red-500">{formatCurrency(row.forecast)}</TableCell>
                            <TableCell className="text-right text-red-500">{formatPercent(row.run_rate)}</TableCell>
                            <TableCell className={cn("text-right", row.vs_last_month >= 0 ? "text-red-500" : "text-green-500")}>
                                {formatDiff(row.vs_last_month)}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
