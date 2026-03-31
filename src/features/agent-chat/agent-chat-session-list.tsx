"use client";

import { ChevronDownIcon, XIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

import type { SessionMeta } from "./agent-chat-types";

function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

interface AgentChatSessionListProps {
  sessions: SessionMeta[];
  activeSessionId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function AgentChatSessionList({
  sessions,
  activeSessionId,
  onSelect,
  onDelete,
}: AgentChatSessionListProps) {
  const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <Popover>
      <PopoverTrigger className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 text-left">
        <div className="min-w-0 flex-1">
          <p className="text-foreground text-sm font-semibold">AI Campaign Analyst</p>
          <p className="text-[11px] text-emerald-500">● Online</p>
        </div>
        <ChevronDownIcon className="text-muted-foreground h-3 w-3 shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-72 p-0">
        <div className="border-border border-b px-3 py-2">
          <p className="text-xs font-medium">Chat History</p>
        </div>
        {sorted.length === 0 ? (
          <div className="px-3 py-4 text-center">
            <p className="text-muted-foreground text-xs">No previous chats</p>
          </div>
        ) : (
          <ScrollArea className="max-h-64">
            <div className="flex flex-col py-1">
              {sorted.map((session) => (
                <div
                  key={session.id}
                  className={`group hover:bg-muted/50 flex items-center gap-2 px-3 py-2 transition-colors ${
                    session.id === activeSessionId ? "bg-muted" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="min-w-0 flex-1 cursor-pointer text-left"
                    onClick={() => onSelect(session.id)}
                  >
                    <p className="truncate text-xs font-medium">{session.title}</p>
                    <p className="text-muted-foreground text-[10px]">{formatRelativeTime(session.updatedAt)}</p>
                  </button>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-destructive shrink-0 cursor-pointer opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(session.id);
                    }}
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}
