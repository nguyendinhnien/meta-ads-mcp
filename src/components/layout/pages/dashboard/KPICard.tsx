import { TrendingUpIcon, TrendingDownIcon, ArrowRightIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  label: string;
  value: number;
  previousValue: number;
  format: 'currency' | 'percentage' | 'number';
  delay?: number;
}

const KPICard = ({ label, value, previousValue, format, delay = 0 }: KPICardProps) => {
  const change = ((value - previousValue) / previousValue) * 100;
  const isPositive = change >= 0;
  const isInverse = label === 'CPD'; // Lower CPD is better
  const effectivePositive = isInverse ? !isPositive : isPositive;

  const formatValue = (val: number) => {
    switch (format) {
      case 'currency':
        return val >= 1000
          ? `$${(val / 1000).toFixed(1)}K`
          : `$${val.toFixed(2)}`;
      case 'percentage':
        return `${(val * 100).toFixed(1)}%`;
      case 'number':
        return val >= 1000
          ? `${(val / 1000).toFixed(1)}K`
          : val.toLocaleString();
      default:
        return val.toString();
    }
  };

  return (
    <div
      className="glass-card rounded-lg p-4 hover:border-primary/30 transition-all duration-300 group animate-slide-up"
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
          effectivePositive ? "text-positive" : "text-negative"
        )}>
          {isPositive ? (
            <TrendingUpIcon className="w-3 h-3" />
          ) : (
            <TrendingDownIcon className="w-3 h-3" />
          )}
          <span>{Math.abs(change).toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
};

export default KPICard;
