"use client";

import { useState } from "react";

import { BrainIcon, ChevronRightIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface ThinkingBlockProps {
  blocks: string[];
  isStreaming?: boolean;
}

export default function ChatThinkingBlock({ blocks, isStreaming }: ThinkingBlockProps) {
  const [open, setOpen] = useState(false);

  if (blocks.length === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mb-1">
      <CollapsibleTrigger className="border-border bg-muted/50 text-muted-foreground hover:bg-muted flex w-full cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors">
        <ChevronRightIcon className={`h-3 w-3 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
        <BrainIcon className="h-3 w-3 shrink-0 text-purple-500" />
        {isStreaming ? (
          <span className="text-purple-600 dark:text-purple-400">Thinking...</span>
        ) : (
          <span className="text-purple-600 dark:text-purple-400">Thought process</span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        {/* Cap height so a 10K+-token thinking block doesn't push the chat
            input below the viewport. Inner scroll keeps the full content
            accessible without dominating the screen. */}
        <div className="mt-1 flex flex-col gap-1 pl-2 max-h-60 overflow-y-auto">
          {blocks.map((text, idx) => (
            <p key={idx} className="text-muted-foreground px-2 py-0.5 text-[11px] leading-relaxed italic whitespace-pre-wrap break-words">
              {text}
            </p>
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
