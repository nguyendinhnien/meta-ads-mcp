"use client";

import { useCallback, useRef, useState } from "react";

import { SendIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

const SUGGESTIONS = ["Why is CPD rising?", "Best performing geo?", "Scale recommendations", "Budget optimization tips"];

interface AgentChatInputProps {
  onSend: (text: string) => void;
  disabled: boolean;
  hasMessages: boolean;
}

export default function AgentChatInput({ onSend, disabled, hasMessages }: AgentChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, []);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-border border-t">
      {/* Suggestion chips — only shown when conversation is empty */}
      {!hasMessages && (
        <div className="flex flex-wrap gap-1 px-3 pt-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setValue(s);
                textareaRef.current?.focus();
              }}
              className="bg-muted border-border text-muted-foreground hover:text-foreground rounded-full border px-2.5 py-1 text-xs transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="flex items-end gap-2 p-3">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            resizeTextarea();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Ask about campaigns, ROAS, spend..."
          rows={1}
          disabled={disabled}
          className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex-1 resize-none rounded-md border bg-transparent px-3 py-2 text-sm leading-relaxed shadow-xs outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ maxHeight: 96 }}
        />
        <Button size="sm" onClick={handleSend} disabled={!value.trim() || disabled} className="h-8 w-8 shrink-0 px-0">
          <SendIcon className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
