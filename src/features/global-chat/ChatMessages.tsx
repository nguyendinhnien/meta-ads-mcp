"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { AgentId } from "@/lib/types/agent-objects";
import { ArrowDownIcon, CheckIcon, CopyIcon, ExternalLinkIcon, Loader2Icon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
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

// Pool of "đang phân tích" reassurance lines shown inside the empty
// assistant bubble between the BE `presence` event and the first content /
// thinking / tool chunk. Mirrors Claude Code's cycling-variants UX so the
// wait feels alive rather than a static spinner. Kept intentionally
// neutral — no claims about specific UA actions (dashboards, audiences,
// budgets) because we don't actually know what the agent is doing during
// reasoning warmup; mismatched copy would feel worse than no copy.
const THINKING_VARIANTS = [
  "💭 Em đang suy nghĩ…",
  "🤔 Em đang phân tích…",
  "🧠 Em đang ngẫm…",
  "✨ Để em xem…",
  "Em đang xử lý…",
  "Em đang tính toán…",
  "Em đang cân nhắc…",
  "Em đang tổng hợp…",
  "Em đang chuẩn bị…",
  "Đợi em chút nhé…",
  "Em đang xem qua…",
  "Một chút thôi nhé…",
];
const THINKING_ROTATE_MS = 2500;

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

function ThinkingIndicator() {
  const [variantIdx, setVariantIdx] = useState(
    () => Math.floor(Math.random() * THINKING_VARIANTS.length),
  );
  useEffect(() => {
    const id = setInterval(() => {
      setVariantIdx((prev) => {
        // Always advance to a different index so the user sees real motion.
        const offset = 1 + Math.floor(Math.random() * (THINKING_VARIANTS.length - 1));
        return (prev + offset) % THINKING_VARIANTS.length;
      });
    }, THINKING_ROTATE_MS);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="text-muted-foreground italic text-xs animate-pulse">
      {THINKING_VARIANTS[variantIdx]}
    </span>
  );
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
    <div className="group/msg flex items-start gap-2">
      <div className="bg-primary text-primary-foreground flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold">
        ✦
      </div>
      <div className="flex min-w-0 max-w-[92%] flex-col gap-1">
        <ChatActionsStrip
          thinkingBlocks={SHOW_THINKING_IN_CHAT ? msg.thinkingBlocks : undefined}
          toolCalls={SHOW_TOOL_CALLS_IN_CHAT ? msg.toolCalls : undefined}
          isStreaming={msg.isStreaming}
          resultMeta={msg.resultMeta}
        />
        {msg.subAgents && msg.subAgents.length > 0 && <ChatSubAgents subAgents={msg.subAgents} />}
        <div
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm leading-relaxed text-foreground"
          aria-live={msg.isStreaming ? "polite" : undefined}
          aria-busy={msg.isStreaming || undefined}
        >
          {msg.content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {msg.content}
            </ReactMarkdown>
          ) : msg.errorMeta ? null : msg.isStreaming && msg.analysisStatus === "thinking" && !msg.thinkingBlocks?.length ? (
            <ThinkingIndicator />
          ) : (
            msg.isStreaming && <Loader2Icon className="text-muted-foreground h-3 w-3 animate-spin" />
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
              className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline w-fit"
            >
              <ExternalLinkIcon className="h-3 w-3" />
              Mở trong Campaign Manage
            </a>
          )}
          {msg.respondedByAgentId && msg.respondedByAgentId !== activeAgentId && (
            <div className="mt-1.5 text-xs italic text-muted-foreground">
              Trả lời bởi {getAgentById(msg.respondedByAgentId)?.displayName ?? msg.respondedByAgentId}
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
        {!msg.isStreaming && (
          <div className="flex gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100">
            <CopyButton text={msg.content} />
            <FeedbackButtons />
          </div>
        )}
      </div>
    </div>
  );
});

const UserBubble = memo(function UserBubble({ content }: { content: string }) {
  return (
    <div className="group/msg flex justify-end">
      <div className="flex flex-col items-end gap-0.5 w-fit max-w-[96%]">
        <div className="rounded-lg px-3 py-2 text-sm leading-relaxed bg-primary text-primary-foreground whitespace-pre-line break-words">
          {content}
        </div>
        <div className="flex gap-0.5 opacity-0 transition-opacity group-hover/msg:opacity-100">
          <CopyButton text={content} />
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
            Em phân tích campaign performance, gợi ý optimize, hoặc tạo/sửa campaign trực tiếp trong chat.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative min-h-0 flex-1">
      <ScrollArea className="h-full p-3">
      <div className="flex flex-col gap-3 pb-6">
        {messages.map((msg, idx) => (
          <div key={idx}>
            {msg.role === "assistant" ? (
              <AssistantBubble
                msg={msg}
                onRetry={onRetry}
                activeAgentId={scope.activeAgentId}
                onClearAgent={clearAgent}
              />
            ) : (
              <UserBubble content={msg.content} />
            )}
          </div>
        ))}
      </div>
      </ScrollArea>
      {!atBottom ? (
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 h-8 w-8 rounded-full shadow-md"
          aria-label="Cuộn xuống tin nhắn mới nhất"
        >
          <ArrowDownIcon className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}
