"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessagesSquareIcon } from "lucide-react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Button } from "@/components/ui/button";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { ChatPreviewPane } from "./ChatPreviewPane";
import { KeyboardHelpModal } from "./KeyboardHelpModal";
import type { ChatInputHandle } from "./ChatInput";
import { useGlobalChat } from "../GlobalChatContext";
import { useGlobalChatSessions } from "../global-chat-sessions";
import { useGlobalChatMessages } from "../use-global-chat-messages";
import { useKeyboardShortcut } from "../lib/use-keyboard-shortcut";
import { useKeys } from "@/providers/keys-provider";
import { mergeCampaignManagePreview, type CampaignManagePreviewEvent } from "../global-chat-contract";

interface Props {
  mode: "route" | "overlay";
}

export function ChatShell({ mode }: Props) {
  const router = useRouter();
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
    createSession, updateSessionTitle, updateSessionTimestamp,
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

  const handleBackToTools = () => {
    const wsCode = keys.workspace?.workspaceCode ?? "";
    const accId = keys.workspace?.manageAdAccounts?.[0]?.id ?? "";
    router.push(`/fb/campaigns/?workspaceCode=${wsCode}&adAccountId=${accId}`);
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
    <div className="flex h-full overflow-hidden">
      <div className="w-[220px] shrink-0 border-r">
        <ChatSidebar
          sessions={sessions}
          activeId={activeSessionId}
          onSelect={setActiveSessionId}
          onNew={handleNewChat}
          userEmail={keys.userInfo?.email}
        />
      </div>
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={60} minSize={40}>
          <ChatThread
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
        <ResizablePanel defaultSize={40} minSize={25} maxSize={55}>
          <ChatPreviewPane
            bundle={bundle}
            isStreaming={isStreaming}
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

      {mode === "route" ? (
        <Button
          onClick={handleBackToTools}
          size="icon"
          className="fixed bottom-6 right-6 h-12 w-12 rounded-full shadow-lg z-40"
          variant="default"
          aria-label="Back to tools"
          title="Back to tools"
        >
          <MessagesSquareIcon className="h-5 w-5" />
        </Button>
      ) : null}

      <KeyboardHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
