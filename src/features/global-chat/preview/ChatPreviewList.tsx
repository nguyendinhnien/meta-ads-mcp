"use client";

import { useState } from "react";
import { ListIcon } from "lucide-react";
import { ArtifactFrame } from "./shared/ArtifactFrame";
import { CampaignListRow, type CampaignListRowAction } from "./list/CampaignListRow";
import { usePreviewState } from "./state/use-preview-state";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

interface Props {
  bundle: CampaignManagePreviewPayload;
  onRowAction: (campaignId: string, action: CampaignListRowAction) => void;
}

function describeFilters(bundle: CampaignManagePreviewPayload): string {
  const f = bundle.list_filters_applied;
  if (!f) return "All campaigns";
  const parts: string[] = [];
  if (f.status && f.status !== "all") parts.push(f.status);
  if (f.search) parts.push(`"${f.search}"`);
  if (f.date_from && f.date_to) parts.push(`${f.date_from} → ${f.date_to}`);
  return parts.length > 0 ? parts.join(" · ") : "All campaigns";
}

export function ChatPreviewList({ bundle, onRowAction }: Props) {
  const previewState = usePreviewState(bundle);
  const rows = bundle.list_rows ?? [];
  const total = bundle.list_total_count ?? rows.length;
  const truncated = bundle.list_truncated === true;

  // Single-select for now — Phase D adds multi-select + ActionBar two-tier.
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filterLabel = describeFilters(bundle);

  return (
    <ArtifactFrame
      title="Campaigns"
      state={previewState.state}
      revision={previewState.revision}
      previewId={bundle.previewId}
      parentPreviewId={bundle.parent_preview_id ?? null}
      instruction={
        rows.length === 0
          ? "Không có campaign khớp filter — refine query qua chat."
          : "Click row để chọn, action menu để Edit / Duplicate / Pause."
      }
    >
      <div className="space-y-3 p-3">
        <header className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ListIcon className="h-3.5 w-3.5" />
            <span className="font-medium">{filterLabel}</span>
          </div>
          <span>
            {rows.length} / {total}
          </span>
        </header>

        {rows.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            <div className="font-medium">Không có campaign khớp filter</div>
            <div className="mt-1 text-xs">
              Thử bỏ status filter, mở rộng date range, hoặc dùng search rộng hơn.
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            {rows.map((row) => (
              <CampaignListRow
                key={row.id}
                row={row}
                isSelected={selectedId === row.id}
                onSelect={() => setSelectedId((prev) => (prev === row.id ? null : row.id))}
                onAction={(action) => onRowAction(row.id, action)}
              />
            ))}
          </div>
        )}

        {truncated ? (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-2 text-xs text-amber-700">
            Đang hiển thị {rows.length} / {total} campaign. Refine query qua chat (status,
            date range, search) để thu hẹp.
          </div>
        ) : null}
      </div>
    </ArtifactFrame>
  );
}
