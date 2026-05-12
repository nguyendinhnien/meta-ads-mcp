"use client";

import { useMemo, useState } from "react";
import { CalendarIcon, PlusIcon, RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { useAgentList } from "../lib/use-agent-list";
import { useScheduleList } from "../lib/use-schedule-list";
import { useScheduleLimit } from "../lib/use-schedule-limit";
import {
  patchScheduleRequest,
  runNowScheduleRequest,
} from "../lib/schedule-mutations";
import { getAgentById } from "../lib/agent-catalog";
import { ScheduleCard } from "./ScheduleCard";
import { ScheduleWizardModal } from "./ScheduleWizardModal";
import { ScheduleEditModal } from "./ScheduleEditModal";
import type { AgentId } from "@/lib/types/agent-objects";
import type { ScheduleDescriptor } from "@/lib/types/schedule";

const FILTER_OPTIONS: { value: AgentId | "all"; label: string }[] = [
  { value: "all", label: "Tất cả agent" },
  { value: "daily_ua_manager", label: "Daily UA Manager" },
  { value: "budget_autopilot", label: "Budget Autopilot" },
];

export function SchedulesPage() {
  const list = useScheduleList();
  useAgentList();
  const limit = useScheduleLimit(list.items.length);
  const [filter, setFilter] = useState<AgentId | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [pendingToggle, setPendingToggle] = useState<Set<string>>(new Set());
  const [pendingRunNow, setPendingRunNow] = useState<Set<string>>(new Set());
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "all") return list.items;
    return list.items.filter((s) => s.agentId === filter);
  }, [list.items, filter]);

  const editingSchedule: ScheduleDescriptor | null = useMemo(
    () => list.items.find((s) => s.id === editId) ?? null,
    [list.items, editId],
  );

  const onToggleActive = async (id: string, next: boolean) => {
    setPendingToggle((s) => new Set(s).add(id));
    setActionNotice(null);
    try {
      await patchScheduleRequest(id, { active: next });
    } catch {
      // surface error implicit via reload — server truth wins
    } finally {
      list.reload();
      setPendingToggle((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  const onRunNow = async (id: string) => {
    setPendingRunNow((s) => new Set(s).add(id));
    setActionNotice(null);
    try {
      const out = await runNowScheduleRequest(id);
      if (!out.fired) {
        setActionNotice(
          "Schedule vừa được chạy bởi pod khác (race condition), không cần bấm lại.",
        );
      }
    } catch (err) {
      setActionNotice((err as Error).message);
    } finally {
      list.reload();
      setPendingRunNow((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  const overLimit = list.items.length > limit.limit;
  const createDisabled = limit.atLimit;
  const createTooltip = createDisabled
    ? `Beta: tối đa ${limit.limit} schedule (admin: 5, member: 1). Hiện tại ${limit.count}/${limit.limit}.`
    : undefined;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <SidebarTrigger className="-ml-1" />
        <CalendarIcon className="size-4 text-muted-foreground" />
        <h1 className="text-sm font-medium">Schedules</h1>
        <span
          className={cn(
            "ml-1 rounded px-1.5 py-0.5 text-[11px]",
            overLimit
              ? "bg-amber-500/15 text-amber-400"
              : limit.atLimit
                ? "bg-amber-500/10 text-amber-400"
                : "bg-muted text-muted-foreground",
          )}
        >
          {limit.count}/{limit.limit} lịch
        </span>
      </header>

      <main className="flex-1 overflow-auto px-6 py-5">
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <div className="flex items-center gap-3">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as AgentId | "all")}
              className="rounded border border-input bg-background px-2 py-1 text-sm"
            >
              {FILTER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <Button
              size="sm"
              variant="ghost"
              className="h-9 gap-1 text-xs"
              onClick={list.reload}
              title="Reload"
            >
              <RefreshCwIcon className={cn("size-3.5", list.loading && "animate-spin")} />
              <span className="sr-only">Reload</span>
            </Button>
            <Button
              size="sm"
              className="ml-auto h-9 gap-1"
              onClick={() => setCreateOpen(true)}
              disabled={createDisabled}
              title={createTooltip}
            >
              <PlusIcon className="size-3.5" /> Create
            </Button>
          </div>

          {overLimit && (
            <p className="rounded-md border border-amber-500/30 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-950/30 dark:text-amber-300">
              Bạn đang vượt giới hạn beta ({limit.count}/{limit.limit}) — xoá bớt để
              tạo mới.
            </p>
          )}

          {list.error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {list.error}
            </p>
          )}

          {actionNotice && (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
              {actionNotice}
            </p>
          )}

          {list.loading && list.items.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Đang tải…
            </p>
          ) : filtered.length === 0 ? (
            list.items.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Chưa có lịch nào. Bấm Create để tạo lịch đầu tiên.
              </p>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Không có lịch cho agent này.
              </p>
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((s) => (
                <ScheduleCard
                  key={s.id}
                  schedule={s}
                  agentDisplayName={getAgentById(s.agentId)?.displayName ?? s.agentId}
                  onEdit={(id) => setEditId(id)}
                  onToggleActive={onToggleActive}
                  onRunNow={onRunNow}
                  togglePending={pendingToggle.has(s.id)}
                  runNowPending={pendingRunNow.has(s.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ScheduleWizardModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={list.reload}
      />

      <ScheduleEditModal
        schedule={editingSchedule}
        open={editId != null}
        onClose={() => setEditId(null)}
        onSaved={list.reload}
      />
    </div>
  );
}
