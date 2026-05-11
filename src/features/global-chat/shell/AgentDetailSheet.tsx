"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BotIcon,
  CalendarIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  CodeIcon,
  Loader2Icon,
  MessageSquareIcon,
  PencilIcon,
  SparklesIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { AGENT_CRUD_DISABLED_TOOLTIP, AGENT_CRUD_ENABLED } from "../lib/agent-crud-capability";
import { updateAgentRequest, type AgentMutationInput } from "../lib/agent-mutations";
import { useAgentDetail } from "../lib/use-agent-detail";
import { useAgentScope } from "../lib/use-agent-scope";
import { AgentForm } from "./AgentForm";
import type { AgentDescriptor, AgentNeedField } from "@/lib/types/agent-objects";

const NEED_LABEL: Record<AgentNeedField, string> = {
  workspace: "Workspace",
  game: "Game",
  adAccount: "Ad Account",
  campaign: "Campaign",
  metricWindow: "Metric Window",
};

interface Props {
  descriptor: AgentDescriptor | null;
  open: boolean;
  onClose: () => void;
  onSchedule?: () => void;
  onUpdated?: (next: AgentDescriptor) => void;
  /** Open the sheet directly in edit mode (for kebab → "Edit"). */
  initialEditMode?: boolean;
}

/**
 * Slide-in detail panel for an agent. Shows the full description
 * (purpose, good-for examples, needs, boundary, primary CTA template)
 * — the card grid shows truncated previews and links to this sheet
 * for the full picture. "Use in chat" routes back to /chat with the
 * agent activated.
 */
export function AgentDetailSheet({
  descriptor,
  open,
  onClose,
  onSchedule,
  onUpdated,
  initialEditMode = false,
}: Props) {
  const { scope, setActiveAgent } = useAgentScope();
  const isActive = descriptor != null && scope.activeAgentId === descriptor.id;
  // `next dev` only — hides agent id + skill diagnostics in deployed
  // builds without needing a custom NEXT_PUBLIC_* env var.
  const isDevMode = process.env.NODE_ENV === "development";
  const detail = useAgentDetail(open && descriptor ? descriptor.id : null);
  const [editMode, setEditMode] = useState(initialEditMode);

  // Reset edit mode whenever the sheet opens or the descriptor changes
  // so reopening starts in the requested initial mode.
  useEffect(() => {
    if (open) setEditMode(initialEditMode);
  }, [open, initialEditMode, descriptor?.id]);

  const handleUseInChat = () => {
    if (!descriptor) return;
    setActiveAgent(descriptor.id);
  };

  const handleEditSubmit = async (input: AgentMutationInput) => {
    if (!descriptor) return;
    const next = await updateAgentRequest(descriptor.id, input);
    onUpdated?.(next);
    setEditMode(false);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full max-w-md sm:max-w-lg flex flex-col gap-0 p-0">
        {descriptor && (
          <>
            <SheetHeader className="space-y-3 border-b border-border px-6 py-5">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full",
                    isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  <BotIcon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-base">{descriptor.displayName}</SheetTitle>
                  <SheetDescription className="text-xs">
                    {descriptor.category}
                    {isActive && <span className="ml-2 font-medium text-primary">· Active</span>}
                  </SheetDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" variant={isActive ? "outline" : "default"} className="h-8 text-xs">
                  <Link href="/v2/chat" onClick={handleUseInChat} className="inline-flex items-center gap-1.5">
                    <MessageSquareIcon className="size-3.5" />
                    {isActive ? "Đang dùng" : "Use in chat"}
                  </Link>
                </Button>
                {onSchedule && !editMode && (
                  <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={onSchedule}>
                    <CalendarIcon className="size-3.5" />
                    <span>Schedule</span>
                  </Button>
                )}
                {!editMode && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={() => setEditMode(true)}
                    disabled={!AGENT_CRUD_ENABLED}
                    title={!AGENT_CRUD_ENABLED ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
                  >
                    <PencilIcon className="size-3.5" />
                    <span>Edit</span>
                  </Button>
                )}
              </div>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm">
              {editMode ? (
                <AgentForm
                  initial={descriptor}
                  submitLabel="Lưu"
                  onSubmit={handleEditSubmit}
                  onCancel={() => setEditMode(false)}
                />
              ) : (
                <ViewSections descriptor={descriptor} detail={detail} isDevMode={isDevMode} />
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ViewSections({
  descriptor,
  detail,
  isDevMode,
}: {
  descriptor: AgentDescriptor;
  detail: ReturnType<typeof useAgentDetail>;
  isDevMode: boolean;
}) {
  return (
    <>
      <Section icon={<SparklesIcon className="size-3.5" />} title="Mục đích">
                <p className="leading-relaxed">{descriptor.purpose}</p>
              </Section>

              {descriptor.goodFor.length > 0 && (
                <>
                  <Separator />
                  <Section icon={<CheckCircle2Icon className="size-3.5" />} title="Anh có thể nhờ em">
                    <ul className="space-y-1.5">
                      {descriptor.goodFor.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Section>
                </>
              )}

              {descriptor.needs.length > 0 && (
                <>
                  <Separator />
                  <Section title="Em cần">
                    <div className="flex flex-wrap gap-1.5">
                      {descriptor.needs.map((need) => (
                        <span
                          key={need}
                          className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-xs"
                        >
                          {NEED_LABEL[need]}
                        </span>
                      ))}
                    </div>
                  </Section>
                </>
              )}

              <Separator />
              <Section icon={<CircleAlertIcon className="size-3.5" />} title="Giới hạn">
                <p className="rounded-md border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs italic text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
                  {descriptor.boundary}
                </p>
              </Section>

              <Separator />
              <Section title="Câu hỏi mẫu">
                <p className="rounded-md bg-muted/50 px-3 py-2 text-xs">
                  &ldquo;{descriptor.primaryCta}&rdquo;
                </p>
              </Section>

              <Separator />
              <Section icon={<CodeIcon className="size-3.5" />} title="System prompt">
                {detail.status === "loading" && (
                  <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2Icon className="size-3 animate-spin" />
                    <span>Đang tải prompt từ BE…</span>
                  </p>
                )}
                {detail.status === "unavailable" && (
                  <p className="text-xs text-muted-foreground">
                    BE chưa expose endpoint <code className="font-mono">/api/v2/agents/{descriptor.id}</code>.
                    Tracker Sprint 8: NIE-37 — request BE trả về <code className="font-mono">system_prompt</code>,{" "}
                    <code className="font-mono">skills[]</code>, <code className="font-mono">presentation_skill</code>.
                  </p>
                )}
                {detail.status === "error" && (
                  <p className="text-xs text-destructive">
                    Không tải được. {detail.error}
                  </p>
                )}
                {detail.status === "ready" && detail.data.systemPrompt && (
                  <pre className="max-h-56 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed">
                    {detail.data.systemPrompt}
                  </pre>
                )}
                {detail.status === "ready" && !detail.data.systemPrompt && (
                  <p className="text-xs text-muted-foreground italic">
                    Endpoint trả về thiếu <code className="font-mono">system_prompt</code>.
                  </p>
                )}
                {detail.status === "ready" && detail.data.skills && detail.data.skills.length > 0 && (
                  <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                    <p className="font-medium text-foreground/80">Skills loaded:</p>
                    <ul className="list-inside list-disc">
                      {detail.data.skills.map((s) => (
                        <li key={s}>
                          <code className="font-mono">{s}</code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {detail.status === "ready" && detail.data.presentationSkill && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Presentation: <code className="font-mono">{detail.data.presentationSkill}</code>
                  </p>
                )}
              </Section>

      {isDevMode && (
        <>
          <Separator />
          <Section title="Dev info">
            <dl className="space-y-1 text-[11px] text-muted-foreground">
              <div className="flex gap-2">
                <dt className="font-medium">id:</dt>
                <dd>
                  <code className="font-mono">{descriptor.id}</code>
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium">schedulable:</dt>
                <dd>{descriptor.schedulable ? "true" : "false"}</dd>
              </div>
              {descriptor.isCustom && (
                <div className="flex gap-2">
                  <dt className="font-medium">custom:</dt>
                  <dd>true</dd>
                </div>
              )}
            </dl>
          </Section>
        </>
      )}
    </>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        <span>{title}</span>
      </h3>
      {children}
    </section>
  );
}
