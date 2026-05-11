"use client";

import Link from "next/link";
import { BotIcon, CheckIcon, SettingsIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { AGENT_CATALOG } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import type { AgentDescriptor } from "@/lib/types/agent-objects";

interface Props {
  /**
   * Render prop for the trigger surface (the chip itself). Anything passed
   * here is wrapped in a `DropdownMenuTrigger asChild`. The dropdown handles
   * positioning + keyboard a11y.
   */
  trigger: React.ReactNode;
}

/**
 * Lightweight switcher for the active agent. Replaces the heavy bottom
 * vaul drawer — refined-minimalism direction (PRD-01 follow-up): show
 * the 4 agents inline, no purpose blurbs, with a single "Manage agents…"
 * footer that hands off to /agents for richer browsing + scheduling.
 */
export function AgentSwitcherDropdown({ trigger }: Props) {
  const { scope, setActiveAgent } = useAgentScope();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-60">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Switch agent
        </DropdownMenuLabel>
        {AGENT_CATALOG.map((descriptor) => (
          <AgentRow
            key={descriptor.id}
            descriptor={descriptor}
            active={descriptor.id === scope.activeAgentId}
            onSelect={() => setActiveAgent(descriptor.id)}
          />
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="text-sm">
          <Link href="/v2/agents" className="flex items-center gap-2">
            <SettingsIcon className="size-3.5 text-muted-foreground" />
            <span>Manage agents…</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AgentRow({
  descriptor,
  active,
  onSelect,
}: {
  descriptor: AgentDescriptor;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <DropdownMenuItem onSelect={onSelect} className="flex items-center gap-2 text-sm">
      <BotIcon className={cn("size-3.5", active ? "text-primary" : "text-muted-foreground")} />
      <span className={cn("flex-1 truncate", active && "font-medium")}>{descriptor.displayName}</span>
      {active && <CheckIcon className="size-3.5 text-primary" />}
    </DropdownMenuItem>
  );
}
