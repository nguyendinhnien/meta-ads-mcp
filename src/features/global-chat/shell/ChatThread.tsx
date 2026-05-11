"use client";

import { useRef } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import ChatMessages from "../ChatMessages";
import { WelcomeState } from "./WelcomeState";
import { WelcomeQuickChips } from "./WelcomeQuickChips";
import { ClarificationWidget } from "../preview/shared/widgets/ClarificationWidget";
import { ComposerRedirectCard } from "../preview/shared/widgets/ComposerRedirectCard";
import { ChatInput, type ChatInputHandle } from "./ChatInput";
import type { ChatMessage } from "../chat-types";
import type { ClarificationRequest, ComposerRedirect } from "../global-chat-contract";

interface Props {
  title: string;
  messages: ChatMessage[];
  sessionId?: string;
  isStreaming: boolean;
  clarification: ClarificationRequest | null;
  composerRedirect: ComposerRedirect | null;
  lastUserMessage: string;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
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
  headerExtras?: React.ReactNode;
}

export function ChatThread({
  title, messages, sessionId, isStreaming, clarification, composerRedirect, lastUserMessage,
  onSend, onStop, onNewChat, onClearSession, onOpenHelp,
  onClarificationSubmit, onClarificationCancel, onComposerRedirectOpen,
  onRetry, inputRef, onOpenComposer, chipArea, headerExtras,
}: Props) {
  const isEmpty = messages.length === 0;
  const innerRef = useRef<ChatInputHandle | null>(null);

  const composer = (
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
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <header className="flex items-center gap-2 border-b px-3 py-2 shrink-0">
        <SidebarTrigger className="-ml-1" />
        <div className="min-w-0 flex-1 text-sm font-medium truncate" title={title}>
          {title}
        </div>
        {headerExtras}
      </header>

      {isEmpty ? (
        // Welcome layout — group every element (headline, chip strip,
        // composer, quick action chips) as one vertically-centered stack.
        // Composer sits in the middle, NOT pinned to the viewport bottom,
        // so the user's eye lands on the input directly.
        <div className="flex flex-1 flex-col items-center overflow-y-auto px-6">
          <div className="flex flex-1 items-end justify-center pb-5 w-full">
            <WelcomeState />
          </div>
          <div className="flex flex-1 flex-col items-center w-full">
            <div className="flex w-full max-w-3xl flex-col gap-2">
              {chipArea}
              {composer}
              <WelcomeQuickChips
                onOpenComposer={onOpenComposer}
                onPick={(template) => {
                  const handle = (inputRef as React.MutableRefObject<ChatInputHandle | null>)?.current
                    ?? innerRef.current;
                  handle?.prefill(template);
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-hidden flex flex-col min-h-0">
            <ChatMessages messages={messages} sessionId={sessionId} onRetry={onRetry} />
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
          {composer}
        </>
      )}
    </div>
  );
}
