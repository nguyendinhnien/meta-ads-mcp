import { cn } from "@/lib/utils";
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  variant?: "default" | "accent" | "success" | "warning";
}

export const KPICard = ({
  title,
  value,
  change,
  changeLabel = "vs last month",
  icon,
  variant = "default"
}: KPICardProps) => {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <div className={cn(
      "kpi-card bg-card rounded-xl border p-5 shadow-sm",
      variant === "accent" && "border-l-4 border-l-accent",
      variant === "success" && "border-l-4 border-l-success",
      variant === "warning" && "border-l-4 border-l-warning"
    )}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
        </div>
        {icon && (
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            {icon}
          </div>
        )}
      </div>

      {change !== undefined && (
        <div className="mt-3 flex items-center gap-1.5">
          {isPositive && <TrendingUpIcon className="h-4 w-4 metric-positive" />}
          {isNegative && <TrendingDownIcon className="h-4 w-4 metric-negative" />}
          {!isPositive && !isNegative && <MinusIcon className="h-4 w-4 text-muted-foreground" />}

          <span className={cn(
            "text-sm font-medium",
            isPositive && "metric-positive",
            isNegative && "metric-negative",
            !isPositive && !isNegative && "text-muted-foreground"
          )}>
            {isPositive && "+"}{change}%
          </span>
          <span className="text-xs text-muted-foreground">{changeLabel}</span>
        </div>
      )}
    </div>
  );
};
