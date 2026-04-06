"use client";

import { useState } from "react";

import { ChevronRightIcon, Loader2Icon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import type { ToolCall } from "./agent-chat-types";

interface ToolCallsProps {
  toolCalls: ToolCall[];
  isStreaming?: boolean;
}

function TruncatedText({ text, limit = 200 }: { text: string; limit?: number }) {
  const [expanded, setExpanded] = useState(false);
  if (text.length <= limit) return <span>{text}</span>;
  return (
    <span>
      {expanded ? text : `${text.slice(0, limit)}...`}
      <button type="button" onClick={() => setExpanded(!expanded)} className="text-primary ml-1 text-[10px] underline">
        {expanded ? "less" : "more"}
      </button>
    </span>
  );
}

export default function AgentChatToolCalls({ toolCalls, isStreaming }: ToolCallsProps) {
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
