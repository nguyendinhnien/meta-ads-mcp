import { TrendingUpIcon, TrendingDownIcon, ArrowRightIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatPageCurrency, formatPagePercentage } from './utils/format-utils';

interface KPICardProps {
  label: string;
  value: number;
  format?: 'currency' | 'percentage';
  delay?: number;
  lastPeriod: number;
  changePct: number;
}

const KPICard = ({ label, value, lastPeriod, changePct, delay = 0 }: KPICardProps) => {
  const isPositive = changePct >= 0;
  const isInverse = label.toLowerCase() == 'cpd';
  const effectivePositive = isInverse ? !isPositive : isPositive;

  const format = label.startsWith('ROAS') ? 'percentage' : 'currency';

  const formatValue = (val: number) => {
    switch (format) {
      case 'currency':
        return formatPageCurrency(val);
      case 'percentage':
        return formatPagePercentage(val);
      default:
        return val.toString();
    }
  };

  return (
    <div
      className="rounded-lg border border-border bg-card p-4 hover:border-primary/30 transition-all duration-300 group"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
        <button className="opacity-0 group-hover:opacity-100 transition-opacity">
          <ArrowRightIcon className="w-4 h-4 text-muted-foreground hover:text-primary" />
        </button>
      </div>

      <div className="flex items-end gap-3">
        <span className="text-2xl font-semibold tracking-tight font-mono">
          {formatValue(value)}
        </span>

        <div className={cn(
          "flex items-center gap-1 text-xs font-medium pb-1",
          effectivePositive ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
        )}>
          {effectivePositive ? (
            <TrendingUpIcon className="w-3 h-3" />
          ) : (
            <TrendingDownIcon className="w-3 h-3" />
          )}
          <span>{formatPagePercentage(changePct)}</span>
        </div>
      </div>
    </div>
  );
};

export default KPICard;
