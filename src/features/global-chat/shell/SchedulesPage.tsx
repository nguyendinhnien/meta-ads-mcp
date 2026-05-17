"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { fetchScheduleInboxMessages, type ScheduleInboxFetchResult } from "../lib/schedule-inbox-api";
import {
  deriveScheduleRunResult,
  type ScheduleRunResultState,
} from "../lib/schedule-result-state";
import { fromBackendOut } from "../lib/schedule-serializer";
import { getAgentById } from "../lib/agent-catalog";
import { ScheduleCard } from "./ScheduleCard";
import { ScheduleResultDrawer } from "./ScheduleResultDrawer";
import { ScheduleWizardModal } from "./ScheduleWizardModal";
import { ScheduleEditModal } from "./ScheduleEditModal";
import type { AgentId } from "@/lib/types/agent-objects";
import type { ScheduleDescriptor } from "@/lib/types/schedule";

const FILTER_OPTIONS: { value: AgentId | "all"; label: string }[] = [
  { value: "all", label: "Tất cả agent" },
  { value: "daily_ua_manager", label: "Daily UA Manager" },
  { value: "budget_autopilot", label: "Budget Autopilot" },
];

const INBOX_POLL_INTERVAL_MS = 2_000;
const INBOX_POLL_TIMEOUT_MS = 60_000;

function isRunPending(state?: ScheduleRunResultState): boolean {
  return (
    state?.status === "running" ||
    state?.status === "waiting_inbox" ||
    state?.status === "loading_messages"
  );
}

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
  const [runResults, setRunResults] = useState<Record<string, ScheduleRunResultState>>({});
  const [resultDrawerScheduleId, setResultDrawerScheduleId] = useState<string | null>(null);
  const requestSeqRef = useRef(0);
  const latestRequestByScheduleRef = useRef<Record<string, number>>({});
  const inboxCacheRef = useRef<Map<string, ScheduleInboxFetchResult>>(new Map());
  const activeRunNowRef = useRef<Set<string>>(new Set());

  const filtered = useMemo(() => {
    if (filter === "all") return list.items;
    return list.items.filter((s) => s.agentId === filter);
  }, [list.items, filter]);

  const editingSchedule: ScheduleDescriptor | null = useMemo(
    () => list.items.find((s) => s.id === editId) ?? null,
    [list.items, editId],
  );
  const resultDrawerState = resultDrawerScheduleId ? runResults[resultDrawerScheduleId] : undefined;
  const resultDrawerSchedule = useMemo(() => {
    if (!resultDrawerScheduleId) return null;
    return (
      runResults[resultDrawerScheduleId]?.schedule ??
      list.items.find((s) => s.id === resultDrawerScheduleId) ??
      null
    );
  }, [list.items, resultDrawerScheduleId, runResults]);
  const resultDrawerAgentName = resultDrawerSchedule
    ? getAgentById(resultDrawerSchedule.agentId)?.displayName ?? resultDrawerSchedule.agentId
    : undefined;

  const commitRunResult = useCallback((
    scheduleId: string,
    requestId: number,
    next: (prev?: ScheduleRunResultState) => ScheduleRunResultState,
  ) => {
    setRunResults((prev) => {
      const current = prev[scheduleId];
      if (latestRequestByScheduleRef.current[scheduleId] !== requestId) return prev;
      return { ...prev, [scheduleId]: next(current) };
    });
  }, []);

  const loadInboxMessages = useCallback(async (
    scheduleId: string,
    inboxSessionId: string,
    requestId: number,
    schedule?: ScheduleDescriptor,
  ) => {
    setResultDrawerScheduleId(scheduleId);
    commitRunResult(scheduleId, requestId, (prev) => ({
      ...prev,
      status: "loading_messages",
      requestId,
      schedule: schedule ?? prev?.schedule,
      inboxSessionId,
      error: null,
    }));

    try {
      const cached = inboxCacheRef.current.get(inboxSessionId);
      const result = cached ?? await fetchScheduleInboxMessages(inboxSessionId, { limit: 50 });
      inboxCacheRef.current.set(inboxSessionId, result);
      if (latestRequestByScheduleRef.current[scheduleId] !== requestId) return;

      if (result.status === "session_not_found") {
        commitRunResult(scheduleId, requestId, (prev) => ({
          ...prev,
          status: "session_not_found",
          requestId,
          schedule: schedule ?? prev?.schedule,
          inboxSessionId,
          messages: [],
          latestAssistantMessage: null,
          latestUserMessage: null,
          warning: null,
          error: "Inbox session not found.",
        }));
        return;
      }

      const derived = deriveScheduleRunResult(result.messages);
      commitRunResult(scheduleId, requestId, (prev) => ({
        ...prev,
        ...derived,
        requestId,
        schedule: schedule ?? prev?.schedule,
        inboxSessionId,
        messages: result.messages,
        error: null,
      }));
    } catch (err) {
      commitRunResult(scheduleId, requestId, (prev) => ({
        ...prev,
        status: "error",
        requestId,
        schedule: schedule ?? prev?.schedule,
        inboxSessionId,
        error: (err as Error).message,
      }));
    }
  }, [commitRunResult]);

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
    if (activeRunNowRef.current.has(id) || isRunPending(runResults[id])) return;
    activeRunNowRef.current.add(id);
    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;
    latestRequestByScheduleRef.current[id] = requestId;
    setPendingRunNow((s) => new Set(s).add(id));
    setActionNotice(null);
    setRunResults((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        status: "running",
        requestId,
        startedAt: Date.now(),
        error: null,
      },
    }));
    try {
      const out = await runNowScheduleRequest(id);
      const schedule = fromBackendOut(out.schedule);
      if (!out.fired) {
        setActionNotice(
          "Schedule vừa được chạy bởi pod khác (race condition), không cần bấm lại.",
        );
      }
      if (schedule.inboxSessionId) {
        await loadInboxMessages(id, schedule.inboxSessionId, requestId, schedule);
      } else {
        setResultDrawerScheduleId(id);
        commitRunResult(id, requestId, (prev) => ({
          ...prev,
          status: "waiting_inbox",
          requestId,
          startedAt: Date.now(),
          schedule,
          inboxSessionId: null,
          error: null,
        }));
      }
    } catch (err) {
      commitRunResult(id, requestId, (prev) => ({
        ...prev,
        status: "error",
        requestId,
        error: (err as Error).message,
      }));
      setResultDrawerScheduleId(id);
      setActionNotice((err as Error).message);
    } finally {
      list.reload();
      activeRunNowRef.current.delete(id);
      setPendingRunNow((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
    }
  };

  const onViewResult = useCallback((id: string) => {
    const state = runResults[id];
    const schedule = state?.schedule ?? list.items.find((s) => s.id === id);
    setResultDrawerScheduleId(id);
    if (!schedule?.inboxSessionId || state?.messages || state?.status === "session_not_found") {
      return;
    }
    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;
    latestRequestByScheduleRef.current[id] = requestId;
    void loadInboxMessages(id, schedule.inboxSessionId, requestId, schedule);
  }, [list.items, loadInboxMessages, runResults]);

  useEffect(() => {
    for (const [id, state] of Object.entries(runResults)) {
      if (state.status !== "waiting_inbox") continue;
      const schedule = list.items.find((item) => item.id === id);
      if (!schedule?.inboxSessionId || !state.requestId) continue;
      void loadInboxMessages(id, schedule.inboxSessionId, state.requestId, schedule);
    }
  }, [list.items, loadInboxMessages, runResults]);

  useEffect(() => {
    const waiting = Object.entries(runResults).filter(([, state]) => state.status === "waiting_inbox");
    if (waiting.length === 0) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      setRunResults((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [id, state] of Object.entries(prev)) {
          if (state.status !== "waiting_inbox") continue;
          if (state.startedAt && now - state.startedAt > INBOX_POLL_TIMEOUT_MS) {
            next[id] = {
              ...state,
              status: "error",
              error: "Timed out waiting for inbox session.",
            };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
      list.reload();
    }, INBOX_POLL_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [list.reload, runResults]);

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
                (() => {
                  const result = runResults[s.id];
                  const schedule = result?.schedule ?? s;
                  return (
                    <ScheduleCard
                      key={s.id}
                      schedule={schedule}
                      agentDisplayName={getAgentById(schedule.agentId)?.displayName ?? schedule.agentId}
                      onEdit={(id) => setEditId(id)}
                      onToggleActive={onToggleActive}
                      onRunNow={onRunNow}
                      onViewResult={onViewResult}
                      togglePending={pendingToggle.has(s.id)}
                      runNowPending={pendingRunNow.has(s.id)}
                      resultStatus={result?.status ?? "idle"}
                      resultPreview={result?.latestAssistantMessage?.content ?? null}
                      resultWarning={result?.warning ?? null}
                      resultError={result?.error ?? null}
                    />
                  );
                })()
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

      <ScheduleResultDrawer
        open={resultDrawerScheduleId != null}
        schedule={resultDrawerSchedule}
        agentDisplayName={resultDrawerAgentName}
        result={resultDrawerState}
        onClose={() => setResultDrawerScheduleId(null)}
      />
    </div>
  );
}
