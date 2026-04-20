"use client";

import { Loader2Icon } from "lucide-react";
import type { IntentRow } from "./derive-intent-fields";

interface Props {
  rows: IntentRow[];
  agentActive?: boolean;
}

// Read-only receipt shown in ChatPreviewPane's empty state while the agent is
// still resolving fields. Layout mirrors EditableFieldsGroups (muted label +
// bold value, thin divider) so the visual grammar stays consistent with the
// published preview. No editing affordances — this is a "what we know so far"
// sticker; the full editable receipt arrives with the preview bundle.
export function IntentReceipt({ rows, agentActive }: Props) {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Preview
        </div>
        {agentActive ? (
          <Loader2Icon
            className="h-3.5 w-3.5 animate-spin text-muted-foreground"
            aria-label="Agent đang làm việc"
          />
        ) : null}
      </div>

      <div className="text-sm font-medium">Đã chốt được</div>

      <div className="divide-y divide-border/60 rounded-md border border-border/60 bg-card">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline gap-3 px-3 py-2 text-sm">
            <div className="w-28 shrink-0 text-xs uppercase tracking-[0.08em] text-muted-foreground">
              {row.label}
            </div>
            <div className="flex-1 min-w-0 font-medium text-foreground break-words">
              {row.value}
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Preview đầy đủ sẽ hiện khi agent xong artifact — cứ tiếp tục trả lời bên chat.
      </p>
    </div>
  );
}
