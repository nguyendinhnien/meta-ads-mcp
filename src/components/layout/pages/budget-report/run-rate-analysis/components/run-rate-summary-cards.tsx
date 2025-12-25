import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatPageCurrency, formatPagePercentage } from "../../budget-projection/budget-table.extensions";
import {
    calculateExpectedProgress,
    getForecastColorClass,
    getRunRateColorClass
} from "../../budget-report-colors";
import { RunRateMonthSummaryStats } from "../run-rate-types";

interface RunRateSummaryCardsProps {
    data: RunRateMonthSummaryStats & { forecast: number };
    month: string;
}

export function RunRateSummaryCards({ data, month }: RunRateSummaryCardsProps) {
    // Calculate conditional coloring using centralized utilities
    const forecastColor = getForecastColorClass(data.forecast, data.projection);
    const expectedProgress = calculateExpectedProgress(month);
    const runRateColor = getRunRateColorClass(data.run_rate, expectedProgress);

    const cards = [
        {
            title: "Projection",
            value: formatPageCurrency(data.projection),
            color: "text-black dark:text-white"
        },
        {
            title: "Actual",
            value: formatPageCurrency(data.actual),
            color: "text-black dark:text-white"
        },
        {
            title: "Forecast",
            value: formatPageCurrency(data.forecast),
            color: forecastColor
        },
        {
            title: "Run Rate",
            value: formatPagePercentage(data.run_rate),
            color: runRateColor
        },
        {
            title: "vs Last Month",
            value: formatPagePercentage(data.vs_last_month),
        }
    ];

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            {cards.map((card, index) => (
                <Card key={index}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            {card.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className={cn("text-2xl font-bold", card.color)}>{card.value}</div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
