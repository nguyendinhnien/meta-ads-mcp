import React from "react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface RationalesListProps {
  rationales: string[];
  maxVisible?: number;
}

/**
 * Displays a list of rationales as badges with overflow tooltip
 * Shows first N rationales as badges, with remaining count in a tooltip
 */
export const RationalesList: React.FC<RationalesListProps> = ({
  rationales,
  maxVisible = 2,
}) => {
  // Handle empty rationales
  if (!rationales || rationales.length === 0) {
    return <span className="text-xs text-muted-foreground">-</span>;
  }

  // Get visible and hidden rationales
  const visibleRationales = rationales.slice(0, maxVisible);
  const hiddenRationales = rationales.slice(maxVisible);
  const hasMore = hiddenRationales.length > 0;

  return (
    <div className="flex flex-wrap gap-1 items-center">
      {visibleRationales.map((rationale, index) => (
        <Badge
          key={index}
          variant="secondary"
          className="text-xs max-w-[140px] truncate"
          title={rationale}
        >
          {rationale}
        </Badge>
      ))}
      {hasMore && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" className="text-xs cursor-help">
              +{hiddenRationales.length} more
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <div className="space-y-1">
              <p className="font-semibold text-xs">Additional rationales:</p>
              <ul className="list-disc list-inside text-xs space-y-0.5">
                {hiddenRationales.map((rationale, index) => (
                  <li key={index}>{rationale}</li>
                ))}
              </ul>
            </div>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};
