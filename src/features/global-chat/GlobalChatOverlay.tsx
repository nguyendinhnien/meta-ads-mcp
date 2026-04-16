"use client";
import { ChatLayout } from "./ChatLayout";
import { useGlobalChat } from "./GlobalChatContext";

export function GlobalChatOverlay() {
  const { isChatOpen } = useGlobalChat();

  if (!isChatOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col">
      {/* Spacer so chat content clears the fixed toggle bar above */}
      <div className="h-10 shrink-0" />
      <div className="flex-1 overflow-hidden">
        <ChatLayout />
      </div>
    </div>
  );
}
