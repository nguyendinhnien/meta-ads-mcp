"use client";
import { useEffect, useRef, useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { ChatHistory } from "./ChatHistory";
import { ChatThread } from "./ChatThread";
import { ChatPreview } from "./ChatPreview";
import { useGlobalChatSessions } from "@/features/global-chat/global-chat-sessions";
import { useGlobalChatMessages } from "@/features/global-chat/use-global-chat-messages";
import {
  mergeCampaignManagePreview,
  type CampaignManagePreviewEvent,
  type PreviewPayload,
} from "./global-chat-contract";
import { useGlobalChat } from "./GlobalChatContext";

export type { PreviewPayload } from "./global-chat-contract";

/** Extract HTML from markdown code block or raw HTML document in an assistant message. */
function extractHtml(content: string): string | null {
  const codeBlock = content.match(/```html\s*([\s\S]*?)```/i);
  if (codeBlock) return codeBlock[1].trim();

  const htmlTag = content.match(/<html[\s\S]*<\/html>/i);
  if (htmlTag) return htmlTag[0].trim();

  const doctype = content.match(/<!DOCTYPE\s+html[\s\S]*/i);
  if (doctype) return doctype[0].trim();

  return null;
}

export function ChatLayout() {
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewContent, setPreviewContent] = useState<PreviewPayload | null>(null);
  const { agentContext } = useGlobalChat();

  const {
    sessions,
    activeSessionId,
    setActiveSessionId,
    createSession,
    updateSessionTitle,
    updateSessionTimestamp,
  } = useGlobalChatSessions();

  const handlePreviewEvent = (payload: CampaignManagePreviewEvent) => {
    setPreviewContent((current) => mergeCampaignManagePreview(current, payload));
    setPreviewOpen(true);
  };

  const { messages, isStreaming, sendMessage } = useGlobalChatMessages({
    sessionId: activeSessionId,
    onTitleUpdate: updateSessionTitle,
    onTimestampUpdate: updateSessionTimestamp,
    agentContext,
    onPreview: handlePreviewEvent,
  });

  useEffect(() => {
    setPreviewOpen(true);
    setPreviewContent(null);
  }, [activeSessionId]);

  const handleNewChat = () => {
    createSession();
    setPreviewOpen(true);
    setPreviewContent(null);
  };

  // Auto-open HTML preview when the last assistant message finishes streaming
  const prevStreamingRef = useRef(false);
  useEffect(() => {
    const wasStreaming = prevStreamingRef.current;
    prevStreamingRef.current = isStreaming;
    if (wasStreaming && !isStreaming) {
      const last = messages[messages.length - 1];
      if (last?.role === "assistant" && last.content) {
        const html = extractHtml(last.content);
        if (html) {
          setPreviewContent({ type: "html", data: html });
          setPreviewOpen(true);
        }
      }
    }
  }, [isStreaming, messages]);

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
