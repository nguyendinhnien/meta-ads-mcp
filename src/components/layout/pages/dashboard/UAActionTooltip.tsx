import { getActionsForDate, UAAction } from '@/lib/uaActions';
import { FlagIcon } from 'lucide-react';

interface UAActionTooltipProps {
  date: string;
  children: React.ReactNode;
}

export const UAActionTooltip = ({ date, children }: UAActionTooltipProps) => {
  const actions = getActionsForDate(date);

  if (actions.length === 0) {
    return <>{children}</>;
  }

  return (
    <div className="space-y-2">
      {children}
      <div className="border-t border-border/50 pt-2 mt-2">
        <div className="flex items-center gap-1 text-xs font-medium text-primary mb-1">
          <FlagIcon className="w-3 h-3" />
          UA Actions
        </div>
        {actions.map((action, idx) => (
          <div key={idx} className="text-xs text-muted-foreground">
            • {action.action}
          </div>
        ))}
      </div>
    </div>
  );
};

// Custom tooltip content renderer for charts
export const renderChartTooltipWithActions = (
  active: boolean | undefined,
  payload: any[] | undefined,
  label: string | undefined,
  formatter: (value: number, name: string) => [string, string]
) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label || '');

  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
      <div className="text-sm font-medium mb-2">{label}</div>
      {payload.map((entry: any, index: number) => {
        const [formattedValue, formattedName] = formatter(entry.value, entry.dataKey);
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.stroke || entry.fill }}
            />
            <span className="text-muted-foreground">{formattedName}:</span>
            <span className="font-medium">{formattedValue}</span>
          </div>
        );
      })}
      {actions.length > 0 && (
        <div className="border-t border-border/50 pt-2 mt-2">
          <div className="flex items-center gap-1 text-xs font-medium text-primary mb-1">
            <FlagIcon className="w-3 h-3" />
            UA Actions
          </div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs text-muted-foreground">
              • {action.action}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UAActionTooltip;
