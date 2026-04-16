"use client";
import { cn } from "@/lib/utils";
import { useGlobalChat } from "./GlobalChatContext";

export function GlobalChatToggle() {
  const { isChatOpen, openChat, closeChat } = useGlobalChat();

  return (
    <div
      className="flex items-center bg-muted rounded-md p-0.5 shadow-sm"
      style={{ transform: "scale(1.2)", transformOrigin: "center top" }}
    >
      <button
        onClick={() => closeChat()}
        className={cn(
          "px-3 py-1 text-xs rounded-sm transition-colors",
          !isChatOpen
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        Tools
      </button>
      <button
        onClick={openChat}
        className={cn(
          "px-3 py-1 text-xs rounded-sm transition-colors",
          isChatOpen
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        Chat
      </button>
    </div>
  );
}
