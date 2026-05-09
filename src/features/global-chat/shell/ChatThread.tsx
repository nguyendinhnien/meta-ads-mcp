"use client";

import { useRef } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import ChatMessages from "../ChatMessages";
import { WelcomeState } from "./WelcomeState";
import { ClarificationWidget } from "../preview/shared/widgets/ClarificationWidget";
import { ComposerRedirectCard } from "../preview/shared/widgets/ComposerRedirectCard";
import { ChatInput, type ChatInputHandle } from "./ChatInput";
import type { ChatMessage } from "../chat-types";
import type { ClarificationRequest, ComposerRedirect } from "../global-chat-contract";

interface Props {
  title: string;
  messages: ChatMessage[];
  isStreaming: boolean;
  clarification: ClarificationRequest | null;
  composerRedirect: ComposerRedirect | null;
  lastUserMessage: string;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
  onOpenAgents: () => void;
  onOpenContext: () => void;
  onOpenSchedule: () => void;
  onClarificationSubmit: (
    requestId: string,
    label: string,
    value: import("../global-chat-contract").ClarificationResponseValue,
  ) => void;
  onClarificationCancel: () => void;
  onComposerRedirectOpen: (data: ComposerRedirect) => void;
  onRetry?: () => void;
  inputRef?: React.Ref<ChatInputHandle>;
  onOpenComposer?: () => void;
  chipArea?: React.ReactNode;
}

export function ChatThread({
  title, messages, isStreaming, clarification, composerRedirect, lastUserMessage,
  onSend, onStop, onNewChat, onClearSession, onOpenHelp,
  onOpenAgents, onOpenContext, onOpenSchedule,
  onClarificationSubmit, onClarificationCancel, onComposerRedirectOpen,
  onRetry, inputRef, onOpenComposer, chipArea,
}: Props) {
  const isEmpty = messages.length === 0;
  const innerRef = useRef<ChatInputHandle | null>(null);

  return (
    <div className="flex flex-col h-full min-h-0">
      <header className="flex items-center gap-2 border-b px-3 py-2 shrink-0">
        <SidebarTrigger className="-ml-1" />
        <div className="min-w-0 flex-1 text-sm font-medium truncate" title={title}>
          {title}
        </div>
      </header>
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        {isEmpty ? (
          <WelcomeState onOpenComposer={onOpenComposer} onPick={(template, cursorAt) => {
            const handle = (inputRef as React.MutableRefObject<ChatInputHandle | null>)?.current
              ?? innerRef.current;
            handle?.prefill(template, cursorAt);
          }} />
        ) : (
          <ChatMessages messages={messages} onRetry={onRetry} />
        )}
      </div>
      {clarification ? (
        <div className="px-3 pt-2">
          <ClarificationWidget
            request={clarification}
            onSubmit={onClarificationSubmit}
            onCancel={onClarificationCancel}
          />
        </div>
      ) : composerRedirect ? (
        <div className="px-3 pt-2">
          <ComposerRedirectCard
            data={composerRedirect}
            onOpen={onComposerRedirectOpen}
          />
        </div>
      ) : null}
      {chipArea}
      <ChatInput
        ref={inputRef ?? innerRef}
        isStreaming={isStreaming}
        lastUserMessage={lastUserMessage}
        onSend={onSend}
        onStop={onStop}
        onNewChat={onNewChat}
        onClearSession={onClearSession}
        onOpenHelp={onOpenHelp}
        onOpenAgents={onOpenAgents}
        onOpenContext={onOpenContext}
        onOpenSchedule={onOpenSchedule}
      />
    </div>
  );
}
