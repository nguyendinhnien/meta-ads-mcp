"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BotIcon,
  CalendarIcon,
  CheckIcon,
  EyeIcon,
  MoreHorizontalIcon,
  SearchIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { AGENT_CATALOG, getAgentById } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import { AgentDetailSheet } from "./AgentDetailSheet";
import { ScheduleModal } from "./ScheduleModal";
import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

/**
 * Page body for /agents. Mirrors the reference UX (hyper-style listing):
 * a thin route header with title + icon, a search input above the grid,
 * and lightweight cards. Click anywhere on a card to switch the chat to
 * that agent and route back to /chat. The 3-dot kebab on schedulable
 * cards exposes Schedule (modal hosted on this page).
 */
export function AgentManagementPage() {
  const { scope, setActiveAgent } = useAgentScope();
  const [scheduleAgentId, setScheduleAgentId] = useState<AgentId | undefined>(undefined);
  const [detailAgentId, setDetailAgentId] = useState<AgentId | null>(null);
  const [query, setQuery] = useState("");
  const detailDescriptor = detailAgentId ? getAgentById(detailAgentId) ?? null : null;

  const filtered = useMemo(() => {
    if (!query.trim()) return AGENT_CATALOG;
    const q = query.toLowerCase();
    return AGENT_CATALOG.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <SidebarTrigger className="-ml-1" />
        <BotIcon className="size-4 text-muted-foreground" />
        <h1 className="text-sm font-medium">Agents</h1>
      </header>

      <main className="flex-1 overflow-auto px-6 py-5">
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative w-full max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search agents…"
                className="h-9 pl-7 text-sm"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No agents match this search.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((descriptor) => (
                <AgentCard
                  key={descriptor.id}
                  descriptor={descriptor}
                  isActive={scope.activeAgentId === descriptor.id}
                  onUseInChat={() => setActiveAgent(descriptor.id)}
                  onView={() => setDetailAgentId(descriptor.id)}
                  onSchedule={
                    descriptor.schedulable
                      ? () => setScheduleAgentId(descriptor.id)
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ScheduleModal
        key={scheduleAgentId ?? "default"}
        open={scheduleAgentId != null}
        onClose={() => setScheduleAgentId(undefined)}
        initialAgentId={scheduleAgentId}
      />

      <AgentDetailSheet
        descriptor={detailDescriptor}
        open={detailAgentId != null}
        onClose={() => setDetailAgentId(null)}
        onSchedule={
          detailDescriptor?.schedulable
            ? () => {
                setDetailAgentId(null);
                setScheduleAgentId(detailDescriptor.id);
              }
            : undefined
        }
      />
    </div>
  );
}

function AgentCard({
  descriptor,
  isActive,
  onUseInChat,
  onView,
  onSchedule,
}: {
  descriptor: AgentDescriptor;
  isActive: boolean;
  onUseInChat: () => void;
  onView: () => void;
  onSchedule?: () => void;
}) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-md border bg-card p-4 transition-colors",
        isActive
          ? "border-primary/50 shadow-sm"
          : "border-border hover:border-primary/30",
      )}
    >
      {/* Card body is clickable — opens the detail sheet. The footer
          buttons (Use in chat, kebab) live above this overlay so they
          remain reachable. */}
      <button
        type="button"
        onClick={onView}
        className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
        aria-label={`View detail for ${descriptor.displayName}`}
      />

      <header className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium leading-tight">
            {descriptor.displayName}
          </h3>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {descriptor.purpose}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
              aria-label={`More actions for ${descriptor.displayName}`}
            >
              <MoreHorizontalIcon className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onView}>
              <EyeIcon className="size-3.5 text-muted-foreground" />
              <span>View details</span>
            </DropdownMenuItem>
            {onSchedule && (
              <DropdownMenuItem onSelect={onSchedule}>
                <CalendarIcon className="size-3.5 text-muted-foreground" />
                <span>Schedule…</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <footer className="relative z-10 mt-auto flex items-center gap-2 pt-4">
        <BotIcon className="size-3.5 text-muted-foreground" />
        <span className="text-[11px] text-muted-foreground">{descriptor.category}</span>
        <Button
          asChild
          size="sm"
          variant={isActive ? "outline" : "default"}
          className="ml-auto h-7 text-xs"
          onClick={onUseInChat}
        >
          <Link href="/chat" className="inline-flex items-center gap-1">
            {isActive && <CheckIcon className="size-3" />}
            <span>{isActive ? "Active" : "Use in chat"}</span>
          </Link>
        </Button>
      </footer>
    </article>
  );
}
