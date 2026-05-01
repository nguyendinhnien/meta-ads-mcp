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

function currencySymbol(currency?: string) {
  return currency === "USD" ? "$" : currency === "VND" ? "₫" : currency ? `${currency} ` : "";
}

// BE convention (mirrors workspace limits with `note:"cents"`): monetary
// fields are sent in cents. Divide at render so types stay honest about
// what BE actually carries.
function formatBudget(b: NonNullable<Row["daily_budget"]>) {
  const value = b.amount / 100;
  const text = value % 1 === 0 ? value.toFixed(0) : value.toFixed(2);
  return `${currencySymbol(b.currency)}${text}/d`;
}

function formatCpi(insights: NonNullable<Row["insights"]>) {
  if (insights.cpi === undefined) return null;
  return `${currencySymbol(insights.currency)}${(insights.cpi / 100).toFixed(2)} CPI`;
}

export function CampaignListRow({ row, isSelected, onSelect, onAction }: Props) {
  const cpiLabel = row.insights ? formatCpi(row.insights) : null;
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
      className={cn(
        "group flex cursor-pointer gap-3 rounded-md border p-3 transition-colors hover:bg-accent/40",
        isSelected && "bg-accent/60 ring-1 ring-primary/40",
      )}
    >
      <span
        className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", STATUS_DOT[row.status])}
        title={row.status}
      />
      <div className="min-w-0 flex-1">
        <div className="line-clamp-2 break-words text-sm font-medium leading-snug">
          {row.name}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {row.objective ? <span>{row.objective}</span> : null}
          {row.daily_budget ? <span>{formatBudget(row.daily_budget)}</span> : null}
          {row.insights?.installs !== undefined ? (
            <span>{row.insights.installs} inst</span>
          ) : null}
          {cpiLabel ? <span>{cpiLabel}</span> : null}
          <span className="font-mono opacity-60" title={row.id}>
            {row.id.length > 12 ? `…${row.id.slice(-8)}` : row.id}
          </span>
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
