"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, TargetIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentIntent } from "../../global-chat-contract";

interface Props {
  intent: AgentIntent;
}

export function AgentIntentHeader({ intent }: Props) {
  const [expanded, setExpanded] = useState(false);
  const hasAssumptions = intent.assumptions.length > 0;
  const ChevronIcon = expanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <div className="rounded-md border bg-muted/30 p-2 space-y-1 text-xs">
      <div className="flex items-start gap-2">
        <TargetIcon className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate" title={intent.summary}>
            {intent.summary}
          </div>
        </div>
        <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
          {intent.source}
        </Badge>
        {hasAssumptions ? (
          <button
            type="button"
            aria-label={expanded ? "collapse intent" : "expand intent"}
            onClick={() => setExpanded((v) => !v)}
            className="text-muted-foreground hover:text-foreground shrink-0"
          >
            <ChevronIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      {expanded && hasAssumptions ? (
        <ul className={cn("pl-6 space-y-0.5 text-muted-foreground")}>
          {intent.assumptions.map((a, i) => (
            <li key={i} className="list-disc list-inside">{a}</li>
          ))}
        </ul>
      ) : null}
      {intent.last_updated_at ? (
        <div className="pl-6 text-[10px] text-muted-foreground">
          last updated: {intent.last_updated_at}
        </div>
      ) : null}
    </div>
  );
}
