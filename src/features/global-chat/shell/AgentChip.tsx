"use client";

import { BotIcon, ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { getAgentById } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import { AgentSwitcherDropdown } from "./AgentSwitcherDropdown";

/**
 * Composer chip showing the active agent. Always visible — even Generalist
 * gets a neutral chip so the operator never wonders "which agent will
 * answer my next message?". Click → AgentSwitcherDropdown.
 *
 * No props: chip reads scope directly. Keeps wiring at parent (ChatThread)
 * trivial — just render `<AgentChip />`.
 */
export function AgentChip() {
  const { scope } = useAgentScope();
  const descriptor = getAgentById(scope.activeAgentId);
  const isSpecialist = scope.activeAgentId !== "generalist";

  if (!descriptor) return null;

  return (
    <AgentSwitcherDropdown
      trigger={
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors",
            isSpecialist
              ? "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
              : "border border-border bg-muted text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
          aria-label={`Switch agent (current: ${descriptor.displayName})`}
        >
          <BotIcon className="size-3.5" />
          <span className="font-medium">{descriptor.displayName}</span>
          <ChevronDownIcon className="size-3 opacity-60" />
        </button>
      }
    />
  );
}
