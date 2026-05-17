"use client";

import { useMemo } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ListIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampaignListRow } from "./list/CampaignListRow";
import type { CampaignListRowAction, CampaignListRowScope } from "./list/campaign-list-actions";
import { describeListFilters } from "./list/format-list-filters";
import { resolveCampaignListRowScope } from "./list/resolve-row-scope";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload;
  selectedIds: ReadonlySet<string>;
  onToggleSelect: (id: string) => void;
  onRowAction: (campaignId: string, action: CampaignListRowAction, scope?: CampaignListRowScope) => void;
  onPageNav?: (direction: "next" | "prev") => void;
  resolveScope?: (hint: { workspace_code?: string; ad_account_id?: string }) => CampaignListRowScope | null;
  games?: Array<{ id: string; name: string }>;
}

const DEFAULT_LIMIT = 25;

// list_preview intentionally does NOT use ArtifactFrame: the frame's chrome
// (state badge, revision, preview_id, parent chain) is built around the
// Create/Edit/Duplicate publish state machine. Lists have none of that —
// they're just a projection of BE results — so forcing them through
// ArtifactFrame produced 4 noise badges + a 2-line instruction block.
// Header here keeps just title + count + filter description.
export function ChatPreviewList({
  bundle,
  selectedIds,
  onToggleSelect,
  onRowAction,
  onPageNav,
  resolveScope,
  games = [],
}: Props) {
  const rows = bundle.list_rows ?? [];
  const gameNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const game of games) {
      const id = typeof game.id === "string" ? game.id.trim() : "";
      const name = typeof game.name === "string" ? game.name.trim() : "";
      if (id && name) map.set(id, name);
    }
    return map;
  }, [games]);
  const sortedRows = rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const aActive = a.row.status === "ACTIVE" ? 0 : 1;
      const bActive = b.row.status === "ACTIVE" ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      const aBudget = a.row.daily_budget?.amount ?? -1;
      const bBudget = b.row.daily_budget?.amount ?? -1;
      if (aBudget !== bBudget) return bBudget - aBudget;
      return a.index - b.index;
    })
    .map(({ row }) => row);
  const total = bundle.list_total_count ?? rows.length;
  const filterLabel = describeListFilters(bundle);

  const offset = bundle.list_filters_applied?.offset ?? 0;
  const limit = bundle.list_filters_applied?.limit ?? DEFAULT_LIMIT;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(totalPages, Math.floor(offset / limit) + 1);
  const hasMore = bundle.list_has_more === true;
  const showPagination = totalPages > 1;

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b px-3 py-2">
        <div className="flex items-baseline justify-between gap-2">
          <div
            className="text-xs font-semibold uppercase tracking-[0.15em]"
            title={bundle.previewId}
          >
            Campaigns
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {rows.length} / {total}
          </span>
        </div>
        {filterLabel ? (
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ListIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{filterLabel}</span>
          </div>
        ) : null}
      </header>

      <div className="flex-1 overflow-auto">
        {rows.length === 0 ? (
          <div className="p-3">
            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              <div className="font-medium">Không có campaign khớp filter</div>
              <div className="mt-1 text-xs">
                Thử bỏ status filter, mở rộng date range, hoặc dùng search rộng hơn.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 p-3">
            {sortedRows.map((row) => (
              (() => {
                const rowScope = resolveCampaignListRowScope(row, {
                  fallbackScope: {
                    workspace_code: bundle.list_filters_applied?.workspace_code,
                    ad_account_id: bundle.list_filters_applied?.ad_account_id,
                  },
                  resolveScope,
                });
                const workspaceCode = rowScope?.workspace_code;
                const adAccountId = rowScope?.ad_account_id;
                const scope = workspaceCode || adAccountId
                  ? { workspace_code: workspaceCode, ad_account_id: adAccountId }
                  : undefined;
                return (
                  <CampaignListRow
                    key={row.id}
                    row={row}
                    isSelected={selectedIds.has(row.id)}
                    onSelect={() => onToggleSelect(row.id)}
                    onAction={(action) => onRowAction(row.id, action, scope)}
                    workspaceCode={workspaceCode}
                    adAccountId={adAccountId}
                    gameNameById={gameNameById}
                  />
                );
              })()
            ))}
          </div>
        )}
      </div>

      {showPagination ? (
        <footer className="flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2 text-xs">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPageNav?.("prev")}
            disabled={offset === 0 || !onPageNav}
            className="h-7 gap-1 px-2 text-xs"
          >
            <ChevronLeftIcon className="h-3.5 w-3.5" />
            Prev
          </Button>
          <span className="text-muted-foreground tabular-nums">
            Page <span className="font-medium text-foreground">{currentPage}</span> / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onPageNav?.("next")}
            disabled={!hasMore || !onPageNav}
            className="h-7 gap-1 px-2 text-xs"
          >
            Next
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </Button>
        </footer>
      ) : null}
    </div>
  );
}
