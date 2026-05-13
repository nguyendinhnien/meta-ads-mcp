"use client";

import { useState } from "react";

import { CheckIcon, ChevronRightIcon, CopyIcon, Loader2Icon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import type { ToolCall } from "./chat-types";

interface ToolCallsProps {
  toolCalls: ToolCall[];
  isStreaming?: boolean;
}

// Cap the on-screen JSON to a tall-but-bounded box. Tool inputs/results
// occasionally reach 5–50 KB (nested adset arrays, full preview bundles);
// rendering that inline used to push the chat input out of the viewport.
// Expanded mode still scrolls internally — the bubble stays a sane size.
function TruncatedText({ text, limit = 120 }: { text: string; limit?: number }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const tooLong = text.length > limit;
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  if (!tooLong) return <span>{text}</span>;
  return (
    <span>
      {expanded ? (
        <span className="block max-h-60 overflow-auto whitespace-pre-wrap pr-1">
          {text}
        </span>
      ) : (
        <>{text.slice(0, limit)}...</>
      )}
      <span className="ml-1 inline-flex items-center gap-2">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="text-primary text-[10px] underline"
        >
          {expanded ? "less" : "more"}
        </button>
        <button
          type="button"
          onClick={handleCopy}
          title="Copy"
          className="text-muted-foreground hover:text-foreground"
        >
          {copied ? <CheckIcon className="h-2.5 w-2.5" /> : <CopyIcon className="h-2.5 w-2.5" />}
        </button>
      </span>
    </span>
  );
}

export default function ChatToolCalls({ toolCalls, isStreaming }: ToolCallsProps) {
  const [open, setOpen] = useState(false);
  const count = toolCalls.length;
  const allDone = toolCalls.every((a) => a.isRunning);
  const lastRunning = !allDone ? toolCalls.findLast((a) => a.isRunning) : null;

  if (count === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mb-1 overflow-hidden">
      <CollapsibleTrigger className="border-border bg-muted/50 text-muted-foreground hover:bg-muted flex w-full cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors">
        <ChevronRightIcon className={`h-3 w-3 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
        {lastRunning ? (
          <>
            <Loader2Icon className="h-3 w-3 shrink-0 animate-spin text-amber-500" />
            <span className="text-amber-600 dark:text-amber-400">Running {lastRunning?.name}...</span>
          </>
        ) : (
          <span className="text-emerald-600 dark:text-emerald-400">
            {count} tool call{count !== 1 ? "s" : ""} completed
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-1 flex flex-col gap-1 pl-2 overflow-hidden min-w-0">
          {toolCalls.map((tool, idx) => (
            <div key={idx} className="text-muted-foreground rounded px-2 py-0.5 text-[10px]">
              <div className="flex items-center gap-1.5">
                {tool.isRunning ? (
                  <Loader2Icon className="h-2.5 w-2.5 shrink-0 animate-spin text-amber-500" />
                ) : (
                  <span className="text-emerald-500">✓</span>
                )}
                <span className="font-medium">{tool.name}</span>
              </div>
              {tool.input && (
                <div className="bg-muted mt-0.5 ml-4 rounded p-1 font-mono overflow-x-auto break-all max-w-full text-[10px]">
                  <TruncatedText text={JSON.stringify(tool.input)} limit={120} />
                </div>
              )}
              {tool.result && (
                <div className="bg-muted mt-0.5 ml-4 rounded p-1 font-mono overflow-x-auto break-all max-w-full text-[10px]">
                  <TruncatedText text={tool.result} />
                </div>
              )}
            </div>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
