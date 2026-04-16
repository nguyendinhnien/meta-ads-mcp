"use client";
import { useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { ChatHistory } from "./ChatHistory";
import { ChatThread } from "./ChatThread";
import { ChatPreview } from "./ChatPreview";
import { useGlobalChatSessions } from "@/features/global-chat/global-chat-sessions";
import { useGlobalChatMessages } from "@/features/global-chat/use-global-chat-messages";

export type PreviewPayload = {
  type: "campaign" | "queue" | "report" | "json" | "html";
  data: unknown;
};

export function ChatLayout() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewContent, setPreviewContent] = useState<PreviewPayload | null>(null);

  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    updateSessionTitle,
    updateSessionTimestamp,
  } = useGlobalChatSessions();

  const { messages, isStreaming, sendMessage } = useGlobalChatMessages({
    sessionId: activeSessionId,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
  });

  const handleNewChat = () => {
    createSession();
    setPreviewOpen(false);
    setPreviewContent(null);
  };

  const handlePreview = (payload: PreviewPayload) => {
    setPreviewContent(payload);
    setPreviewOpen(true);
  };

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-[220px] shrink-0 border-r">
        <ChatHistory
          sessions={sessions}
          activeId={activeSessionId}
          onSelect={setActiveSessionId}
          onNew={handleNewChat}
        />
      </div>
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={100} minSize={40}>
          <ChatThread
            messages={messages}
            isStreaming={isStreaming}
            onSend={sendMessage}
            onPreview={handlePreview}
          />
        </ResizablePanel>
        {previewOpen && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={15} maxSize={50}>
              <ChatPreview content={previewContent} onClose={() => { setPreviewOpen(false); setPreviewContent(null); }} />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>
    </div>
  );
}
