"use client";

import { ExternalLinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QueueRef } from "./chat-types";

interface Props {
  queueRef: QueueRef;
}

const LAYER_LABEL: Record<QueueRef["claimed_layer"], string> = {
  enqueued: "Đang xử lý",
  executed: "Đã apply",
  reconciled: "Đã sync",
};

const OUTCOME_LABEL: Record<NonNullable<QueueRef["outcome"]>, string> = {
  succeeded: "thành công",
  failed: "thất bại",
  unknown: "chưa rõ",
};

const OUTCOME_TONE: Record<NonNullable<QueueRef["outcome"]>, string> = {
  succeeded: "text-green-600",
  failed: "text-destructive",
  unknown: "text-muted-foreground",
};

export function QueueRefLink({ queueRef }: Props) {
  const { queue_group_id, queue_url, claimed_layer, outcome } = queueRef;
  const layerLabel = LAYER_LABEL[claimed_layer] ?? claimed_layer;
  const outcomeLabel = outcome ? OUTCOME_LABEL[outcome] : null;
  const outcomeTone = outcome ? OUTCOME_TONE[outcome] : "";

  return (
    <div className="mt-2 flex items-center gap-2 text-xs flex-wrap">
      <a
        href={queue_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
      >
        <ExternalLinkIcon className="h-3 w-3" />
        Xem queue #{queue_group_id}
      </a>
      <span className={cn("text-muted-foreground", outcomeTone)}>
        {outcomeLabel ? `${layerLabel} · ${outcomeLabel}` : layerLabel}
      </span>
    </div>
  );
}
