"use client";

import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { SessionMeta } from "../chat-types";

interface Props {
  sessions: SessionMeta[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  userEmail?: string;
}

export function ChatSidebar({ sessions, activeId, onSelect, onNew, userEmail }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b shrink-0 space-y-2">
        <div className="relative">
          <SearchIcon className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            disabled
            placeholder="Search (v1.1)"
            className="h-8 pl-7 text-xs"
          />
        </div>
        <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={onNew}>
          <PlusIcon className="h-4 w-4" />
          New Chat
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {sessions.map((s) => (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={cn(
              "w-full text-left px-3 py-2 text-sm transition-colors truncate",
              "hover:bg-muted",
              activeId === s.id
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-muted-foreground",
            )}
          >
            {s.title}
          </button>
        ))}
      </div>
      {userEmail ? (
        <div className="p-3 border-t text-xs text-muted-foreground truncate" title={userEmail}>
          👤 {userEmail}
        </div>
      ) : null}
    </div>
  );
}
