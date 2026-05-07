"use client";

import {
  CopyIcon,
  PauseIcon,
  PencilIcon,
  TargetIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignListRow } from "../global-chat-contract";
import type { CampaignListRowAction } from "../preview/list/campaign-list-actions";

interface Props {
  selectedRows: CampaignListRow[];
  onAction: (action: CampaignListRowAction, ids: string[]) => void;
  onClear: () => void;
}

// Two-tier footer for list_preview bundles. Mirrors Gmail / Linear: select
// 1 row → "Acting on [name]" with full single-row action set; select ≥2 →
// "N selected" with bulk-safe actions only (Pause). Bulk Edit / Duplicate
// are intentionally absent — each campaign is unique, batch-editing them
// makes no sense.
export function PreviewListActionBar({ selectedRows, onAction, onClear }: Props) {
  if (selectedRows.length === 0) return null;
  const isMulti = selectedRows.length > 1;
  const ids = selectedRows.map((r) => r.id);

  if (!isMulti) {
    const row = selectedRows[0];
    const pauseDisabled = row.status === "PAUSED" || row.status === "ARCHIVED";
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
        <div className="grid grid-cols-2 gap-1.5">
          <Button size="sm" variant="default" onClick={() => onAction("edit", ids)} className="gap-1">
            <PencilIcon className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAction("duplicate", ids)} className="gap-1">
            <CopyIcon className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button size="sm" variant="outline" onClick={() => onAction("use_as_target", ids)} className="gap-1">
            <TargetIcon className="h-3.5 w-3.5" />
            Use as target
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAction("pause", ids)}
            disabled={pauseDisabled}
            className="gap-1"
          >
            <PauseIcon className="h-3.5 w-3.5" />
            Pause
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
        onClick={() => onAction("pause", ids)}
        disabled={selectedRows.every((r) => r.status === "PAUSED" || r.status === "ARCHIVED")}
        className="w-full gap-1"
      >
        <PauseIcon className="h-3.5 w-3.5" />
        Pause all
      </Button>
    </div>
  );
}
