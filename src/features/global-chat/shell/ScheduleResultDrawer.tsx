"use client";

import Link from "next/link";
import { AlertTriangleIcon, ExternalLinkIcon } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ScheduleDescriptor } from "@/lib/types/schedule";
import { formatRelative } from "../lib/schedule-serializer";
import type { ScheduleInboxMessage } from "../lib/schedule-inbox-api";
import type { ScheduleRunResultState } from "../lib/schedule-result-state";

interface Props {
  open: boolean;
  schedule: ScheduleDescriptor | null;
  agentDisplayName?: string;
  result?: ScheduleRunResultState;
  onClose: () => void;
}

function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function roleLabel(role: ScheduleInboxMessage["role"]): string {
  if (role === "assistant") return "Assistant";
  if (role === "user") return "Prompt";
  return "System";
}

function MessageBlock({ message }: { message: ScheduleInboxMessage }) {
  return (
    <article className="rounded-md border border-border bg-card p-3">
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
        <span>{roleLabel(message.role)}</span>
        <span>{new Date(message.created_at).toLocaleString()}</span>
      </div>
      <div className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
        {message.content || "No content."}
      </div>
    </article>
  );
}

export function ScheduleResultDrawer({
  open,
  schedule,
  agentDisplayName,
  result,
  onClose,
}: Props) {
  const inboxSessionId = result?.inboxSessionId ?? schedule?.inboxSessionId ?? null;
  const messages = result?.messages ?? [];
  const visibleMessages = messages
    .filter((message) => message.role !== "system")
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  const debugMessages = messages.filter((message) => message.metadata || message.role === "system");
  const warning = result?.warning;
  const loading =
    result?.status === "running" ||
    result?.status === "waiting_inbox" ||
    result?.status === "loading_messages";

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b border-border px-5 py-4">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div className="min-w-0">
              <SheetTitle className="truncate text-base">
                {schedule?.name ?? "Schedule result"}
              </SheetTitle>
              <SheetDescription className="mt-1 text-xs">
                {agentDisplayName ?? schedule?.agentId ?? "Agent"} · Last{" "}
                {formatRelative(schedule?.lastRunAt ?? null)}
              </SheetDescription>
            </div>
            {inboxSessionId ? (
              <Button asChild size="sm" variant="outline" className="h-8 shrink-0 gap-1 text-xs">
                <Link href={`/v2/chat?session=${encodeURIComponent(inboxSessionId)}`}>
                  <ExternalLinkIcon className="size-3.5" />
                  Open inbox
                </Link>
              </Button>
            ) : null}
          </div>
          {inboxSessionId ? (
            <div className="mt-2 truncate font-mono text-[11px] text-muted-foreground">
              {inboxSessionId}
            </div>
          ) : null}
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {warning ? (
            <div className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
              <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
              <span>{warning}</span>
            </div>
          ) : null}

          {result?.status === "session_not_found" ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Inbox session not found.
            </div>
          ) : result?.status === "error" ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {result.error ?? "Run now failed."}
            </div>
          ) : loading ? (
            <div className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              {result?.status === "waiting_inbox"
                ? "Waiting for inbox session..."
                : "Loading result..."}
            </div>
          ) : visibleMessages.length > 0 ? (
            visibleMessages.map((message) => (
              <MessageBlock key={message.message_id} message={message} />
            ))
          ) : (
            <div className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              No assistant result yet.
            </div>
          )}

          <Accordion type="single" collapsible className="rounded-md border border-border px-3">
            <AccordionItem value="debug">
              <AccordionTrigger className="py-3 text-xs">
                Debug metadata ({debugMessages.length})
              </AccordionTrigger>
              <AccordionContent>
                {debugMessages.length === 0 ? (
                  <div className="pb-2 text-xs text-muted-foreground">No debug metadata.</div>
                ) : (
                  <div className="space-y-2 pb-2">
                    {debugMessages.map((message) => (
                      <pre
                        key={`${message.message_id}-debug`}
                        className={cn(
                          "max-h-72 overflow-auto rounded bg-muted p-2 text-[11px] leading-5 text-muted-foreground",
                          message.role === "system" && "border border-border",
                        )}
                      >
                        {formatJson({
                          role: message.role,
                          content: message.content,
                          metadata: message.metadata ?? null,
                        })}
                      </pre>
                    ))}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </SheetContent>
    </Sheet>
  );
}
