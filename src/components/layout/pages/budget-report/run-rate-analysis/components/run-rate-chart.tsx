"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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
import { RunRateDailyData } from "../types";

interface RunRateChartProps {
    data: RunRateDailyData[];
    dateRange: DateRange;
}

export function RunRateChart({ data, dateRange }: RunRateChartProps) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base font-medium">Daily Performance Comparison</CardTitle>
                <div className="flex items-center space-x-2">
                    <Checkbox id="show-last-month" defaultChecked />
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
                                dataKey="day"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={10}
                            />
                            <YAxis
                                hide={true} // Hide Y Axis labels as per image
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                                cursor={{ fill: 'transparent' }}
                            />
                            <Bar
                                dataKey="actual"
                                fill="#3b82f6"
                                radius={[2, 2, 0, 0]}
                                barSize={40}
                            />
                            <Line
                                type="monotone"
                                dataKey="run_rate"
                                stroke="#fbbf24"
                                strokeWidth={2}
                                dot={{ r: 3, fill: "#fbbf24", strokeWidth: 0 }}
                                activeDot={{ r: 5 }}
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
