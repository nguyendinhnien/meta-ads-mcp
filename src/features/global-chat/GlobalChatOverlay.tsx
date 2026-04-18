"use client";
import { ChatShell } from "./shell/ChatShell";
import { useGlobalChat } from "./GlobalChatContext";

export function GlobalChatOverlay() {
  const { isChatOpen } = useGlobalChat();
  if (!isChatOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col">
      <div className="h-10 shrink-0" />
      <div className="flex-1 overflow-hidden">
        <ChatShell mode="overlay" />
      </div>
    </div>
  );
}
