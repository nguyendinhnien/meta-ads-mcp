"use client";

import {
  PauseIcon,
  PencilIcon,
  TargetIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignListRow } from "../global-chat-contract";
import type { CampaignListRowAction, CampaignListRowScope } from "../preview/list/campaign-list-actions";
import { resolveCampaignListRowScope } from "../preview/list/resolve-row-scope";

interface Props {
  selectedRows: CampaignListRow[];
  onAction: (action: CampaignListRowAction, ids: string[], scope?: CampaignListRowScope) => void;
  onClear: () => void;
  workspaceCode?: string;
  adAccountId?: string;
  showManageLink?: boolean;
  resolveScope?: (hint: { workspace_code?: string; ad_account_id?: string }) => CampaignListRowScope | null;
}

// Two-tier footer for list_preview bundles. Mirrors Gmail / Linear: select
// 1 row → "Acting on [name]" with full single-row action set; select ≥2 →
// "N selected" with bulk-safe actions only (Pause). Bulk Edit / Duplicate
// are intentionally absent — each campaign is unique, batch-editing them
// makes no sense.
export function PreviewListActionBar({
  selectedRows,
  onAction,
  onClear,
  workspaceCode,
  adAccountId,
  resolveScope,
}: Props) {
  if (selectedRows.length === 0) return null;
  const isMulti = selectedRows.length > 1;
  const ids = selectedRows.map((r) => r.id);
  const resolveRowScope = (row: CampaignListRow): CampaignListRowScope | undefined => {
    const resolved = resolveCampaignListRowScope(row, {
      fallbackScope: { workspace_code: workspaceCode, ad_account_id: adAccountId },
      resolveScope,
    });
    const resolvedWorkspaceCode = resolved?.workspace_code;
    const resolvedAdAccountId = resolved?.ad_account_id;
    return resolvedWorkspaceCode || resolvedAdAccountId
      ? { workspace_code: resolvedWorkspaceCode, ad_account_id: resolvedAdAccountId }
      : undefined;
  };

  if (!isMulti) {
    const row = selectedRows[0];
    const pauseDisabled = row.status === "PAUSED" || row.status === "ARCHIVED";
    const rowScope = resolveRowScope(row);
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate text-muted-foreground">
            Acting on <span className="font-medium text-foreground">{row.name}</span>
          </span>
          <Button variant="ghost" size="sm" onClick={onClear} className="h-7 px-2 text-xs">
            <XIcon className="mr-1 h-3 w-3" />
            Cancel
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <Button size="sm" variant="default" onClick={() => onAction("edit", ids, rowScope)} className="gap-1">
            <PencilIcon className="h-3.5 w-3.5" />
            Quick edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAction("pause", ids, rowScope)}
            disabled={pauseDisabled}
            className="gap-1"
          >
            <PauseIcon className="h-3.5 w-3.5" />
            Pause
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAction("use_as_target", ids, rowScope)} className="gap-1">
            <TargetIcon className="h-3.5 w-3.5" />
            Use as target
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          <span className="font-medium text-foreground">{selectedRows.length}</span> campaigns selected
        </span>
        <Button variant="ghost" size="sm" onClick={onClear} className="h-7 px-2 text-xs">
          <XIcon className="mr-1 h-3 w-3" />
          Clear
        </Button>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          for (const row of selectedRows) {
            onAction("pause", [row.id], resolveRowScope(row));
          }
        }}
        disabled={selectedRows.every((r) => r.status === "PAUSED" || r.status === "ARCHIVED")}
        className="w-full gap-1"
      >
        <PauseIcon className="h-3.5 w-3.5" />
        Pause all
      </Button>
    </div>
  );
}
