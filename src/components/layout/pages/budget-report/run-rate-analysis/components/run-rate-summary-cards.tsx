import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { RunRateSummary } from "../types";

interface RunRateSummaryCardsProps {
    data: RunRateSummary;
    month: string;
}

export function RunRateSummaryCards({ data, month }: RunRateSummaryCardsProps) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
    };

    const formatPercent = (value: number) => {
        return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`;
    };

    const cards = [
        {
            title: "Projection",
            value: formatCurrency(data.projection),
            color: "text-black dark:text-white"
        },
        {
            title: "Actual",
            value: formatCurrency(data.actual),
            color: "text-black dark:text-white"
        },
        {
            title: "Forecast",
            value: formatCurrency(data.forecast),
            color: "text-red-500"
        },
        {
            title: "Run Rate",
            value: `${data.run_rate.toFixed(1)}%`,
            color: "text-red-500"
        },
        {
            title: "vs Last Month",
            value: formatPercent(data.vs_last_month),
            color: data.vs_last_month >= 0 ? "text-red-500" : "text-green-500" // Based on image, positive seems red? Or maybe it's just red for this specific case. Let's follow image color for now which shows red for +3.2%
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
