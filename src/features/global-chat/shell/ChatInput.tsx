"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { SendHorizonalIcon, SquareIcon, SlashIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { ModelSettingsDropdown } from "./ModelSettingsDropdown";
import { parseSlashInput, type SlashCommand } from "../lib/slash-commands";
import { getQuickAction } from "../lib/quick-actions";

export type ChatInputHandle = {
  prefill: (template: string, cursorAt?: string) => void;
  focus: () => void;
};

interface Props {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  onNewChat: () => void;
  onClearSession: () => void;
  onOpenHelp: () => void;
  lastUserMessage: string;
}

export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput(
  { isStreaming, onSend, onStop, onNewChat, onClearSession, onOpenHelp, lastUserMessage }, ref,
) {
  const [input, setInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Auto-grow the textarea up to 4 lines, then scroll internally. Resize on
  // every input change (typing, prefill, slash templates) — reset to auto
  // first so the textarea can shrink back when content is deleted.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    const cs = getComputedStyle(ta);
    const lineHeight = parseFloat(cs.lineHeight) || 20;
    const paddingY =
      (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const maxH = lineHeight * 6 + paddingY;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, maxH)}px`;
  }, [input]);

  useImperativeHandle(ref, () => ({
    prefill: (template, cursorAt) => {
      setInput(template);
      requestAnimationFrame(() => {
        const ta = taRef.current;
        if (!ta) return;
        ta.focus();
        if (cursorAt) {
          const start = template.indexOf(cursorAt);
          if (start !== -1) ta.setSelectionRange(start, start + cursorAt.length);
        }
      });
    },
    focus: () => taRef.current?.focus(),
  }), []);

  const slashMatch = input.startsWith("/") && !input.includes("\n")
    ? input.split(" ", 1)[0]
    : null;

  const executeSlash = (cmd: SlashCommand) => {
    const parsed = parseSlashInput(input);
    switch (cmd.action) {
      case "new_session":
        setInput("");
        onNewChat();
        break;
      case "prefill": {
        const q = getQuickAction(cmd.templateId);
        if (q) setInput(q.options[0]);
        break;
      }
      case "prefill_with_arg": {
        const q = getQuickAction(cmd.templateId);
        if (!q) break;
        const arg = parsed?.arg ?? "";
        // Templates are bracket-free now; the user's arg (if any) is
        // appended as a continuation of the prompt instead of substituted
        // into a placeholder slot.
        setInput(arg ? `${q.options[0]} — ${arg}` : q.options[0]);
        break;
      }
      case "clear_confirm":
        toast("Clear thread?", {
          action: { label: "Clear", onClick: () => { onClearSession(); setInput(""); } },
        });
        break;
      case "open_help_modal":
        setInput("");
        onOpenHelp();
        break;
    }
  };

  const handleSend = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    onSend(text);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      return;
    }
    if (e.key === "Escape" && isStreaming) {
      e.preventDefault();
      onStop();
      return;
    }
    if (e.key === "ArrowUp" && input === "" && lastUserMessage) {
      e.preventDefault();
      setInput(lastUserMessage);
    }
  };

  const handleSlashTrigger = () => {
    if (!input && !isStreaming) {
      setInput("/");
      requestAnimationFrame(() => taRef.current?.focus());
    }
  };

  return (
    <div className="border-t shrink-0 relative">
      {slashMatch ? (
        <SlashCommandMenu filter={slashMatch} onSelect={executeSlash} />
      ) : null}
      <div className="mx-auto w-full max-w-3xl px-4 py-3">
        <div className="rounded-xl border bg-background shadow-sm">
          <Textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isStreaming ? "Đang xử lý... (Esc để dừng)" : "Hỏi em về UA campaign... (/ để xem commands)"}
            disabled={isStreaming}
            className="min-h-20 resize-none border-0 shadow-none rounded-t-xl px-4 py-3 text-base overflow-y-auto focus-visible:ring-0"
            rows={3}
          />
          <div className="flex items-center justify-between border-t px-3 py-2">
            <div className="flex items-center gap-1">
              <ModelSettingsDropdown />
              <button
                type="button"
                onClick={handleSlashTrigger}
                disabled={isStreaming}
                aria-label="Slash commands"
                className="inline-flex items-center justify-center rounded-full border border-border bg-muted p-1.5 text-muted-foreground transition-colors hover:bg-muted/70 disabled:opacity-40"
              >
                <SlashIcon className="size-3.5" />
              </button>
            </div>
            {isStreaming ? (
              <Button size="icon" variant="destructive" onClick={onStop} aria-label="Stop" className="h-8 w-8">
                <SquareIcon className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!input.trim()}
                aria-label="Send"
                className="h-8 w-8"
              >
                <SendHorizonalIcon className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
