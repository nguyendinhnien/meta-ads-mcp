"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, Loader2Icon } from "lucide-react";
import { fetchAgentUsageUserSessions } from "../hooks/use-api-agent-usage";
import type { AgentUsageSession } from "../types/agent-usage-types";

const PAGE_SIZE = 5;

const MODEL_COLORS: Record<string, string> = {
  sonnet: "bg-blue-500/15 text-blue-400",
  opus: "bg-purple-500/15 text-purple-400",
  haiku: "bg-emerald-500/15 text-emerald-400",
};

interface AgentUsageSessionListProps {
  username: string;
  startDate: string;
  endDate: string;
}

export function AgentUsageSessionList({ username, startDate, endDate }: AgentUsageSessionListProps) {
  const [sessions, setSessions] = useState<AgentUsageSession[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAgentUsageUserSessions(username, startDate, endDate, page, PAGE_SIZE);
      setSessions(data.items);
      setTotal(data.total);
    } catch (err) {
      setError("Failed to load sessions");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [username, startDate, endDate, page]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const rangeStart = (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
        No sessions found
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Recent Sessions
        </span>
        <span className="text-xs text-muted-foreground">
          {rangeStart}–{rangeEnd} of {total}
        </span>
      </div>

      <div className="space-y-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="rounded-lg border border-border/50 bg-card/50 p-3 transition-colors hover:border-border"
          >
            <div className="flex items-center gap-3">
              {/* Status dot */}
              <div
                className={`size-2 shrink-0 rounded-full ${
                  session.is_success
                    ? "bg-emerald-400 shadow-[0_0_6px_rgba(74,222,128,0.4)]"
                    : "bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.4)]"
                }`}
              />

              {/* Message preview */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground/80">
                  &quot;{session.user_message?.slice(0, 60) || "—"}
                  {session.user_message && session.user_message.length > 60 ? "..." : ""}
                  &quot;
                </p>
              </div>

              {/* Model badge */}
              <span
                className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                  MODEL_COLORS[session.model] ?? "bg-muted text-muted-foreground"
                }`}
              >
                {session.model}
              </span>

              {/* Metrics */}
              <span className="shrink-0 text-xs font-medium tabular-nums text-emerald-400">
                ${session.total_cost_usd?.toFixed(2) ?? "0.00"}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-amber-400">
                {(session.total_tokens ?? 0).toLocaleString()}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {((session.duration_ms ?? 0) / 1000).toFixed(1)}s
              </span>
            </div>

            {/* Tool tags */}
            {session.tool_names && session.tool_names.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1 pl-5">
                {session.tool_names.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full bg-purple-500/10 px-2 py-0.5 text-[10px] font-medium text-purple-400"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
