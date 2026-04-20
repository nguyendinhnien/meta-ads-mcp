"use client";

import { useState } from "react";
import { InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CampaignManageReasoningBundleEvent } from "@/features/global-chat/global-chat-contract";

type ReasoningRef = {
  kind: "campaign" | "adset" | "ad" | "field";
  id: string;
  field?: string;
};

interface Props {
  entries?: CampaignManageReasoningBundleEvent["data"]["entries"];
  forRef: ReasoningRef;
}

function matchRef(
  entry: CampaignManageReasoningBundleEvent["data"]["entries"][number],
  forRef: ReasoningRef,
): boolean {
  if (entry.ref.kind !== forRef.kind) return false;
  if (entry.ref.id !== forRef.id) return false;
  if (forRef.field && entry.ref.field !== forRef.field) return false;
  return true;
}

export function PreviewReasoning({ entries, forRef }: Props) {
  const [expanded, setExpanded] = useState(false);
  const match = entries?.find((e) => matchRef(e, forRef));
  if (!match) return null;

  return (
    <div className="inline-flex flex-col gap-1 text-xs text-muted-foreground">
      <Button
        variant="ghost"
        size="sm"
        className="h-5 px-1.5 text-xs self-start"
        onClick={() => setExpanded((v) => !v)}
      >
        <InfoIcon className="h-3 w-3 mr-1" />
        Why?
      </Button>
      {expanded ? (
        <div className="rounded-md border bg-muted/40 p-2 max-w-md">
          <div>{match.text}</div>
          {match.source_turn_index !== undefined ? (
            <div className="mt-1 text-[10px]">→ msg #{match.source_turn_index}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
