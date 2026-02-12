"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { eachDayOfInterval, format } from "date-fns";
import { useMemo, useState } from "react";
import { DateRange } from "react-day-picker";
import {
    Bar,
    CartesianGrid,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { formatPageCurrency } from "../../budget-projection/budget-table.extensions";
import { RunRateDayItemStats } from "../run-rate-types";

interface RunRateChartProps {
    data: RunRateDayItemStats[];
    dateRange: DateRange;
}

export function RunRateDailyChart({ data, dateRange }: RunRateChartProps) {
    const [showLastMonth, setShowLastMonth] = useState(true);

    // Generate complete dataset with all days in the range
    const completeData = useMemo(() => {
        if (!dateRange?.from || !dateRange?.to) {
            return data;
        }

        // Generate all dates in the range
        const allDates = eachDayOfInterval({
            start: dateRange.from,
            end: dateRange.to
        });

        // Create a map of existing data by report_day for quick lookup
        const dataMap = new Map(
            data.map(item => [item.report_day, item])
        );

        // Create complete dataset with all days
        return allDates.map(date => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const existingData = dataMap.get(dateStr);

            // If data exists for this day, use it; otherwise create placeholder
            return existingData || {
                report_day: dateStr,
                actual: null,
                last_month_actual: null,
                vs_last_month: 0
            };
        });
    }, [data, dateRange]);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">Daily Performance Comparison</CardTitle>
                <div className="flex items-center space-x-2">
                    <Checkbox
                        id="show-last-month"
                        checked={showLastMonth}
                        onCheckedChange={(checked) => setShowLastMonth(checked as boolean)}
                    />
                    <Label htmlFor="show-last-month" className="text-sm font-normal">Show Last Month</Label>
                </div>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                            data={completeData}
                            margin={{
                                top: 20,
                                right: 20,
                                bottom: 20,
                                left: 20,
                            }}
                        >
                            <CartesianGrid vertical={false} strokeDasharray="3 3" />
                            <XAxis
                                dataKey="report_day"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={10}
                                tickFormatter={(value) => {
                                    // Format date string "YYYY-MM-DD" to "dd/MM/yyyy"
                                    if (typeof value === 'string') {
                                        return format(new Date(value), 'dd/MM/yyyy');
                                    }
                                    return value;
                                }}
                            />
                            <YAxis
                                scale="log"
                                domain={['auto', 'auto']}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => formatPageCurrency(value)}
                                width={80}
                                allowDataOverflow={false}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid' }}
                                cursor={{ fill: 'transparent' }}
                                formatter={(value: number, name: string) => {
                                    if (name === 'last_month_actual') return [formatPageCurrency(value), 'Last Month'];
                                    if (name === 'actual') return [formatPageCurrency(value), 'This Month'];
                                    return [value, name];
                                }}
                                labelClassName="font-bold"
                                labelFormatter={(label) => {
                                    if (typeof label === 'string') {
                                        return "Day " + format(new Date(label), 'dd/MM/yyyy');
                                    }
                                    return label;
                                }}
                            />
                            <Bar
                                dataKey="actual"
                                fill="#3b82f6"
                                radius={[2, 2, 0, 0]}
                                barSize={40}
                                name="actual"
                            />
                            {showLastMonth && (
                                <Line
                                    type="monotone"
                                    dataKey="last_month_actual"
                                    stroke="#fbbf24"
                                    strokeWidth={2}
                                    dot={{ r: 3, fill: "#fbbf24", strokeWidth: 0 }}
                                    activeDot={{ r: 5 }}
                                    name="last_month_actual"
                                />
                            )}
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
