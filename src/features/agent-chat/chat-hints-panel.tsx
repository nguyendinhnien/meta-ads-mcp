"use client";

import { useMemo, useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import type { ChatHintsData } from "./types/agent-capabilities";

type Tab = "agents" | "commands" | "skills" | "mcp";

interface ChatHintsPanelProps {
  hints: ChatHintsData;
  onInsert: (text: string) => void;
}

const TAB_CONFIG: { key: Tab; label: string; prefix: string }[] = [
  { key: "agents", label: "Agents", prefix: "@" },
  { key: "commands", label: "Commands", prefix: "/" },
  { key: "skills", label: "Skills", prefix: "/" },
  { key: "mcp", label: "MCP", prefix: "" },
];

export default function ChatHintsPanel({
  hints,
  onInsert,
}: ChatHintsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("agents");

  const totalItems =
    hints.agents.length +
    hints.commands.length +
    hints.skills.length +
    hints.mcpServers.length;

  const tabCounts: Record<Tab, number> = useMemo(
    () => ({
      agents: hints.agents.length,
      commands: hints.commands.length,
      skills: hints.skills.length,
      mcp: hints.mcpServers.length,
    }),
    [hints],
  );

  if (hints.isLoading || totalItems === 0) return null;

  const chipColorClass: Record<Tab, string> = {
    agents: "border-green-700/50 text-green-400 hover:bg-green-900/30",
    commands: "border-blue-700/50 text-blue-400 hover:bg-blue-900/30",
    skills: "border-purple-700/50 text-purple-400 hover:bg-purple-900/30",
    mcp: "border-border text-muted-foreground hover:bg-muted",
  };

  const renderChips = () => {
    const cfg = TAB_CONFIG.find((t) => t.key === activeTab)!;
    let items: { name: string; prefix: string }[] = [];

    switch (activeTab) {
      case "agents":
        items = hints.agents.map((a) => ({ name: a.name, prefix: "@" }));
        break;
      case "commands":
        items = hints.commands.map((c) => ({ name: c.name, prefix: "/" }));
        break;
      case "skills":
        items = hints.skills.map((s) => ({ name: s.name, prefix: "/" }));
        break;
      case "mcp":
        items = hints.mcpServers.map((m) => ({ name: m.name, prefix: "" }));
        break;
    }

    if (items.length === 0) {
      return (
        <span className="text-muted-foreground px-2 py-1 text-[10px]">
          No {cfg.label.toLowerCase()} found
        </span>
      );
    }

    return items.map((item) => (
      <button
        key={item.name}
        type="button"
        onClick={() =>
          onInsert(
            item.prefix ? `${item.prefix}${item.name} ` : `${item.name} `,
          )
        }
        className={`rounded-md border px-2 py-0.5 text-[10px] transition-colors ${chipColorClass[activeTab]}`}
      >
        {item.prefix}
        {item.name}
      </button>
    ));
  };

  return (
    <div className="border-border border-t">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="hover:bg-muted/50 flex w-full items-center gap-1 px-3 py-1.5 transition-colors"
      >
        {isOpen ? (
          <ChevronDownIcon className="text-muted-foreground size-3" />
        ) : (
          <ChevronRightIcon className="text-muted-foreground size-3" />
        )}
        <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wide">
          Available Resources
        </span>
        {!isOpen && (
          <span className="text-muted-foreground/60 ml-auto text-[10px]">
            {totalItems} items
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="border-border flex border-t text-[10px]">
            {TAB_CONFIG.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-2.5 py-1 transition-colors ${
                  activeTab === tab.key
                    ? "border-primary text-foreground border-b-2 font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label} ({tabCounts[tab.key]})
              </button>
            ))}
          </div>

          <div className="flex max-h-20 flex-wrap gap-1 overflow-y-auto px-3 py-2">
            {renderChips()}
          </div>
        </>
      )}
    </div>
  );
}
