"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownIcon, Loader2Icon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

import { markdownComponents } from "./chat-markdown";
import ChatResultFooter from "./ChatResultFooter";
import ChatSubAgents from "./ChatSubAgents";
import ChatThinkingBlock from "./ChatThinkingBlock";
import ChatToolCalls from "./ChatToolCalls";
import { EnforcementBadge } from "./preview/shared/EnforcementBadge";
import { ErrorCard } from "./preview/shared/ErrorCard";
import { QueueRefLink } from "./QueueRefLink";
import type { ChatMessage } from "./chat-types";
import { useAgentScope } from "./lib/use-agent-scope";
import { getAgentById } from "./lib/agent-catalog";

interface ChatMessagesProps {
  messages: ChatMessage[];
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

export default function ChatMessages({ messages, onRetry }: ChatMessagesProps) {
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
    return () => vp.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    const vp = getViewport();
    if (!vp) return;
    vp.scrollTo({ top: vp.scrollHeight, behavior });
  };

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
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-muted-foreground text-center text-base">Ask me anything about your UA performance...</p>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative min-h-0 flex-1">
      <ScrollArea className="h-full p-3">
      <div className="flex flex-col gap-3">
        {messages.map((msg, idx) => (
          <div key={idx}>
            {msg.role === "assistant" && (
              <>
                {SHOW_THINKING_IN_CHAT && msg.thinkingBlocks && msg.thinkingBlocks.length > 0 && (
                  <ChatThinkingBlock blocks={msg.thinkingBlocks} isStreaming={msg.isStreaming} />
                )}
                {SHOW_TOOL_CALLS_IN_CHAT && msg.toolCalls && msg.toolCalls.length > 0 && (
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
                    ? "bg-primary text-primary-foreground whitespace-pre-line"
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
                ) : msg.isStreaming && msg.analysisStatus === "thinking" && !msg.thinkingBlocks?.length ? (
                  <ThinkingIndicator />
                ) : (
                  msg.isStreaming && <Loader2Icon className="text-muted-foreground h-3 w-3 animate-spin" />
                )}
                {msg.role === "assistant" && msg.enforcementBadge && (
                  <EnforcementBadge badge={msg.enforcementBadge} />
                )}
                {msg.role === "assistant" && msg.metadata?.queue_ref && (
                  <QueueRefLink queueRef={msg.metadata.queue_ref} />
                )}
                {msg.role === "assistant" && msg.resultMeta && <ChatResultFooter meta={msg.resultMeta} />}
                {msg.role === "assistant"
                  && msg.respondedByAgentId
                  && msg.respondedByAgentId !== scope.activeAgentId && (
                  <div className="mt-1.5 text-xs italic text-muted-foreground">
                    Trả lời bởi {getAgentById(msg.respondedByAgentId)?.displayName ?? msg.respondedByAgentId}
                  </div>
                )}
                {msg.role === "assistant"
                  && msg.errorMeta?.code === "UNKNOWN_AGENT" && (
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      className="text-xs underline text-primary hover:text-primary/80"
                      onClick={clearAgent}
                    >
                      Chuyển sang Generalist
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      </ScrollArea>
      {!atBottom ? (
        <Button
          type="button"
          size="sm"
          onClick={() => scrollToBottom("smooth")}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 gap-1 rounded-full px-3 shadow-md"
          aria-label="Cuộn xuống tin nhắn mới nhất"
        >
          <ArrowDownIcon className="h-4 w-4" />
          Mới nhất
        </Button>
      ) : null}
    </div>
  );
}
