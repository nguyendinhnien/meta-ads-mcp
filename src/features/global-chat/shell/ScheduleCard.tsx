"use client";

import Link from "next/link";
import { EyeIcon, ExternalLinkIcon, MoreHorizontalIcon, PencilIcon, PlayIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";

import {
  formatRelative,
  formatScheduleLocal,
} from "../lib/schedule-serializer";
import type { ScheduleDescriptor } from "@/lib/types/schedule";
import type { ScheduleRunResultStatus } from "../lib/schedule-result-state";

interface Props {
  schedule: ScheduleDescriptor;
  agentDisplayName: string;
  onEdit: (id: string) => void;
  onToggleActive: (id: string, next: boolean) => void;
  onRunNow: (id: string) => void;
  onViewResult?: (id: string) => void;
  togglePending?: boolean;
  runNowPending?: boolean;
  resultStatus?: ScheduleRunResultStatus;
  resultPreview?: string | null;
  resultWarning?: string | null;
  resultError?: string | null;
}

const AGENT_BADGE: Record<string, { label: string; cls: string }> = {
  daily_ua_manager: { label: "Daily UA", cls: "bg-sky-500/15 text-sky-300" },
  budget_autopilot: { label: "Budget AP", cls: "bg-violet-500/15 text-violet-300" },
};

export function ScheduleCard({
  schedule,
  agentDisplayName,
  onEdit,
  onToggleActive,
  onRunNow,
  onViewResult,
  togglePending,
  runNowPending,
  resultStatus = "idle",
  resultPreview,
  resultWarning,
  resultError,
}: Props) {
  const { resolveWorkspaceLabel, resolveAdAccountLabel } = useV2Scope();
  const badge =
    AGENT_BADGE[schedule.agentId] ?? {
      label: agentDisplayName,
      cls: "bg-muted text-muted-foreground",
    };
  const lastRunUrl = schedule.inboxSessionId
    ? `/v2/chat?session=${encodeURIComponent(schedule.inboxSessionId)}`
    : null;

  const workspaceLabel = resolveWorkspaceLabel(schedule.scope.workspaceCode);
  const adAccountLabel = resolveAdAccountLabel(schedule.scope.adAccountId);
  const resultLabel =
    resultStatus === "running"
      ? "Running..."
      : resultStatus === "waiting_inbox"
        ? "Waiting for inbox"
        : resultStatus === "loading_messages"
          ? "Loading result"
          : resultStatus === "session_not_found"
            ? "Inbox not found"
            : resultStatus === "missing_assistant"
              ? "Missing assistant output"
              : resultStatus === "empty"
                ? "Empty result"
                : resultStatus === "error"
                  ? resultError ?? "Run failed"
                  : null;
  const canViewResult = Boolean(onViewResult && (schedule.inboxSessionId || resultStatus !== "idle"));

  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-3 text-sm space-y-2",
        !schedule.active && "opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-medium truncate">{schedule.name}</div>
        <div className="flex items-center gap-1">
          <Switch
            checked={schedule.active}
            disabled={togglePending}
            onCheckedChange={(next) => onToggleActive(schedule.id, next)}
            aria-label={schedule.active ? "Pause schedule" : "Activate schedule"}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${schedule.name}`}
                className="inline-flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              >
                <MoreHorizontalIcon className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-32">
              <DropdownMenuItem
                disabled={runNowPending}
                onClick={() => onRunNow(schedule.id)}
              >
                <PlayIcon className="size-3.5" />
                {runNowPending ? "Running..." : "Run now"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(schedule.id)}>
                <PencilIcon className="size-3.5" /> Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className={cn("rounded px-1.5 py-0.5", badge.cls)}>{badge.label}</span>
        <span className="text-muted-foreground">
          {schedule.frequency === "daily" ? "Hàng ngày" : "Hàng tuần"} {schedule.runTime}{" "}
          · {schedule.timezone}
        </span>
      </div>

      <div className="text-xs text-muted-foreground truncate">
        {workspaceLabel}
        {schedule.scope.gameCode ? ` · ${schedule.scope.gameCode}` : ""}
        {` · ${adAccountLabel}`}
      </div>

      {resultPreview || resultLabel || canViewResult ? (
        <button
          type="button"
          onClick={() => onViewResult?.(schedule.id)}
          disabled={!canViewResult}
          className="w-full rounded-md border border-border bg-muted/50 px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted disabled:cursor-default disabled:hover:bg-muted/50"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-foreground">
              {resultLabel ?? "Last result"}
            </span>
            {canViewResult ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <EyeIcon className="size-3" />
                View result
              </span>
            ) : null}
          </div>
          {resultPreview ? (
            <div className="mt-0.5 line-clamp-2 break-words text-muted-foreground">
              {resultPreview}
            </div>
          ) : null}
          {resultWarning ? (
            <div className="mt-0.5 text-amber-600 dark:text-amber-300">
              {resultWarning}
            </div>
          ) : null}
        </button>
      ) : null}

      <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
        <span>
          Next: {formatScheduleLocal(schedule.nextRunAt, schedule.timezone)}
        </span>
        <div className="flex items-center gap-2">
          <span>{schedule.lastRunAt ? `Last: ${formatRelative(schedule.lastRunAt)}` : "Chưa chạy lần nào"}</span>
          {lastRunUrl ? (
            <Link href={lastRunUrl} className="inline-flex items-center gap-1 hover:underline">
              <ExternalLinkIcon className="size-3" />
              Open inbox
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
