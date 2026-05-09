"use client";

import { XIcon, BotIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { getAgentById } from "../lib/agent-catalog";
import type { AgentId } from "@/lib/types/agent-objects";

interface Props {
  agentId: AgentId;
  onClick: () => void;
  onRemove: () => void;
}

export function AgentChip({ agentId, onClick, onRemove }: Props) {
  if (agentId === "generalist") return null;
  const descriptor = getAgentById(agentId);
  if (!descriptor) return null;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        "border border-primary/30 bg-primary/10 text-primary",
      )}
      title={descriptor.boundary}
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1.5"
        aria-label={`Agent ${descriptor.displayName} - mở info`}
      >
        <BotIcon className="size-3.5" />
        <span className="font-medium">{descriptor.displayName}</span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-0.5 hover:bg-primary/20"
        aria-label={`Bỏ agent ${descriptor.displayName}`}
      >
        <XIcon className="size-3" />
      </button>
    </div>
  );
}
