"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeftIcon, BotIcon, CalendarIcon, MessageSquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AGENT_CATALOG } from "../lib/agent-catalog";
import { useAgentScope } from "../lib/use-agent-scope";
import { ScheduleModal } from "./ScheduleModal";
import type {
  AgentCategory,
  AgentDescriptor,
  AgentId,
} from "@/lib/types/agent-objects";

// Render order matches sprint backlog priority — daily ops first, general
// fallback last. Lock here so reordering AGENT_CATALOG doesn't shuffle
// the page UI.
const CATEGORY_ORDER: AgentCategory[] = [
  "Daily Operations",
  "Budget",
  "Creative",
  "General",
];

/**
 * Page body for /agents. Refined-minimalism direction: a quiet,
 * keyboard-friendly catalog grouped by category, with two actions per
 * card — `Use in chat` (set the active agent and route back to /chat)
 * and `Schedule` for the schedulable specialists. No drawer, no modal
 * stack — Schedule is the only modal and lives on this page.
 */
export function AgentManagementPage() {
  const { scope, setActiveAgent } = useAgentScope();
  const [scheduleAgentId, setScheduleAgentId] = useState<AgentId | undefined>(undefined);

  const handleUseInChat = (agentId: AgentId) => {
    setActiveAgent(agentId);
  };

  const grouped = CATEGORY_ORDER.map((category) => ({
    category,
    agents: AGENT_CATALOG.filter((a) => a.category === category),
  })).filter((g) => g.agents.length > 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm" className="gap-1">
              <Link href="/chat">
                <ArrowLeftIcon className="size-4" />
                <span>Chat</span>
              </Link>
            </Button>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Agents</h1>
              <p className="text-xs text-muted-foreground">
                Specialist + generalist runtimes available to your chat thread.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-6 space-y-8">
        {grouped.map(({ category, agents }) => (
          <section key={category} className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {category}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {agents.map((descriptor) => (
                <AgentCard
                  key={descriptor.id}
                  descriptor={descriptor}
                  isActive={scope.activeAgentId === descriptor.id}
                  onUseInChat={() => handleUseInChat(descriptor.id)}
                  onSchedule={
                    descriptor.schedulable
                      ? () => setScheduleAgentId(descriptor.id)
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      <ScheduleModal
        key={scheduleAgentId ?? "default"}
        open={scheduleAgentId != null}
        onClose={() => setScheduleAgentId(undefined)}
        initialAgentId={scheduleAgentId}
      />
    </div>
  );
}

function AgentCard({
  descriptor,
  isActive,
  onUseInChat,
  onSchedule,
}: {
  descriptor: AgentDescriptor;
  isActive: boolean;
  onUseInChat: () => void;
  onSchedule?: () => void;
}) {
  const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === "true";
  return (
    <article
      className={cn(
        "rounded-lg border bg-card p-4 transition-colors",
        isActive ? "border-primary/40 shadow-sm" : "border-border",
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-full",
              isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <BotIcon className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">{descriptor.displayName}</h3>
            {isActive && (
              <p className="text-[11px] uppercase tracking-wide text-primary">Active</p>
            )}
          </div>
        </div>
      </header>

      <p className="mt-3 text-sm leading-relaxed text-foreground/90">{descriptor.purpose}</p>

      {descriptor.goodFor.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
          {descriptor.goodFor.map((good) => (
            <li key={good} className="flex items-start gap-1.5">
              <span aria-hidden className="mt-1.5 inline-block size-1 rounded-full bg-muted-foreground/60" />
              <span>{good}</span>
            </li>
          ))}
        </ul>
      )}

      {descriptor.needs.length > 0 && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground/80">Needs:</span>{" "}
          {descriptor.needs.join(", ")}
        </p>
      )}

      <p className="mt-2 text-[11px] italic text-amber-700 dark:text-amber-400">
        {descriptor.boundary}
      </p>

      {isDevMode && (
        <p className="mt-1 text-[11px] text-muted-foreground/80">
          id: <code className="font-mono">{descriptor.id}</code>
        </p>
      )}

      <footer className="mt-4 flex items-center gap-2">
        <Button asChild size="sm" variant={isActive ? "outline" : "default"} onClick={onUseInChat}>
          <Link href="/chat">
            <MessageSquareIcon className="size-3.5" />
            <span>{isActive ? "Đang dùng" : "Use in chat"}</span>
          </Link>
        </Button>
        {onSchedule && (
          <Button size="sm" variant="ghost" onClick={onSchedule}>
            <CalendarIcon className="size-3.5" />
            <span>Schedule</span>
          </Button>
        )}
      </footer>
    </article>
  );
}
