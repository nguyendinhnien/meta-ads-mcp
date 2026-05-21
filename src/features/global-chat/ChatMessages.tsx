"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { AgentId } from "@/lib/types/agent-objects";
import {
  ArrowDownIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Loader2Icon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

import { markdownComponents } from "./chat-markdown";
import ChatActionsStrip from "./ChatActionsStrip";
import ChatSubAgents from "./ChatSubAgents";
import { EnforcementBadge } from "./preview/shared/EnforcementBadge";
import { ErrorCard } from "./preview/shared/ErrorCard";
import { QueueRefLink } from "./QueueRefLink";
import type { ChatMessage } from "./chat-types";
import { useAgentScope } from "./lib/use-agent-scope";
import { getAgentById } from "./lib/agent-catalog";

interface ChatMessagesProps {
  messages: ChatMessage[];
  sessionId?: string;
  onRetry?: () => void;
}

// How close to the bottom (in px) still counts as "at bottom" — hides the
// jump button and keeps the stream auto-following new tokens.
const BOTTOM_THRESHOLD = 80;

const SHOW_THINKING_IN_CHAT = true;
const SHOW_TOOL_CALLS_IN_CHAT = true;

// Static "đang xử lý" line shown inside the empty assistant bubble between
// the BE `presence` event and the first content / thinking / tool chunk.
// Previously rotated through 12 variants every 2.5s (Claude Code-style),
// but with the Native SDK latency drop (chitchat 2-3s, warm 3-5s, cold
// 10-12s) the rotation either fired 0-1 times (pointless) or fired enough
// to make the wait feel longer ("ủa sao text đổi liên tục?"). Single
// neutral line + animate-pulse is calmer.

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      type="button"
      title="Copy"
      onClick={handle}
      className={cn(
        "rounded p-1 hover:bg-accent",
        copied ? "text-emerald-500" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
    </button>
  );
}

function FeedbackButtons() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  return (
    <>
      <button
        type="button"
        title="Hữu ích"
        onClick={() => setVote((v) => (v === "up" ? null : "up"))}
        className={cn(
          "rounded p-1 hover:bg-accent",
          vote === "up" ? "text-emerald-500" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ThumbsUpIcon className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Không hữu ích"
        onClick={() => setVote((v) => (v === "down" ? null : "down"))}
        className={cn(
          "rounded p-1 hover:bg-accent",
          vote === "down" ? "text-destructive" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ThumbsDownIcon className="h-3.5 w-3.5" />
      </button>
    </>
  );
}

function formatMessageTime(createdAt?: string): string {
  if (!createdAt) return "";
  try {
    const d = new Date(createdAt);
    if (isNaN(d.getTime())) return "";
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  } catch {
    return "";
  }
}

function ThinkingIndicator() {
  return <span className="text-muted-foreground italic text-xs animate-pulse">Đang xử lý…</span>;
}

interface AssistantBubbleProps {
  msg: ChatMessage;
  onRetry?: () => void;
  activeAgentId?: AgentId;
  onClearAgent: () => void;
}

// Memoized so that streaming tokens on the last message don't re-render
// every older bubble in the thread. Identity comparison on msg is enough —
// the parent always creates a new message object when the bubble's content
// changes (see useGlobalChatMessages.setMessages).
const AssistantBubble = memo(function AssistantBubble({
  msg,
  onRetry,
  activeAgentId,
  onClearAgent,
}: AssistantBubbleProps) {
  return (
    <div className="group/msg flex w-full min-w-0 items-start gap-2">
      <div className="bg-primary text-primary-foreground mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold">
        ✦
      </div>
      <div className="flex w-full min-w-0 max-w-3xl flex-col gap-1.5">
        <ChatActionsStrip
          thinkingBlocks={SHOW_THINKING_IN_CHAT ? msg.thinkingBlocks : undefined}
          toolCalls={SHOW_TOOL_CALLS_IN_CHAT ? msg.toolCalls : undefined}
          isStreaming={msg.isStreaming}
          resultMeta={msg.resultMeta}
        />
        {msg.subAgents && msg.subAgents.length > 0 && <ChatSubAgents subAgents={msg.subAgents} />}
        <div
          className="w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-[0_1px_0_rgba(0,0,0,0.02)]"
          aria-live={msg.isStreaming ? "polite" : undefined}
          aria-busy={msg.isStreaming || undefined}
        >
          {msg.content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {msg.content}
            </ReactMarkdown>
          ) : msg.errorMeta ? null : msg.isStreaming &&
            msg.analysisStatus === "thinking" &&
            !msg.thinkingBlocks?.length ? (
            <ThinkingIndicator />
          ) : (
            msg.isStreaming && (
              <Loader2Icon className="text-muted-foreground h-3 w-3 animate-spin" />
            )
          )}
          {msg.errorMeta ? (
            <div className={msg.content ? "mt-2" : undefined}>
              <ErrorCard errorMeta={msg.errorMeta} onRetry={onRetry} />
            </div>
          ) : null}
          {msg.enforcementBadge && <EnforcementBadge badge={msg.enforcementBadge} />}
          {msg.metadata?.queue_ref && <QueueRefLink queueRef={msg.metadata.queue_ref} />}
          {msg.metadata?.campaign_manage_url && (
            <a
              href={msg.metadata.campaign_manage_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex w-fit max-w-full items-center gap-1 text-xs text-primary [overflow-wrap:anywhere] hover:underline"
            >
              <ExternalLinkIcon className="h-3 w-3" />
              Mở trong Campaign Manage
            </a>
          )}
          {msg.respondedByAgentId && msg.respondedByAgentId !== activeAgentId && (
            <div className="text-muted-foreground mt-1.5 text-xs italic break-words">
              Trả lời bởi{" "}
              {getAgentById(msg.respondedByAgentId)?.displayName ?? msg.respondedByAgentId}
            </div>
          )}
          {msg.errorMeta?.code === "UNKNOWN_AGENT" && (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="text-xs underline text-primary hover:text-primary/80"
                onClick={onClearAgent}
              >
                Chuyển sang Generalist
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between mt-1 px-1 text-[10px] text-muted-foreground select-none">
          {formatMessageTime(msg.createdAt) ? <span>{formatMessageTime(msg.createdAt)}</span> : <span />}
          {!msg.isStreaming && (
            <div className="flex gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover/msg:opacity-100">
              <CopyButton text={msg.content} />
              <FeedbackButtons />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

const UserBubble = memo(function UserBubble({ content, createdAt }: { content: string; createdAt?: string }) {
  const timeStr = formatMessageTime(createdAt);
  return (
    <div className="group/msg flex w-full min-w-0 justify-end">
      <div className="flex w-fit min-w-0 max-w-[min(100%,42rem)] flex-col items-end gap-0.5">
        <div className="bg-primary text-primary-foreground max-w-full rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
          {content}
        </div>
        <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-muted-foreground select-none">
          {timeStr && <span>{timeStr}</span>}
          <div className="flex gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover/msg:opacity-100">
            <CopyButton text={content} />
          </div>
        </div>
      </div>
    </div>
  );
});

export default function ChatMessages({ messages, sessionId, onRetry }: ChatMessagesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const atBottomRef = useRef(true);
  const { scope, clearAgent } = useAgentScope();

  // Resolve the Radix scroll viewport lazily — the wrapper only exposes it via
  // data-slot, so we grep the DOM once after mount instead of forking
  // components/ui/scroll-area.tsx.
  const getViewport = () =>
    rootRef.current?.querySelector<HTMLDivElement>('[data-slot="scroll-area-viewport"]') ?? null;

  useEffect(() => {
    const vp = getViewport();
    if (!vp) return;
    const onScroll = () => {
      const distance = vp.scrollHeight - vp.scrollTop - vp.clientHeight;
      const next = distance < BOTTOM_THRESHOLD;
      atBottomRef.current = next;
      setAtBottom(next);
    };
    onScroll();
    vp.addEventListener("scroll", onScroll, { passive: true });

    // Re-evaluate atBottom when content height changes (e.g. tool chips
    // expand/collapse mutate scrollHeight without firing a scroll event).
    // Also auto-scroll when pinned so expanding bubbles are not clipped by
    // the chat input box.
    const ro = new ResizeObserver(() => {
      onScroll();
      if (atBottomRef.current) vp.scrollTo({ top: vp.scrollHeight, behavior: "auto" });
    });
    const content = vp.firstElementChild;
    if (content) ro.observe(content);

    return () => {
      vp.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    const vp = getViewport();
    if (!vp) return;
    vp.scrollTo({ top: vp.scrollHeight, behavior });
  };

  // When the session changes (first message ID changes, including initial
  // mount), reset atBottom and scroll to bottom unconditionally. This fixes
  // two bugs: (1) the "Mới nhất" button appearing on load even when the user
  // hasn't scrolled up, and (2) not auto-scrolling when switching sessions.
  const sessionKeyRef = useRef<string | null>(null);
  const sessionKey = sessionId ?? "";
  useEffect(() => {
    if (sessionKey === sessionKeyRef.current) return;
    sessionKeyRef.current = sessionKey;
    atBottomRef.current = true;
    setAtBottom(true);
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [sessionKey]);

  // Auto-follow the stream: scroll to bottom whenever messages mutate
  // (new message OR streaming token appended to the last one), but only if
  // the user is already pinned to the bottom — otherwise we'd yank them
  // away from earlier content they're reading. Use "auto" (instant) so
  // tokens don't trigger a smooth-scroll backlog during fast streams.
  const last = messages[messages.length - 1];
  const lastContentLen = last?.content?.length ?? 0;
  const lastThinkingLen = last?.thinkingBlocks?.reduce((n, t) => n + t.length, 0) ?? 0;
  useEffect(() => {
    if (!atBottomRef.current) return;
    scrollToBottom("auto");
  }, [messages.length, lastContentLen, lastThinkingLen, last?.isStreaming]);

  if (messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="max-w-sm space-y-3 text-center">
          <div className="bg-primary/10 text-primary mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold">
            ✦
          </div>
          <p className="text-base font-medium">Hỏi em gì cũng được về UA của anh.</p>
          <p className="text-muted-foreground text-sm">
            Em phân tích campaign performance, gợi ý optimize, hoặc tạo/sửa campaign trực tiếp trong
            chat.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative flex-1 min-h-0 min-w-0 overflow-hidden">
      <ScrollArea className="h-full min-w-0">
        <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-3 px-3 pb-8 pt-3 sm:px-4">
          {messages.map((msg, idx) => (
            <div key={idx} className="min-w-0">
              {msg.role === "assistant" ? (
                <AssistantBubble
                  msg={msg}
                  onRetry={onRetry}
                  activeAgentId={scope.activeAgentId}
                  onClearAgent={clearAgent}
                />
              ) : (
                <UserBubble content={msg.content} createdAt={msg.createdAt} />
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
      {!atBottom ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-4 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 shadow-md"
          aria-label="Cuộn xuống tin nhắn mới nhất"
        >
          <ArrowDownIcon className="h-4 w-4" />
          <span className="text-xs font-medium">Mới nhất</span>
        </Button>
      ) : null}
    </div>
  );
}
