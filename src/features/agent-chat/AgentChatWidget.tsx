"use client";

import { useCallback, useEffect, useState } from "react";

import { PlusIcon, SparklesIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import AgentChatInput from "./AgentChatInput";
import AgentChatMessages from "./AgentChatMessages";
import AgentChatSessionList from "./agent-chat-session-list";
import { useAgentChat } from "./hooks/use-agent-chat";
import { useAgentChatSessions } from "./hooks/use-agent-chat-sessions";
import { useChatHints } from "./hooks/use-chat-hints";

export default function AgentChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const { sessions, createSession, deleteSession, updateSessionTitle, updateSessionTimestamp } = useAgentChatSessions();

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    if (sessions.length > 0) {
      const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
      return sorted[0].id;
    }
    return "";
  });

  const hints = useChatHints();

  useEffect(() => {
    if (isOpen) {
      hints.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Ensure there's always an active session when widget opens
  const ensureSession = useCallback(() => {
    if (!activeSessionId || !sessions.some((s) => s.id === activeSessionId)) {
      const id = createSession();
      setActiveSessionId(id);
      return id;
    }
    return activeSessionId;
  }, [activeSessionId, sessions, createSession]);

  const handleOpen = () => {
    ensureSession();
    setIsOpen(true);
  };

  const handleNewChat = () => {
    const id = createSession();
    setActiveSessionId(id);
  };

  const handleDeleteSession = (id: string) => {
    deleteSession(id);
    if (id === activeSessionId) {
      const remaining = sessions.filter((s) => s.id !== id);
      if (remaining.length > 0) {
        const sorted = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt);
        setActiveSessionId(sorted[0].id);
      } else {
        const newId = createSession();
        setActiveSessionId(newId);
      }
    }
  };

  const currentSessionId = activeSessionId || ensureSession();

  const { messages, isStreaming, sendMessage, clearSession } = useAgentChat({
    sessionId: currentSessionId,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
  });

  return (
    <div className="fixed right-6 bottom-6 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="border-border bg-card flex h-[min(680px,85vh)] w-[50vw] flex-col overflow-hidden rounded-[calc(var(--radius)*2)] border-2 shadow-2xl ring-1 ring-black/10 dark:ring-white/10">
          {/* Header */}
          <div className="bg-muted border-border flex items-center gap-2 border-b px-3 py-2.5">
            <div className="bg-primary text-primary-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold">
              ✦
            </div>

            {/* Session list trigger */}
            <AgentChatSessionList
              sessions={sessions}
              activeSessionId={currentSessionId}
              onSelect={setActiveSessionId}
              onDelete={handleDeleteSession}
            />

            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground h-6 w-6"
                onClick={handleNewChat}
                title="New chat"
                data-testid="agent-chat-new"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground h-6 px-2 text-xs"
                onClick={clearSession}
                data-testid="agent-chat-clear"
              >
                Clear
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground h-6 w-6"
                onClick={() => setIsOpen(false)}
                data-testid="agent-chat-close"
              >
                <XIcon className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Messages area */}
          <div className="bg-background flex flex-1 flex-col overflow-hidden">
            <AgentChatMessages messages={messages} />
          </div>

          {/* Input */}
          <AgentChatInput onSend={sendMessage} disabled={isStreaming} hasMessages={messages.length > 0} hints={hints} />
        </div>
      )}

      {/* Collapsed toggle button */}
      <button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : handleOpen())}
        className="bg-primary text-primary-foreground flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition-opacity hover:opacity-90"
        aria-label="Toggle AI chat"
        data-testid="agent-chat-toggle"
      >
        <SparklesIcon className="h-5 w-5" />
      </button>
    </div>
  );
}
