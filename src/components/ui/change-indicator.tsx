import React from 'react';
import { cn } from '@/lib/utils';
import { CheckCircleIcon, AlertCircleIcon } from 'lucide-react';

interface ChangeIndicatorProps {
  isChanged: boolean;
  originalValue?: any;
  currentValue?: any;
  className?: string;
  showTooltip?: boolean;
}

export const ChangeIndicator: React.FC<ChangeIndicatorProps> = ({
  isChanged,
  originalValue,
  currentValue,
  className,
  showTooltip = true,
}) => {
  if (!isChanged) {
    return null;
  }

  const formatValue = (value: any): string => {
    if (value === undefined || value === null) return 'Empty';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (typeof value === 'string' && value === '') return 'Empty';
    return String(value);
  };

  const tooltipContent = showTooltip ? 
    `Changed from: ${formatValue(originalValue)} → ${formatValue(currentValue)}` : 
    undefined;

  return (
    <div 
      className={cn(
        "inline-flex items-center text-orange-600 dark:text-orange-400",
        className
      )}
      title={tooltipContent}
    >
      <AlertCircleIcon className="h-4 w-4" />
      <span className="ml-1 text-xs font-medium">Modified</span>
    </div>
  );
};

interface FieldWrapperProps {
  isChanged: boolean;
  children: React.ReactNode;
  className?: string;
}

export const FieldWrapper: React.FC<FieldWrapperProps> = ({
  isChanged,
  children,
  className,
}) => {
  return (
    <div 
      className={cn(
        "relative",
        isChanged && "ring-2 ring-orange-500/20 rounded-md",
        className
      )}
    >
      {children}
      {isChanged && (
        <div className="absolute -top-2 -right-2 bg-orange-500 text-white rounded-full w-3 h-3 flex items-center justify-center">
          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
        </div>
      )}
    </div>
  );
};

interface ChangeSummaryProps {
  changedFields: Set<string>;
  totalFields: number;
  className?: string;
}

export const ChangeSummary: React.FC<ChangeSummaryProps> = ({
  changedFields,
  totalFields,
  className,
}) => {
  const changedCount = changedFields.size;
  const hasChanges = changedCount > 0;

  if (!hasChanges) {
    return (
      <div className={cn("flex items-center text-muted-foreground text-sm", className)}>
        <CheckCircleIcon className="h-4 w-4 mr-2 text-green-600" />
        No changes made
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center text-orange-600 dark:text-orange-400 text-sm">
        <AlertCircleIcon className="h-4 w-4 mr-2" />
        <span className="font-medium">
          {changedCount} field{changedCount !== 1 ? 's' : ''} modified
        </span>
      </div>
      
      {changedFields.size > 0 && (
        <div className="text-xs text-muted-foreground">
          <div className="font-medium mb-1">Modified fields:</div>
          <div className="flex flex-wrap gap-1">
            {Array.from(changedFields).map((field) => (
              <span 
                key={field}
                className="px-2 py-1 bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200 rounded text-xs"
              >
                {field.replace(/\./g, ' › ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
