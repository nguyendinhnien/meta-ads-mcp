"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ChatHintsData } from "./types/agent-capabilities";

export type TriggerState = {
  type: "/" | "@";
  startPos: number;
  query: string;
} | null;

type DropdownItem = {
  category: string;
  prefix: string;
  name: string;
  description: string;
};

interface ChatHintsDropdownProps {
  hints: ChatHintsData;
  trigger: TriggerState;
  highlightIndex: number;
  onSelect: (text: string) => void;
}

export default function ChatHintsDropdown({
  hints,
  trigger,
  highlightIndex,
  onSelect,
}: ChatHintsDropdownProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo((): DropdownItem[] => {
    if (!trigger) return [];
    const q = trigger.query.toLowerCase();
    const items: DropdownItem[] = [];

    if (trigger.type === "/") {
      for (const c of hints.commands) {
        if (c.name.toLowerCase().includes(q)) {
          items.push({
            category: "Commands",
            prefix: "/",
            name: c.name,
            description: c.description,
          });
        }
      }
      for (const s of hints.skills) {
        if (s.name.toLowerCase().includes(q)) {
          items.push({
            category: "Skills",
            prefix: "/",
            name: s.name,
            description: s.description,
          });
        }
      }
    }

    if (trigger.type === "@") {
      for (const a of hints.agents) {
        if (a.name.toLowerCase().includes(q)) {
          items.push({
            category: "Agents",
            prefix: "@",
            name: a.name,
            description: a.description,
          });
        }
      }
    }

    return items;
  }, [trigger, hints]);

  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector("[data-highlighted]");
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [highlightIndex]);

  if (!trigger || filteredItems.length === 0) {
    if (trigger) {
      return (
        <div className="border-border bg-popover absolute bottom-full left-0 right-0 mb-1 rounded-lg border shadow-lg">
          <div className="text-muted-foreground px-3 py-2 text-xs">
            No matches
          </div>
        </div>
      );
    }
    return null;
  }

  let lastCategory = "";

  return (
    <div
      ref={listRef}
      className="border-border bg-popover absolute bottom-full left-0 right-0 mb-1 max-h-48 overflow-y-auto rounded-lg border shadow-lg"
    >
      {filteredItems.map((item, idx) => {
        const showHeader = item.category !== lastCategory;
        lastCategory = item.category;

        return (
          <div key={`${item.prefix}${item.name}`}>
            {showHeader && (
              <div className="text-muted-foreground border-border border-b px-3 py-1 text-[9px] font-semibold uppercase tracking-wider">
                {item.category}
              </div>
            )}
            <button
              type="button"
              data-highlighted={idx === highlightIndex ? "" : undefined}
              onClick={() => onSelect(`${item.prefix}${item.name} `)}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                idx === highlightIndex
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-muted"
              }`}
            >
              <span className="font-mono font-medium">
                {item.prefix}
                {item.name}
              </span>
              <span className="text-muted-foreground truncate text-[10px]">
                {item.description}
              </span>
            </button>
          </div>
        );
      })}
      <div className="text-muted-foreground/60 border-border border-t px-3 py-1 text-[9px]">
        ↑↓ navigate · Enter select · Esc dismiss
      </div>
    </div>
  );
}

/** Count total filtered items for keyboard navigation bounds. */
export function countFilteredItems(
  hints: ChatHintsData,
  trigger: TriggerState,
): number {
  if (!trigger) return 0;
  const q = trigger.query.toLowerCase();
  let count = 0;

  if (trigger.type === "/") {
    count += hints.commands.filter((c) =>
      c.name.toLowerCase().includes(q),
    ).length;
    count += hints.skills.filter((s) =>
      s.name.toLowerCase().includes(q),
    ).length;
  }

  if (trigger.type === "@") {
    count += hints.agents.filter((a) =>
      a.name.toLowerCase().includes(q),
    ).length;
  }

  return count;
}
