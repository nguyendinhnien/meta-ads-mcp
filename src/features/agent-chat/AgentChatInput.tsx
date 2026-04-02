"use client";

import { useCallback, useRef, useState } from "react";

import { SendIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import ChatHintsDropdown, {
  countFilteredItems,
} from "./chat-hints-dropdown";
import ChatHintsPanel from "./chat-hints-panel";
import type { TriggerState } from "./chat-hints-dropdown";
import type { ChatHintsData } from "./types/agent-capabilities";

const SUGGESTIONS = [
  "Why is CPD rising?",
  "Best performing geo?",
  "Scale recommendations",
  "Budget optimization tips",
];

interface AgentChatInputProps {
  onSend: (text: string) => void;
  disabled: boolean;
  hasMessages: boolean;
  hints: ChatHintsData;
}

export default function AgentChatInput({
  onSend,
  disabled,
  hasMessages,
  hints,
}: AgentChatInputProps) {
  const [value, setValue] = useState("");
  const [trigger, setTrigger] = useState<TriggerState>(null);
  const [highlightIndex, setHighlightIndex] = useState(0);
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
    setTrigger(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  /** Insert text into textarea, replacing from startPos if in trigger mode. */
  const insertText = useCallback(
    (text: string, fromTrigger?: TriggerState) => {
      if (fromTrigger) {
        const before = value.slice(0, fromTrigger.startPos);
        const newValue = before + text;
        setValue(newValue);
        setTrigger(null);
        setHighlightIndex(0);
        requestAnimationFrame(() => {
          const el = textareaRef.current;
          if (el) {
            el.focus();
            el.selectionStart = newValue.length;
            el.selectionEnd = newValue.length;
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
          }
        });
      } else {
        const newValue = value + text;
        setValue(newValue);
        requestAnimationFrame(() => {
          const el = textareaRef.current;
          if (el) {
            el.focus();
            el.selectionStart = newValue.length;
            el.selectionEnd = newValue.length;
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
          }
        });
      }
    },
    [value],
  );

  const handleDropdownSelect = useCallback(
    (text: string) => {
      insertText(text, trigger);
    },
    [insertText, trigger],
  );

  const handlePanelInsert = useCallback(
    (text: string) => {
      insertText(text);
    },
    [insertText],
  );

  const detectTrigger = useCallback(
    (newValue: string, cursorPos: number) => {
      for (let i = cursorPos - 1; i >= 0; i--) {
        const ch = newValue[i];
        if (ch === " " || ch === "\n") return null;
        if (ch === "/" || ch === "@") {
          if (i === 0 || newValue[i - 1] === " " || newValue[i - 1] === "\n") {
            return {
              type: ch as "/" | "@",
              startPos: i,
              query: newValue.slice(i + 1, cursorPos),
            };
          }
          return null;
        }
      }
      return null;
    },
    [],
  );

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setValue(newValue);
    resizeTextarea();

    const cursorPos = e.target.selectionStart ?? newValue.length;
    const newTrigger = detectTrigger(newValue, cursorPos);
    setTrigger(newTrigger);
    if (newTrigger) {
      setHighlightIndex(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (trigger) {
      const itemCount = countFilteredItems(hints, trigger);

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev < itemCount - 1 ? prev + 1 : 0,
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev > 0 ? prev - 1 : itemCount - 1,
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        if (itemCount > 0) {
          e.preventDefault();
          const selectedText = getSelectedItemText(
            hints,
            trigger,
            highlightIndex,
          );
          if (selectedText) {
            insertText(selectedText, trigger);
          }
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setTrigger(null);
        setHighlightIndex(0);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const dynamicSuggestions = [
    ...hints.agents.slice(0, 2).map((a) => `@${a.name}`),
    ...SUGGESTIONS,
  ];

  return (
    <div>
      <ChatHintsPanel hints={hints} onInsert={handlePanelInsert} />

      <div className="border-border border-t">
        {!hasMessages && (
          <div className="flex flex-wrap gap-1 px-3 pt-2">
            {dynamicSuggestions.map((s) => (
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

        <div className="relative flex items-end gap-2 p-3">
          <ChatHintsDropdown
            hints={hints}
            trigger={trigger}
            highlightIndex={highlightIndex}
            onSelect={handleDropdownSelect}
          />

          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about campaigns, ROAS, spend..."
            rows={1}
            disabled={disabled}
            className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex-1 resize-none rounded-md border bg-transparent px-3 py-2 text-sm leading-relaxed shadow-xs outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ maxHeight: 96 }}
          />
          <Button
            size="sm"
            onClick={handleSend}
            disabled={!value.trim() || disabled}
            className="h-8 w-8 shrink-0 px-0"
          >
            <SendIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Resolves the display text for the highlighted dropdown item.
 * Mirrors the same filter logic in ChatHintsDropdown.
 */
function getSelectedItemText(
  hints: ChatHintsData,
  trigger: TriggerState,
  index: number,
): string | null {
  if (!trigger) return null;
  const q = trigger.query.toLowerCase();
  const items: { prefix: string; name: string }[] = [];

  if (trigger.type === "/") {
    for (const c of hints.commands) {
      if (c.name.toLowerCase().includes(q)) {
        items.push({ prefix: "/", name: c.name });
      }
    }
    for (const s of hints.skills) {
      if (s.name.toLowerCase().includes(q)) {
        items.push({ prefix: "/", name: s.name });
      }
    }
  }

  if (trigger.type === "@") {
    for (const a of hints.agents) {
      if (a.name.toLowerCase().includes(q)) {
        items.push({ prefix: "@", name: a.name });
      }
    }
  }

  const selected = items[index];
  return selected ? `${selected.prefix}${selected.name} ` : null;
}
