"use client";

import { useEffect, useState } from "react";
import {
  BrainIcon,
  CheckIcon,
  ChevronUpIcon,
  FileTextIcon,
  FilePenIcon,
  Loader2Icon,
  SearchIcon,
  WrenchIcon,
  ZapIcon,
} from "lucide-react";

import type { ResultMeta, ToolCall } from "./chat-types";

interface Props {
  thinkingBlocks?: string[];
  toolCalls?: ToolCall[];
  isStreaming?: boolean;
  resultMeta?: ResultMeta;
}

function toolIcon(name: string) {
  if (/^(search|find|list|query)/i.test(name)) return SearchIcon;
  if (/^(write|create|edit|update|save)/i.test(name)) return FilePenIcon;
  if (/^(read|get|fetch|load|view)/i.test(name)) return FileTextIcon;
  return ZapIcon;
}

function toolLabel(name: string) {
  return name.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

function TruncatedText({ text, limit = 200 }: { text: string; limit?: number }) {
  const [exp, setExp] = useState(false);
  if (text.length <= limit)
    return <span className="break-words [overflow-wrap:anywhere]">{text}</span>;
  return (
    <span className="break-words [overflow-wrap:anywhere]">
      {exp ? text : `${text.slice(0, limit)}…`}
      <button
        type="button"
        onClick={() => setExp((v) => !v)}
        className="text-primary ml-1 text-[10px] underline"
      >
        {exp ? "less" : "more"}
      </button>
    </span>
  );
}

function metaLabel(m: ResultMeta): string | null {
  const parts: string[] = [];
  if (m.costUsd != null) parts.push(`$${m.costUsd.toFixed(2)}`);
  if (m.turns != null) parts.push(`${m.turns} turn${m.turns !== 1 ? "s" : ""}`);
  if (m.durationMs != null) parts.push(`${(m.durationMs / 1000).toFixed(1)}s`);
  return parts.length ? parts.join(" · ") : null;
}

export default function ChatActionsStrip({
  thinkingBlocks,
  toolCalls,
  isStreaming,
  resultMeta,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [thinkingOpen, setThinkingOpen] = useState(false);

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!isStreaming) {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      setElapsed(Math.round((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isStreaming]);

  const hasThinking = (thinkingBlocks?.length ?? 0) > 0;
  const hasTools = (toolCalls?.length ?? 0) > 0;
  const meta = resultMeta ? metaLabel(resultMeta) : null;

  // Only render when there are actual actions — cost is hidden until expanded
  if (!hasThinking && !hasTools) return null;

  const activeToolCall = toolCalls?.findLast((t) => t.isRunning) ?? null;
  const totalCount = (hasThinking ? 1 : 0) + (toolCalls?.length ?? 0);
  const stillRunning = !!activeToolCall || (isStreaming && hasThinking && !hasTools);

  if (expanded) {
    return (
      <div className="mb-2 min-w-0 overflow-hidden rounded-lg border bg-card text-xs">
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="flex items-center gap-2 w-full px-3 py-2 text-muted-foreground hover:bg-muted/50 transition-colors"
        >
          <ChevronUpIcon className="size-3.5 shrink-0" />
          <span>Show less</span>
        </button>

        {/* Thinking blocks — header always visible, text collapsed by default */}
        {hasThinking && (
          <div className="mb-1">
            <button
              type="button"
              onClick={() => setThinkingOpen((v) => !v)}
              className="flex w-full min-w-0 items-center gap-2.5 px-3 py-1 text-foreground transition-colors hover:bg-muted/40"
            >
              <span className="inline-flex size-6 items-center justify-center rounded border bg-muted shrink-0">
                <BrainIcon className="size-3.5 text-muted-foreground" />
              </span>
              <span className="flex-1 min-w-0 truncate text-left">
                {stillRunning && !hasTools ? "Đang suy nghĩ…" : "Thought for a few seconds"}
                {isStreaming && stillRunning && !hasTools && elapsed > 0 && ` (${elapsed}s)`}
              </span>
              {stillRunning && !hasTools ? (
                <Loader2Icon className="size-3.5 text-muted-foreground shrink-0 animate-spin" />
              ) : (
                <CheckIcon className="size-3.5 text-muted-foreground shrink-0" />
              )}
            </button>
            {thinkingOpen &&
              thinkingBlocks!.map((text, i) => (
                <p
                  key={i}
                  className="text-muted-foreground mx-3 mb-1 border-l-2 border-border pl-3 text-[11px] italic leading-relaxed break-words [overflow-wrap:anywhere]"
                >
                  {text}
                </p>
              ))}
          </div>
        )}

        {/* Tool calls */}
        {toolCalls?.map((tc, i) => {
          const Icon = toolIcon(tc.name);
          return (
            <div key={i} className="mb-1 px-3">
              <div className="flex min-w-0 items-center gap-2.5 py-1 text-foreground">
                <span className="inline-flex size-6 items-center justify-center rounded border bg-muted shrink-0">
                  <Icon className="size-3.5 text-muted-foreground" />
                </span>
                <span className="flex-1 truncate font-medium">
                  {toolLabel(tc.name)}
                  {tc.isRunning && isStreaming && elapsed > 0 && ` (${elapsed}s)`}
                </span>
                {tc.isRunning ? (
                  <Loader2Icon className="size-3.5 text-muted-foreground shrink-0 animate-spin" />
                ) : (
                  <CheckIcon className="size-3.5 text-muted-foreground shrink-0" />
                )}
              </div>
              {tc.input && (
                <div className="text-muted-foreground ml-8 mt-0.5 max-w-full overflow-x-auto break-all rounded bg-muted p-1.5 font-mono text-[10px]">
                  <TruncatedText text={JSON.stringify(tc.input)} limit={120} />
                </div>
              )}
              {tc.result && (
                <div className="text-muted-foreground ml-8 mt-0.5 max-w-full overflow-x-auto break-all rounded bg-muted p-1.5 font-mono text-[10px]">
                  <TruncatedText text={tc.result} />
                </div>
              )}
            </div>
          );
        })}

        {/* Cost chip in expanded footer */}
        {meta && <div className="border-t px-3 py-2 text-[10px] text-muted-foreground">{meta}</div>}
      </div>
    );
  }

  // Collapsed: 2 icon chips max (thinking + tools) — cost only shown when expanded
  return (
    <button
      type="button"
      onClick={() => setExpanded(true)}
      className="group mb-2 flex w-full min-w-0 items-center gap-1.5 text-left"
      aria-label={`${totalCount} actions — click to expand`}
    >
      {hasThinking && (
        <span className="inline-flex size-5 items-center justify-center rounded border bg-muted group-hover:bg-muted/70 transition-colors shrink-0">
          <BrainIcon className="size-3 text-muted-foreground" />
        </span>
      )}
      {hasTools && (
        <span className="inline-flex size-5 items-center justify-center rounded border bg-muted group-hover:bg-muted/70 transition-colors shrink-0">
          <WrenchIcon className="size-3 text-muted-foreground" />
        </span>
      )}
      <span className="text-muted-foreground ml-0.5 min-w-0 truncate text-xs">
        {activeToolCall
          ? `${toolLabel(activeToolCall.name)}…`
          : stillRunning
            ? "Đang suy nghĩ…"
            : `${totalCount} action${totalCount !== 1 ? "s" : ""}`}
        {isStreaming && elapsed > 0 && ` (${elapsed}s)`}
      </span>
    </button>
  );
}
