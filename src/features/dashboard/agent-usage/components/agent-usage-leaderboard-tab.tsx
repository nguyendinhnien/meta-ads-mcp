"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRightIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchAgentUsageLeaderboard } from "../hooks/use-api-agent-usage";
import type { AgentUsageLeaderboardUser } from "../types/agent-usage-types";
import { extractErrorMessage } from "@/components/layout/pages/dashboard/utils/format-utils";
import { AgentUsageSessionList } from "./agent-usage-session-list";

interface AgentUsageLeaderboardTabProps {
  startDate: string;
  endDate: string;
}

type SortBy = "cost" | "tokens" | "requests";

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "cost", label: "Cost" },
  { value: "tokens", label: "Tokens" },
  { value: "requests", label: "Requests" },
];

const RANK_STYLES: Record<number, string> = {
  1: "bg-gradient-to-br from-amber-400 to-amber-500 text-black",
  2: "bg-gradient-to-br from-slate-300 to-slate-400 text-black",
  3: "bg-gradient-to-br from-amber-600 to-amber-700 text-black",
};

const AVATAR_COLORS = [
  "from-violet-500 to-violet-400",
  "from-emerald-500 to-emerald-400",
  "from-amber-500 to-amber-400",
  "from-cyan-500 to-cyan-400",
  "from-pink-500 to-pink-400",
  "from-blue-500 to-blue-400",
  "from-red-500 to-red-400",
  "from-teal-500 to-teal-400",
];

export function AgentUsageLeaderboardTab({ startDate, endDate }: AgentUsageLeaderboardTabProps) {
  const [users, setUsers] = useState<AgentUsageLeaderboardUser[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>("cost");
  const [expandedUsername, setExpandedUsername] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadLeaderboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchAgentUsageLeaderboard(startDate, endDate, sortBy);
      setUsers(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, "Failed to load leaderboard"));
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, sortBy]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const toggleExpand = (username: string) => {
    setExpandedUsername((prev) => (prev === username ? null : username));
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50">
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-border/50 bg-card/50 text-sm text-muted-foreground">
        No usage data for the selected period
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Top Users</h3>
        <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                sortBy === opt.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-card to-card/80">
        <Table>
          <TableHeader>
            <TableRow className="border-border/30 hover:bg-transparent">
              <TableHead className="w-[280px]">User</TableHead>
              <TableHead className="text-right">Requests</TableHead>
              <TableHead className="text-right">Total Cost</TableHead>
              <TableHead className="text-right">Total Tokens</TableHead>
              <TableHead className="text-right">Avg Duration</TableHead>
              <TableHead className="text-right">Success</TableHead>
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user, index) => {
              const isExpanded = expandedUsername === user.username;
              const rankStyle = RANK_STYLES[index + 1] ?? "bg-muted text-muted-foreground";
              const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];
              const initials = (user.username ?? "?").slice(0, 2).toUpperCase();
              const successPct = (user.success_rate * 100).toFixed(0);

              return (
                <TableRow
                  key={user.username}
                  className={`cursor-pointer border-border/20 transition-colors ${
                    isExpanded ? "bg-violet-500/[0.03]" : ""
                  }`}
                  onClick={() => toggleExpand(user.username)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${rankStyle}`}
                      >
                        {index + 1}
                      </span>
                      <div
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-semibold text-white ${avatarColor}`}
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {user.username}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{user.request_count}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium text-emerald-400">
                    ${user.total_cost_usd.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-amber-400">
                    {user.total_tokens >= 1_000_000
                      ? `${(user.total_tokens / 1_000_000).toFixed(1)}M`
                      : `${(user.total_tokens / 1000).toFixed(0)}K`}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    {(user.avg_duration_ms / 1000).toFixed(1)}s
                  </TableCell>
                  <TableCell className="text-right">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                        user.success_rate >= 0.9
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {successPct}%
                    </span>
                  </TableCell>
                  <TableCell>
                    <ChevronRightIcon
                      className={`size-4 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-90 text-violet-400" : ""
                      }`}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {/* Expanded Session Panel */}
        {expandedUsername && (
          <div className="border-t border-border/30 bg-background/50 px-6 py-4">
            <AgentUsageSessionList
              username={expandedUsername}
              startDate={startDate}
              endDate={endDate}
            />
          </div>
        )}
      </div>
    </div>
  );
}
