import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import React from "react";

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
}) => {
  // Handle empty rationales
  if (!rationales || rationales.length === 0) {
    return <span className="text-muted-foreground">-</span>;
  }

  const displayValue = rationales.join(", ");


  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="group cursor-help ">
          <p className="text-md line-clamp-2 leading-relaxed wrap-break-word">
            {displayValue}
          </p>
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs p-3">
        <p className="text-lg leading-relaxed">
          {rationales.join(", ")}
        </p>
      </TooltipContent>
    </Tooltip>
  );
};
