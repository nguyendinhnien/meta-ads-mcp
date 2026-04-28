"use client";
import * as React from "react";
import { TriangleAlertIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DataGapClassification } from "@/lib/types/decision-event";
import {
  classificationLabel,
  VI_LABELS,
} from "@/features/global-chat/preview/shared/data-gap-strings";

type SeverityStyles = {
  background: string;
  borderColor: string;
  color: string;
};

const SEVERITY_STYLES: Record<
  Exclude<DataGapClassification, "none">,
  SeverityStyles
> = {
  blocking: {
    background: "var(--bg-danger)",
    borderColor: "var(--border-danger)",
    color: "var(--fg-danger)",
  },
  degrading: {
    background: "var(--bg-warning)",
    borderColor: "var(--border-warning)",
    color: "var(--fg-warning)",
  },
  nice_to_have: {
    background: "var(--bg-neutral)",
    borderColor: "var(--border-neutral)",
    color: "var(--fg-neutral)",
  },
};

export interface DataGapBadgeProps {
  classification: DataGapClassification;
  missingFields: string[];
  onClick?: () => void;
  className?: string;
  appCode?: string;
}

export function DataGapBadge({
  classification,
  missingFields,
  onClick,
  className,
  appCode,
}: DataGapBadgeProps) {
  if (classification === "none") return null;

  const label = classificationLabel(classification);
  const styles = SEVERITY_STYLES[classification];
  const ariaLabel = VI_LABELS.aria_label(classification, missingFields.length);

  // Inline style carries CSS-var-driven colors (verbatim wireframe naming);
  // sizing per dispatch §4.1 line 446 — 80x24 desktop, 24x24 (icon-only) on <768px.
  const inlineStyle: React.CSSProperties = {
    backgroundColor: styles.background,
    borderColor: styles.borderColor,
    color: styles.color,
  };

  const baseClasses = cn(
    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
    "h-6 min-w-6 sm:min-w-20",
    "transition-colors",
    onClick && "cursor-pointer hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    className,
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  const tooltipText =
    appCode && missingFields.length > 0
      ? VI_LABELS.tooltip_field_missing(
          missingFields.join(", "),
          appCode,
          classification,
        )
      : `${classification}: ${missingFields.join(", ") || "—"}`;

  const inner = (
    <>
      <TriangleAlertIcon
        className="size-3.5 shrink-0"
        strokeWidth={2.5}
        data-testid="data-gap-badge-icon"
      />
      <span className="hidden sm:inline">{label}</span>
    </>
  );

  const badge = onClick ? (
    <button
      type="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={ariaLabel}
      data-classification={classification}
      style={inlineStyle}
      className={baseClasses}
    >
      {inner}
    </button>
  ) : (
    <span
      role="status"
      aria-label={ariaLabel}
      data-classification={classification}
      style={inlineStyle}
      className={baseClasses}
    >
      {inner}
    </span>
  );

  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>{badge}</TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          {tooltipText}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
