"use client";

import {
  CopyIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PauseIcon,
} from "lucide-react";
import { toast } from "sonner";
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
import { formatRelativeTime } from "./format-relative-time";

interface Props {
  row: Row;
  isSelected: boolean;
  onSelect: () => void;
  onAction: (action: CampaignListRowAction) => void;
  workspaceCode?: string;
  adAccountId?: string;
  gameNameById?: ReadonlyMap<string, string>;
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

function formatMoneyMinorUnits(amount: number) {
  const major = amount / 100;
  const rounded = Math.round(major * 100) / 100;
  return Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2);
}

// `daily_budget.amount` arrives in minor currency units (USD cents). Convert
// to major units for compact list display.
function formatBudget(b: NonNullable<Row["daily_budget"]>) {
  const text = formatMoneyMinorUnits(b.amount);
  return `${currencySymbol(b.currency)}${text}/d`;
}

// Insights CPI is already in major currency units from BE; render directly.
function formatCpi(insights: NonNullable<Row["insights"]>) {
  if (insights.cpi === undefined) return null;
  return `${currencySymbol(insights.currency)}${insights.cpi.toFixed(2)} CPI`;
}

// Insights spend is already in major currency units from BE.
function formatSpend(insights: NonNullable<Row["insights"]>) {
  if (insights.spend === undefined) return null;
  return `${currencySymbol(insights.currency)}${insights.spend.toFixed(2)} spend`;
}

function formatCtr(insights: NonNullable<Row["insights"]>) {
  if (insights.ctr === undefined) return null;
  return `${insights.ctr.toFixed(1)}% CTR`;
}

function inferInsightWindowLabel(insights: NonNullable<Row["insights"]>): string | null {
  const from = /^(\d{4})-(\d{2})-(\d{2})$/.exec(insights.date_from);
  const to = /^(\d{4})-(\d{2})-(\d{2})$/.exec(insights.date_to);
  if (!from || !to) return null;
  const fromDate = Date.UTC(Number(from[1]), Number(from[2]) - 1, Number(from[3]));
  const toDate = Date.UTC(Number(to[1]), Number(to[2]) - 1, Number(to[3]));
  const diff = Math.floor((toDate - fromDate) / 86_400_000) + 1;
  if (diff <= 0 || !Number.isFinite(diff)) return null;
  return `${diff}d`;
}

const GAME_BADGE_PALETTE = [
  "border-sky-300/60 bg-sky-100 text-sky-700",
  "border-emerald-300/60 bg-emerald-100 text-emerald-700",
  "border-rose-300/60 bg-rose-100 text-rose-700",
  "border-amber-300/60 bg-amber-100 text-amber-700",
  "border-cyan-300/60 bg-cyan-100 text-cyan-700",
  "border-lime-300/60 bg-lime-100 text-lime-700",
  "border-orange-300/60 bg-orange-100 text-orange-700",
] as const;

function extractGameIdFromCampaignName(campaignName: string): string | null {
  if (!campaignName) return null;
  const parts = campaignName.split("|");
  if (parts.length < 6) return null;
  const gameId = parts[5]?.trim();
  return gameId && gameId.length > 0 ? gameId : null;
}

function resolveGameFromCampaignName(
  campaignName: string,
  gameNameById?: ReadonlyMap<string, string>,
): { gameId: string; gameName: string } | null {
  const gameId = extractGameIdFromCampaignName(campaignName);
  if (!gameId || !gameNameById) return null;
  const gameName = gameNameById.get(gameId)?.trim();
  if (!gameName || gameName.length === 0) return null;
  return { gameId, gameName };
}

function resolveGameBadgeTone(gameId: string): string {
  let hash = 0;
  for (let i = 0; i < gameId.length; i += 1) {
    hash = (hash * 31 + gameId.charCodeAt(i)) >>> 0;
  }
  const index = hash % GAME_BADGE_PALETTE.length;
  return GAME_BADGE_PALETTE[index];
}

export function CampaignListRow({
  row,
  isSelected,
  onSelect,
  onAction,
  workspaceCode,
  adAccountId,
  gameNameById,
}: Props) {
  const installs = row.insights?.installs;
  const installsLabel = typeof installs === "number" ? `${installs} inst` : null;
  const cpiLabel = row.insights ? formatCpi(row.insights) : null;
  const spendLabel = row.insights ? formatSpend(row.insights) : null;
  const ctrLabel = row.insights ? formatCtr(row.insights) : null;
  const insightWindowLabel = row.insights ? inferInsightWindowLabel(row.insights) : null;
  const gameBadge = resolveGameFromCampaignName(row.name, gameNameById);
  const gameBadgeTone = gameBadge ? resolveGameBadgeTone(gameBadge.gameId) : "";
  const showInstallsInPrimary = Boolean(installsLabel) && !spendLabel && !cpiLabel;
  const updatedAtRel = formatRelativeTime(row.updated_at);
  const campaignCode = row.campaign_code;

  const legacyUrls =
    campaignCode && workspaceCode && adAccountId
      ? {
          edit: buildLegacyUrl("edit", { workspaceCode, adAccountId, campaignCode }),
          duplicate: buildLegacyUrl("duplicate", { workspaceCode, adAccountId, campaignCode }),
        }
      : null;

  const handleSelect = () => {
    onSelect();
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard
      .writeText(row.id)
      .then(() => {
        toast("Copied", { duration: 1200 });
      })
      .catch(() => {
        toast("Unable to copy", { duration: 1200 });
      });
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleSelect();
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
        <div className="flex min-w-0 flex-wrap items-start gap-1.5">
          <div
            className="shrink-0 whitespace-nowrap font-mono text-[10px] font-medium leading-snug text-foreground sm:text-[11px]"
            title={row.id}
          >
            {row.id}
          </div>
          {gameBadge ? (
            <span
              className={cn(
                "mt-[1px] shrink-0 rounded-sm border px-1 text-[9px] font-medium uppercase tracking-wide",
                gameBadgeTone,
              )}
              title={gameBadge.gameName}
            >
              {gameBadge.gameName}
            </span>
          ) : null}
          {legacyUrls ? (
            <a
              href={legacyUrls.edit}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open campaign in legacy UI"
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-primary"
            >
              <ExternalLinkIcon className="h-3 w-3" />
            </a>
          ) : null}
        </div>
        <div className="mt-0.5 line-clamp-2 break-words text-xs leading-snug text-muted-foreground">
          {row.name}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {insightWindowLabel ? (
            <span className="rounded-sm border border-muted-foreground/30 bg-muted/40 px-1 text-[9px] font-medium uppercase tracking-wide">
              {insightWindowLabel}
            </span>
          ) : null}
          {row.daily_budget ? (
            <span className="inline-flex items-center gap-1">
              <span className="font-semibold text-foreground">{formatBudget(row.daily_budget)}</span>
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
          {spendLabel ? <span>{spendLabel}</span> : null}
          {cpiLabel ? <span>{cpiLabel}</span> : null}
          {showInstallsInPrimary && installsLabel ? <span>{installsLabel}</span> : null}
          {isSelected ? (
            <>
              {!showInstallsInPrimary && installsLabel ? <span>{installsLabel}</span> : null}
              {ctrLabel ? <span>{ctrLabel}</span> : null}
              {updatedAtRel ? <span>{updatedAtRel}</span> : null}
            </>
          ) : null}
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
