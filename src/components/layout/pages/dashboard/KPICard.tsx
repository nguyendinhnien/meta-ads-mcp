import { ArrowRightIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { formatPageCurrency, formatPagePercentage } from "./utils/format-utils";

interface KPICardProps {
  label: string;
  value: number;
  format?: "currency" | "percentage";
  delay?: number;
  lastPeriod: number;
  changePct: number;
}

const KPICard = ({ label, value, lastPeriod, changePct, delay = 0 }: KPICardProps) => {
  const isPositive = changePct >= 0;
  const isInverse = label.toLowerCase() == "cpd";
  const effectivePositive = isInverse ? !isPositive : isPositive;

  const format = label.startsWith("ROAS") ? "percentage" : "currency";

  const formatValue = (val: number) => {
    switch (format) {
      case "currency":
        return formatPageCurrency(val);
      case "percentage":
        return formatPagePercentage(val);
      default:
        return val.toString();
    }
  };

  return (
    <div
      className="border-border bg-card hover:border-primary/30 group rounded-lg border p-3 transition-all duration-300"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-1.5 flex items-start justify-between">
        <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{label}</span>
        <button className="opacity-0 transition-opacity group-hover:opacity-100">
          <ArrowRightIcon className="text-muted-foreground hover:text-primary h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-x-2 gap-y-1">
        <span className="font-mono text-base font-semibold tracking-tight">{formatValue(value)}</span>

        <div
          className={cn(
            "flex items-center gap-1 pb-0.5 text-[11px] font-medium",
            effectivePositive ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400",
          )}
        >
          {effectivePositive ? <TrendingUpIcon className="h-3 w-3" /> : <TrendingDownIcon className="h-3 w-3" />}
          <span>{formatPagePercentage(changePct)}</span>
        </div>
      </div>
    </div>
  );
};

export default KPICard;
