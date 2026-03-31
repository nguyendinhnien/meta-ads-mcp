"use client";

import { useEffect, useRef } from "react";

import { Loader2Icon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { ScrollArea } from "@/components/ui/scroll-area";

import { markdownComponents } from "./agent-chat-markdown";
import AgentChatResultFooter from "./agent-chat-result-footer";
import AgentChatSubAgents from "./agent-chat-sub-agents";
import AgentChatThinkingBlock from "./agent-chat-thinking-block";
import AgentChatToolCalls from "./agent-chat-tool-calls";
import type { ChatMessage } from "./agent-chat-types";

interface AgentChatMessagesProps {
  messages: ChatMessage[];
}

export default function AgentChatMessages({ messages }: AgentChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
                {/* Thinking */}
                {msg.thinkingBlocks && msg.thinkingBlocks.length > 0 && (
                  <AgentChatThinkingBlock blocks={msg.thinkingBlocks} isStreaming={msg.isStreaming} />
                )}

                {/* Tool calls */}
                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <AgentChatToolCalls toolCalls={msg.toolCalls} isStreaming={msg.isStreaming} />
                )}

                {/* Sub-agents */}
                {msg.subAgents && msg.subAgents.length > 0 && <AgentChatSubAgents subAgents={msg.subAgents} />}
              </>
            )}

            {/* Message bubble */}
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
                {msg.content ? (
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

                {/* Result footer */}
                {msg.role === "assistant" && msg.resultMeta && <AgentChatResultFooter meta={msg.resultMeta} />}
              </div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
