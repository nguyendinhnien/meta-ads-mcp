"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { ChatPreviewPane } from "./ChatPreviewPane";
import { KeyboardHelpModal } from "./KeyboardHelpModal";
import type { ChatInputHandle } from "./ChatInput";
import { useGlobalChat } from "../GlobalChatContext";
import { useGlobalChatSessions, loadGlobalSessionMessages } from "../global-chat-sessions";
import { useGlobalChatMessages } from "../use-global-chat-messages";
import { useKeyboardShortcut } from "../lib/use-keyboard-shortcut";
import { useKeys } from "@/providers/keys-provider";
import { mergeCampaignManagePreview, type CampaignManagePreviewEvent } from "../global-chat-contract";

export function ChatShell() {
  const { keys } = useKeys();
  const [helpOpen, setHelpOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const inputRef = useRef<ChatInputHandle | null>(null);

  const {
    upsertPreviewArtifact, activePreviewId, previewArtifacts,
    clarificationRequest, setClarificationRequest, clearPreviewState,
  } = useGlobalChat();

  // Namespace localStorage by the signed-in user so switching accounts in the
  // same browser doesn't leak the previous user's session list/messages.
  const userKey = keys.userInfo?.email ?? "";

  const {
    sessions, activeSessionId, setActiveSessionId,
    createSession, deleteSession, updateSessionTitle, updateSessionTimestamp,
  } = useGlobalChatSessions(userKey);

  const handlePreviewEvent = (payload: CampaignManagePreviewEvent) => {
    const existing = previewArtifacts[payload.preview_id] ?? null;
    const merged = mergeCampaignManagePreview(existing, payload);
    upsertPreviewArtifact(payload.preview_id, merged);
  };

  const {
    messages, isStreaming, sendMessage, sendConfirmMessage,
    sendClarificationResponse, clearSession, abort,
  } = useGlobalChatMessages({
    sessionId: activeSessionId,
    userKey,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
    onPreview: handlePreviewEvent,
  });

  useEffect(() => {
    clearPreviewState();
  }, [activeSessionId, clearPreviewState]);

  // On session switch:
  //   - If previous session has ZERO messages → it's an abandoned draft,
  //     delete it (title doesn't matter; "+ New Chat" starts with the
  //     default "New chat" label but any empty slot is a draft).
  //   - If previous session still carries the default "New chat" label but
  //     has messages, backfill the title from the first user message so
  //     the sidebar doesn't show a row full of indistinguishable "New chat".
  // Both mutations defer with queueMicrotask so the sidebar re-renders
  // AFTER the active-session switch commit is flushed, otherwise React
  // visibly interleaves the removal with the active row swap and the
  // deleted slot briefly paints the neighbor's content.
  // Sweep leftover empty "New chat" drafts on mount / user switch. The
  // session-switch cleanup below only catches drafts the user actively
  // navigates away from — stale empty rows created before that rule
  // existed stay forever until the user touches them. This effect gives
  // them a one-time cleanup without requiring user interaction.
  useEffect(() => {
    if (!userKey) return;
    for (const s of sessions) {
      if (s.id === activeSessionId) continue;
      if (s.title !== "New chat") continue;
      if (loadGlobalSessionMessages(userKey, s.id).length > 0) continue;
      queueMicrotask(() => deleteSession(s.id));
    }
    // Intentionally depend only on userKey — we want a one-shot sweep
    // per signed-in user, not a perpetual reaper that fires after every
    // createSession.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userKey]);

  const prevActiveRef = useRef(activeSessionId);
  useEffect(() => {
    const prev = prevActiveRef.current;
    prevActiveRef.current = activeSessionId;
    if (prev === activeSessionId) return;
    const prevSession = sessions.find((s) => s.id === prev);
    if (!prevSession) return;
    const prevMessages = loadGlobalSessionMessages(userKey, prev);
    if (prevMessages.length === 0) {
      queueMicrotask(() => deleteSession(prev));
      return;
    }
    if (prevSession.title === "New chat") {
      const firstUser = prevMessages.find((m) => m.role === "user");
      if (firstUser?.content) {
        queueMicrotask(() => updateSessionTitle(prev, firstUser.content.slice(0, 40)));
      }
    }
  }, [activeSessionId, sessions, userKey, deleteSession, updateSessionTitle]);

  const handleNewChat = () => {
    createSession();
    clearPreviewState();
    requestAnimationFrame(() => {
      inputRef.current?.prefill("");
      inputRef.current?.focus();
    });
  };

  const handleStop = () => abort();

  const handleConfirm = async (previewId: string) => {
    setIsConfirming(true);
    try { await sendConfirmMessage(previewId); }
    finally { setIsConfirming(false); }
  };

  const handleRebuild = () => {
    const last = [...messages].reverse().find((m) => m.role === "user");
    if (last?.content) sendMessage(last.content);
  };

  const lastAssistantMessage = useMemo(() => {
    return [...messages].reverse().find((m) => m.role === "assistant")?.content;
  }, [messages]);
  const lastUserMessage = useMemo(() => {
    return [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  }, [messages]);

  const bundle = activePreviewId ? previewArtifacts[activePreviewId] ?? null : null;
  const queueGroupId = bundle?.queueResult?.queue_group_id;
  const lastErrorMeta = useMemo(() => {
    const last = messages[messages.length - 1];
    return last?.role === "assistant" ? last.errorMeta : undefined;
  }, [messages]);

  useKeyboardShortcut({ key: "k", meta: true }, handleNewChat);
  useKeyboardShortcut({ key: "/", meta: true }, () => setHelpOpen((v) => !v));

  return (
    <SidebarProvider>
      <ChatSidebar
        sessions={sessions}
        activeId={activeSessionId}
        onSelect={setActiveSessionId}
        onNew={handleNewChat}
      />
      <SidebarInset className="h-svh overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
          <ResizablePanel defaultSize={60} minSize={40} className="min-h-0">
            <ChatThread
              title={sessions.find((s) => s.id === activeSessionId)?.title ?? "New chat"}
              messages={messages}
              isStreaming={isStreaming}
              clarification={clarificationRequest}
              lastUserMessage={lastUserMessage}
              onSend={sendMessage}
              onStop={handleStop}
              onNewChat={handleNewChat}
              onClearSession={clearSession}
              onOpenHelp={() => setHelpOpen(true)}
              onClarificationSubmit={(rid, cid, label) => {
                setClarificationRequest(null);
                sendClarificationResponse(rid, label, cid);
              }}
              onClarificationCancel={() => setClarificationRequest(null)}
              onRetry={handleRebuild}
              inputRef={inputRef}
            />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={40} minSize={25} maxSize={55} className="min-h-0">
            <ChatPreviewPane
              bundle={bundle}
              isConfirming={isConfirming}
              confirmErrorMessage={lastErrorMeta?.rawMessage}
              queueGroupId={queueGroupId}
              lastAssistantMessage={lastAssistantMessage}
              onConfirm={handleConfirm}
              onRebuild={handleRebuild}
              onDiscard={clearPreviewState}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </SidebarInset>

      <KeyboardHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </SidebarProvider>
  );
}
