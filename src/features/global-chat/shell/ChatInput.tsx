"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { BotIcon, CalendarIcon, FolderIcon, SendHorizonalIcon, SquareIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SlashCommandMenu } from "./SlashCommandMenu";
import { parseSlashInput, type SlashCommand } from "../lib/slash-commands";
import { getQuickAction } from "../lib/quick-actions";
import { useAgentScope } from "../lib/use-agent-scope";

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
  onOpenAgents: () => void;
  onOpenContext: () => void;
  onOpenSchedule: () => void;
  lastUserMessage: string;
}

export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput(
  {
    isStreaming, onSend, onStop, onNewChat, onClearSession, onOpenHelp,
    onOpenAgents, onOpenContext, onOpenSchedule, lastUserMessage,
  }, ref,
) {
  const [input, setInput] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const { scope } = useAgentScope();
  const requiresWorkspace = scope.activeAgentId !== "generalist";
  const blockedByEmptyScope = requiresWorkspace && scope.workspaceCode == null;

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
    const maxH = lineHeight * 4 + paddingY;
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
        if (q) setInput(q.template);
        break;
      }
      case "prefill_with_arg": {
        const q = getQuickAction(cmd.templateId);
        if (!q) break;
        const arg = parsed?.arg ?? "";
        setInput(arg ? q.template.replace(cmd.argAt, arg) : q.template);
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
    if (!text || isStreaming || blockedByEmptyScope) return;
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

  return (
    <div className="border-t p-3 shrink-0 relative">
      {slashMatch ? (
        <SlashCommandMenu filter={slashMatch} onSelect={executeSlash} />
      ) : null}
      <div className="flex items-center gap-2 px-1 pb-2">
        <Button type="button" size="sm" variant="ghost" onClick={onOpenAgents}>
          <BotIcon className="size-3.5 mr-1" /> Agents
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onOpenContext}>
          <FolderIcon className="size-3.5 mr-1" /> Context
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onOpenSchedule}>
          <CalendarIcon className="size-3.5 mr-1" /> Schedule
        </Button>
        {blockedByEmptyScope && (
          <span className="ml-2 text-xs text-muted-foreground">
            Chọn workspace để gửi tin
          </span>
        )}
      </div>
      <div className="flex gap-2 items-end">
        <Textarea
          ref={taRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isStreaming ? "Đang xử lý... (Esc để dừng)" : "Hỏi em về UA campaign... (/ để xem commands)"}
          disabled={isStreaming}
          // Height is driven by the useEffect above; keep resize-none so the
          // user can't fight the auto-grow, and overflow-y-auto so text past
          // the 4-line cap scrolls inside instead of pushing the send button
          // off-screen.
          className="resize-none text-sm overflow-y-auto"
          rows={1}
        />
        {isStreaming ? (
          <Button size="icon" variant="destructive" onClick={onStop} aria-label="Stop" className="shrink-0 h-10 w-10">
            <SquareIcon className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!input.trim() || blockedByEmptyScope}
            aria-label="Send"
            className="shrink-0 h-10 w-10"
          >
            <SendHorizonalIcon className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
});
