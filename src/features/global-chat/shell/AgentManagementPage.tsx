"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BotIcon,
  CalendarIcon,
  CheckIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import {
  AGENT_CRUD_DISABLED_TOOLTIP,
  AGENT_CRUD_ENABLED,
} from "../lib/agent-crud-capability";
import { useAgentList } from "../lib/use-agent-list";
import { useAgentScope } from "../lib/use-agent-scope";
import { useScheduleList } from "../lib/use-schedule-list";
import { useScheduleLimit } from "../lib/use-schedule-limit";
import { AgentDetailSheet } from "./AgentDetailSheet";
import { CreateAgentDialog } from "./CreateAgentDialog";
import { DeleteAgentDialog } from "./DeleteAgentDialog";
import { ScheduleModal } from "./ScheduleModal";
import type { AgentDescriptor, AgentId } from "@/lib/types/agent-objects";

/**
 * Page body for /agents. BE-driven catalog with optimistic CRUD UI:
 * the list comes from `GET /api/v2/agents` (falls back to the static
 * AGENT_CATALOG when BE 404s); Create / Edit / Delete buttons render
 * regardless but stay disabled with a tooltip when AGENT_CRUD_ENABLED
 * is false (BE endpoints pending Sprint 8).
 */
export function AgentManagementPage() {
  const { scope, setActiveAgent, clearAgent } = useAgentScope();
  const list = useAgentList();
  const scheduleList = useScheduleList();
  const scheduleLimit = useScheduleLimit(scheduleList.items.length);
  const [scheduleAgentId, setScheduleAgentId] = useState<AgentId | undefined>(undefined);
  const [detailAgentId, setDetailAgentId] = useState<AgentId | null>(null);
  const [detailEditMode, setDetailEditMode] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteAgentId, setDeleteAgentId] = useState<AgentId | null>(null);
  const [query, setQuery] = useState("");

  const detailDescriptor = useMemo(
    () => list.agents.find((a) => a.id === detailAgentId) ?? null,
    [list.agents, detailAgentId],
  );
  const deleteDescriptor = useMemo(
    () => list.agents.find((a) => a.id === deleteAgentId) ?? null,
    [list.agents, deleteAgentId],
  );

  // Defensive: if the active agent gets removed (custom agent deleted
  // BE-side, or workspace permission changed), reset the chip so the
  // composer doesn't ride a phantom id into /chat/stream?agent=…
  useEffect(() => {
    if (list.loading) return;
    if (!list.agents.some((a) => a.id === scope.activeAgentId)) {
      clearAgent();
    }
  }, [list.loading, list.agents, scope.activeAgentId, clearAgent]);

  const filtered = useMemo(() => {
    if (!query.trim()) return list.agents;
    const q = query.toLowerCase();
    return list.agents.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q),
    );
  }, [query, list.agents]);

  const openEdit = (agentId: AgentId) => {
    setDetailAgentId(agentId);
    setDetailEditMode(true);
  };

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <SidebarTrigger className="-ml-1" />
        <BotIcon className="size-4 text-muted-foreground" />
        <h1 className="text-sm font-medium">Agents</h1>
        {list.source === "static" && !list.loading && (
          <span className="text-[11px] text-muted-foreground">· local catalog</span>
        )}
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
            <Button
              size="sm"
              variant="ghost"
              className="h-9 gap-1 text-xs"
              onClick={list.reload}
              title="Reload list"
            >
              <RefreshCwIcon className={cn("size-3.5", list.loading && "animate-spin")} />
              <span className="sr-only">Reload</span>
            </Button>
            <Button
              size="sm"
              className="ml-auto h-9 gap-1"
              onClick={() => setCreateOpen(true)}
              disabled={!AGENT_CRUD_ENABLED}
              title={!AGENT_CRUD_ENABLED ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
            >
              <PlusIcon className="size-3.5" />
              <span>Create Agent</span>
            </Button>
          </div>

          {list.error && list.source === "static" && (
            <p className="rounded-md border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
              Không tải được agent từ BE ({list.error}). Đang dùng catalog local.
            </p>
          )}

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
                  onView={() => {
                    setDetailAgentId(descriptor.id);
                    setDetailEditMode(false);
                  }}
                  onEdit={() => openEdit(descriptor.id)}
                  onDelete={() => setDeleteAgentId(descriptor.id)}
                  onSchedule={
                    descriptor.schedulable && !scheduleLimit.atLimit
                      ? () => setScheduleAgentId(descriptor.id)
                      : undefined
                  }
                  scheduleDisabledReason={
                    descriptor.schedulable && scheduleLimit.atLimit
                      ? `Beta: tối đa ${scheduleLimit.limit} schedule. Đang ở ${scheduleLimit.count}/${scheduleLimit.limit}.`
                      : undefined
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ScheduleModal
        key={scheduleAgentId ?? "schedule-modal"}
        open={scheduleAgentId != null}
        onClose={() => setScheduleAgentId(undefined)}
        initialAgentId={scheduleAgentId}
        onCreated={scheduleList.reload}
      />

      <AgentDetailSheet
        key={detailAgentId ?? "detail-sheet"}
        descriptor={detailDescriptor}
        open={detailAgentId != null}
        initialEditMode={detailEditMode}
        onClose={() => {
          setDetailAgentId(null);
          setDetailEditMode(false);
        }}
        onUpdated={() => {
          list.reload();
        }}
        onSchedule={
          detailDescriptor?.schedulable
            ? () => {
                const id = detailDescriptor.id;
                setDetailAgentId(null);
                setScheduleAgentId(id);
              }
            : undefined
        }
      />

      <CreateAgentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => list.reload()}
      />

      <DeleteAgentDialog
        agent={deleteDescriptor}
        open={deleteAgentId != null}
        onClose={() => setDeleteAgentId(null)}
        onDeleted={() => {
          if (deleteAgentId === scope.activeAgentId) clearAgent();
          list.reload();
        }}
      />
    </div>
  );
}

function AgentCard({
  descriptor,
  isActive,
  onUseInChat,
  onView,
  onEdit,
  onDelete,
  onSchedule,
  scheduleDisabledReason,
}: {
  descriptor: AgentDescriptor;
  isActive: boolean;
  onUseInChat: () => void;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSchedule?: () => void;
  scheduleDisabledReason?: string;
}) {
  // Built-in agents (the four shipped by BE prompt_builder) can't be
  // edited or deleted. Custom agents created via POST /agents may be.
  const canMutate = descriptor.isCustom === true;
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-md border bg-card p-4 transition-colors",
        isActive
          ? "border-primary/50 shadow-sm"
          : "border-border hover:border-primary/30",
      )}
    >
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
            {canMutate && (
              <DropdownMenuItem
                onSelect={onEdit}
                disabled={!AGENT_CRUD_ENABLED}
                title={!AGENT_CRUD_ENABLED ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
              >
                <PencilIcon className="size-3.5 text-muted-foreground" />
                <span>Edit</span>
              </DropdownMenuItem>
            )}
            {descriptor.schedulable && (
              <DropdownMenuItem
                onSelect={onSchedule}
                disabled={!onSchedule}
                title={scheduleDisabledReason}
              >
                <CalendarIcon className="size-3.5 text-muted-foreground" />
                <span>Schedule…</span>
              </DropdownMenuItem>
            )}
            {canMutate && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={onDelete}
                  disabled={!AGENT_CRUD_ENABLED}
                  title={!AGENT_CRUD_ENABLED ? AGENT_CRUD_DISABLED_TOOLTIP : undefined}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2Icon className="size-3.5" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </>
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
          <Link href="/v2/chat?newChat=1" className="inline-flex items-center gap-1">
            {isActive && <CheckIcon className="size-3" />}
            <span>{isActive ? "Active" : "Use in chat"}</span>
          </Link>
        </Button>
      </footer>
    </article>
  );
}
