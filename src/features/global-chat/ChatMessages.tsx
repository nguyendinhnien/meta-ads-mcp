"use client";

import { Loader2Icon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { ScrollArea } from "@/components/ui/scroll-area";

import { markdownComponents } from "./chat-markdown";
import ChatResultFooter from "./ChatResultFooter";
import ChatSubAgents from "./ChatSubAgents";
import ChatThinkingBlock from "./ChatThinkingBlock";
import ChatToolCalls from "./ChatToolCalls";
import { ErrorCard } from "./preview/shared/ErrorCard";
import { QueueRefLink } from "./QueueRefLink";
import type { ChatMessage } from "./chat-types";

interface ChatMessagesProps {
  messages: ChatMessage[];
  onRetry?: () => void;
}

export default function ChatMessages({ messages, onRetry }: ChatMessagesProps) {
  if (messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-muted-foreground text-center text-base">Ask me anything about your UA performance...</p>
      </div>
    );
  }

  return (
    <ScrollArea className="min-h-0 flex-1 p-3">
      <div className="flex flex-col gap-3">
        {messages.map((msg, idx) => (
          <div key={idx}>
            {msg.role === "assistant" && (
              <>
                {msg.thinkingBlocks && msg.thinkingBlocks.length > 0 && (
                  <ChatThinkingBlock blocks={msg.thinkingBlocks} isStreaming={msg.isStreaming} />
                )}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <ChatToolCalls toolCalls={msg.toolCalls} isStreaming={msg.isStreaming} />
                )}
                {msg.subAgents && msg.subAgents.length > 0 && <ChatSubAgents subAgents={msg.subAgents} />}
              </>
            )}

            <div className={`flex ${msg.role === "user" ? "justify-end" : "items-start gap-2"}`}>
              {msg.role === "assistant" && (
                <div className="bg-primary text-primary-foreground mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold">
                  ✦
                </div>
              )}
              <div
                className={`max-w-[84%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border-border text-foreground border"
                }`}
              >
                {msg.role === "assistant" && msg.errorMeta ? (
                  <ErrorCard errorMeta={msg.errorMeta} onRetry={onRetry} />
                ) : msg.content ? (
                  msg.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                      {msg.content}
                    </ReactMarkdown>
                  ) : (
                    msg.content
                  )
                ) : (
                  msg.isStreaming && <Loader2Icon className="text-muted-foreground h-3 w-3 animate-spin" />
                )}
                {msg.role === "assistant" && msg.metadata?.queue_ref && (
                  <QueueRefLink queueRef={msg.metadata.queue_ref} />
                )}
                {msg.role === "assistant" && msg.resultMeta && <ChatResultFooter meta={msg.resultMeta} />}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
