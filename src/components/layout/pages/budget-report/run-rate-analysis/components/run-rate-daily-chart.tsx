"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { useState } from "react";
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
import { RunRateDayItemStats } from "../run-rate-types";
import { formatPageCurrency } from "../../budget-projection/budget-table.extensions";

interface RunRateChartProps {
    data: RunRateDayItemStats[];
    dateRange: DateRange;
}

export function RunRateDailyChart({ data, dateRange }: RunRateChartProps) {
    const [showLastMonth, setShowLastMonth] = useState(true);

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
                            data={data}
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
                                    // Format date string "YYYY-MM-DD" to "DD" or "MM/DD"
                                    if (typeof value === 'string') {
                                        const date = new Date(value);
                                        return date.getDate().toString();
                                    }
                                    return value;
                                }}
                            />
                            <YAxis
                                hide={true} // Hide Y Axis labels as per image
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                                cursor={{ fill: 'transparent' }}
                                formatter={(value: number, name: string, props: any) => {
                                    if (name === 'last_month_actual') return [formatPageCurrency(value), 'Last Month'];
                                    if (name === 'actual') {
                                        const vsLastMonth = props.payload.vs_last_month;
                                        const vsLastMonthFormatted = `${vsLastMonth > 0 ? '+' : ''}${(vsLastMonth * 100).toFixed(1)}%`;
                                        return [
                                            <div key="actual" className="flex flex-col gap-1">
                                                <span>{formatPageCurrency(value)}</span>
                                                <span className={vsLastMonth >= 0 ? "text-green-500" : "text-red-500"}>
                                                    ({vsLastMonthFormatted} vs LM)
                                                </span>
                                            </div>,
                                            'Actual'
                                        ];
                                    }
                                    return [value, name];
                                }}
                                labelFormatter={(label) => {
                                    if (typeof label === 'string') {
                                        return format(new Date(label), 'dd/MM/yyyy');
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
