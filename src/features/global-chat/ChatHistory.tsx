"use client";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionMeta } from "@/features/agent-chat/agent-chat-types";

interface ChatHistoryProps {
  sessions: SessionMeta[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
}

export function ChatHistory({ sessions, activeId, onSelect, onNew }: ChatHistoryProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b shrink-0">
        <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={onNew}>
          <PlusIcon className="h-4 w-4" />
          New Chat
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {sessions.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={cn(
              "w-full text-left px-3 py-2 text-sm transition-colors truncate",
              "hover:bg-muted",
              activeId === conv.id
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-muted-foreground",
            )}
          >
            {conv.title}
          </button>
        ))}
      </div>
    </div>
  );
}
