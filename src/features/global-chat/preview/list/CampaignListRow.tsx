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
import type { CampaignListRowAction } from "./campaign-list-actions";
import { buildLegacyUrl } from "./legacy-urls";
import { objectiveLabel } from "./objective-labels";
import { formatRelativeTime } from "./format-relative-time";

interface Props {
  row: Row;
  isSelected: boolean;
  onSelect: () => void;
  onAction: (action: CampaignListRowAction) => void;
  workspaceCode?: string;
  adAccountId?: string;
}

const STATUS_DOT: Record<Row["status"], string> = {
  ACTIVE: "bg-emerald-500",
  PAUSED: "bg-amber-500",
  ARCHIVED: "bg-zinc-400",
};

function currencySymbol(currency?: string) {
  if (currency === "USD" || !currency) return "$";
  if (currency === "VND") return "₫";
  return `${currency} `;
}

// BE Sprint-6 W2 (commit e968ae0) confirmed daily_budget.amount is in
// units for BOTH paths — CBO passes through PHP-normalized units, ABO
// converts the raw cents sum to units server-side. FE renders directly,
// no math. `source` only drives the ABO badge, not the unit conversion.
function formatBudget(b: NonNullable<Row["daily_budget"]>) {
  const text = b.amount % 1 === 0 ? b.amount.toFixed(0) : b.amount.toFixed(2);
  return `${currencySymbol(b.currency)}${text}/d`;
}

// BE Sprint-6 W2 commit e2b05f7: insights.cpi + insights.spend converted
// to units server-side. FE renders directly. Symmetric with daily_budget
// (e968ae0) — all monetary fields uniform units.
function formatCpi(insights: NonNullable<Row["insights"]>) {
  if (insights.cpi === undefined) return null;
  return `${currencySymbol(insights.currency)}${insights.cpi.toFixed(2)} CPI`;
}

export function CampaignListRow({ row, isSelected, onSelect, onAction, workspaceCode, adAccountId }: Props) {
  const installs = row.insights?.installs;
  const cpi = row.insights?.cpi;
  const hasMeaningfulInsights =
    (typeof installs === "number" && installs > 0) ||
    (typeof cpi === "number" && cpi > 0);
  const cpiLabel = hasMeaningfulInsights && row.insights ? formatCpi(row.insights) : null;
  const objective = objectiveLabel(row.objective);
  const updatedAtRel = formatRelativeTime(row.updated_at);

  const legacyUrls =
    workspaceCode && adAccountId
      ? {
          edit: buildLegacyUrl("edit", { workspaceCode, adAccountId, campaignCode: row.id }),
          duplicate: buildLegacyUrl("duplicate", { workspaceCode, adAccountId, campaignCode: row.id }),
        }
      : null;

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
            {legacyUrls && (
              <a
                href={legacyUrls.edit}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open edit in legacy UI"
                onClick={(e) => e.stopPropagation()}
                className="ml-auto pl-2 text-muted-foreground hover:text-primary"
              >
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAction("duplicate")}>
            <CopyIcon className="mr-2 h-3.5 w-3.5" />
            Duplicate
            {legacyUrls && (
              <a
                href={legacyUrls.duplicate}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open duplicate in legacy UI"
                onClick={(e) => e.stopPropagation()}
                className="ml-auto pl-2 text-muted-foreground hover:text-primary"
              >
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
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
