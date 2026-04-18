"use client";

import { useEffect, useRef } from "react";
import ChatMessages from "../ChatMessages";
import { WelcomeState } from "./WelcomeState";
import { InlineClarificationCard } from "../preview/shared/InlineClarificationCard";
import { ChatInput, type ChatInputHandle } from "./ChatInput";
import type { ChatMessage } from "../chat-types";
import type { ClarificationRequest } from "../global-chat-contract";

interface Props {
  messages: ChatMessage[];
  isStreaming: boolean;
  clarification: ClarificationRequest | null;
  lastUserMessage: string;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
  onClarificationSubmit: (requestId: string, choiceId: string, choiceLabel: string) => void;
  onClarificationCancel: () => void;
  onRetry?: () => void;
  inputRef?: React.Ref<ChatInputHandle>;
}

export function ChatThread({
  messages, isStreaming, clarification, lastUserMessage,
  onSend, onStop, onNewChat, onClearSession, onOpenHelp,
  onClarificationSubmit, onClarificationCancel, onRetry, inputRef,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const isEmpty = messages.length === 0;
  const innerRef = useRef<ChatInputHandle | null>(null);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {isEmpty ? (
          <WelcomeState onPick={(template, cursorAt) => {
            const handle = (inputRef as React.MutableRefObject<ChatInputHandle | null>)?.current
              ?? innerRef.current;
            handle?.prefill(template, cursorAt);
          }} />
        ) : (
          <>
            <ChatMessages messages={messages} onRetry={onRetry} />
            <div ref={bottomRef} />
          </>
        )}
      </div>
      {clarification ? (
        <div className="px-3 pt-2">
          <InlineClarificationCard
            request={clarification}
            onSubmit={onClarificationSubmit}
            onCancel={onClarificationCancel}
          />
        </div>
      ) : null}
      <ChatInput
        ref={inputRef ?? innerRef}
        isStreaming={isStreaming}
        lastUserMessage={lastUserMessage}
        onSend={onSend}
        onStop={onStop}
        onNewChat={onNewChat}
        onClearSession={onClearSession}
        onOpenHelp={onOpenHelp}
      />
    </div>
  );
}
