"use client";

import {
  CopyIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PauseIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { CampaignListRow as Row } from "../../global-chat-contract";
import { objectiveLabel } from "./objective-labels";
import { formatRelativeTime } from "./format-relative-time";

export type CampaignListRowAction = "edit" | "duplicate" | "pause" | "view_fb";

interface Props {
  row: Row;
  isSelected: boolean;
  onSelect: () => void;
  onAction: (action: CampaignListRowAction) => void;
}

const STATUS_DOT: Record<Row["status"], string> = {
  ACTIVE: "bg-emerald-500",
  PAUSED: "bg-amber-500",
  ARCHIVED: "bg-zinc-400",
};

// FB UA accounts default to USD billing; when BE leaves currency blank we
// fall back to "$" rather than rendering a bare number. Wrong if/when an
// account is configured for VND/IDR — track via BE populating currency
// properly and we'll honor whatever they send.
function currencySymbol(currency?: string) {
  if (currency === "USD" || !currency) return "$";
  if (currency === "VND") return "₫";
  return `${currency} `;
}

// Unit inconsistency from BE Sprint-6 W2 (`source` field on daily_budget):
//   - source = "adset_sum" (ABO): BE ALREADY converts cents → unit before
//     emitting (see commit e968ae0 — "BE đã chuyển từ total_daily_budget
//     cents → unit"). Don't divide again or ABO $10 renders as $0.10.
//   - source = "campaign" (CBO) or undefined: still raw cents per the
//     workspace-limits convention. Divide by 100.
function formatBudget(b: NonNullable<Row["daily_budget"]>) {
  const value = b.source === "adset_sum" ? b.amount : b.amount / 100;
  const text = value % 1 === 0 ? value.toFixed(0) : value.toFixed(2);
  return `${currencySymbol(b.currency)}${text}/d`;
}

function formatCpi(insights: NonNullable<Row["insights"]>) {
  if (insights.cpi === undefined) return null;
  return `${currencySymbol(insights.currency)}${(insights.cpi / 100).toFixed(2)} CPI`;
}

export function CampaignListRow({ row, isSelected, onSelect, onAction }: Props) {
  // Hide both insights chips when the 7d window has no activity at all —
  // showing "0 inst · $0.00 CPI" on a stack of brand-new camps is just
  // noise. As soon as either metric is non-zero, show what we have.
  const installs = row.insights?.installs;
  const cpi = row.insights?.cpi;
  const hasMeaningfulInsights =
    (typeof installs === "number" && installs > 0) ||
    (typeof cpi === "number" && cpi > 0);
  const cpiLabel = hasMeaningfulInsights && row.insights ? formatCpi(row.insights) : null;
  const objective = objectiveLabel(row.objective);
  const updatedAtRel = formatRelativeTime(row.updated_at);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      title={row.id}
      className={cn(
        "group flex cursor-pointer gap-3 rounded-md border p-3 transition-colors hover:bg-accent/40",
        isSelected && "bg-accent/70 ring-2 ring-primary/60",
      )}
    >
      <span
        className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", STATUS_DOT[row.status])}
        title={row.status}
      />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-3 break-words text-sm font-medium leading-snug">
          {row.name}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {objective ? <span>{objective}</span> : null}
          {row.daily_budget ? (
            <span className="inline-flex items-center gap-1">
              <span>{formatBudget(row.daily_budget)}</span>
              {row.daily_budget.source === "adset_sum" ? (
                <span
                  className="rounded-sm border border-muted-foreground/30 bg-muted/40 px-1 text-[9px] font-medium uppercase tracking-wide"
                  title="Budget summed from adsets (ABO — campaign-level budget not set)"
                >
                  ABO
                </span>
              ) : null}
            </span>
          ) : null}
          {hasMeaningfulInsights && typeof installs === "number" ? (
            <span>{installs} inst</span>
          ) : null}
          {cpiLabel ? <span>{cpiLabel}</span> : null}
          {updatedAtRel ? <span>{updatedAtRel}</span> : null}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            className="h-7 w-7 shrink-0 p-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
            aria-label="More actions"
          >
            <MoreHorizontalIcon className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem onClick={() => onAction("edit")}>
            <PencilIcon className="mr-2 h-3.5 w-3.5" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction("duplicate")}>
            <CopyIcon className="mr-2 h-3.5 w-3.5" />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onAction("pause")}
            disabled={row.status === "PAUSED" || row.status === "ARCHIVED"}
          >
            <PauseIcon className="mr-2 h-3.5 w-3.5" />
            Pause
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onAction("view_fb")}>
            <ExternalLinkIcon className="mr-2 h-3.5 w-3.5" />
            View on Facebook
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
