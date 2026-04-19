"use client";

import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, TargetIcon, AlertTriangleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentIntent } from "../../global-chat-contract";
import type { ToolCall } from "../../chat-types";

export type AgentContext = {
  tools?: ToolCall[];
  thinkingBlocks?: string[];
};

interface Props {
  intent?: AgentIntent;
  context?: AgentContext;
}

type Section = "assumptions" | "tools" | "thinking" | null;

export function AgentContextCard({ intent, context }: Props) {
  const [expanded, setExpanded] = useState<Section>(null);
  const assumptions = intent?.assumptions ?? [];
  const tools = context?.tools ?? [];
  const thinkings = context?.thinkingBlocks ?? [];
  const ambiguities = intent?.ambiguities ?? [];
  const headline = intent?.summary ?? "Agent context";

  const toggle = (s: Section) => setExpanded((prev) => (prev === s ? null : s));

  return (
    <div className="rounded-md border bg-muted/30 text-xs">
      <div className="flex items-start gap-2 p-2">
        <TargetIcon className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <div className={cn("truncate", intent ? "font-medium" : "font-medium text-muted-foreground")} title={headline}>
            {headline}
          </div>
        </div>
        {intent ? (
          <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
            {intent.source}
          </Badge>
        ) : null}
      </div>

      {assumptions.length + tools.length + thinkings.length + ambiguities.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1 border-t px-2 py-1.5">
          {assumptions.length > 0 ? (
            <Chip
              active={expanded === "assumptions"}
              onClick={() => toggle("assumptions")}
              label={`${assumptions.length} assumption${assumptions.length === 1 ? "" : "s"}`}
            />
          ) : null}
          {tools.length > 0 ? (
            <Chip
              active={expanded === "tools"}
              onClick={() => toggle("tools")}
              label={`↗ ${tools.length} tool${tools.length === 1 ? "" : "s"}`}
            />
          ) : null}
          {thinkings.length > 0 ? (
            <Chip
              active={expanded === "thinking"}
              onClick={() => toggle("thinking")}
              label={`💭 ${thinkings.length} thinking`}
            />
          ) : null}
          {ambiguities.length > 0 ? (
            <span className="inline-flex items-center gap-1 rounded border border-yellow-500/40 bg-yellow-500/10 px-1.5 py-0.5 text-[10px] text-yellow-800">
              <AlertTriangleIcon className="h-3 w-3" />
              {ambiguities.length} decision pending
            </span>
          ) : null}
        </div>
      ) : null}

      {expanded === "assumptions" ? (
        <ul className="border-t px-3 py-2 space-y-0.5 text-muted-foreground">
          {assumptions.map((a, i) => (
            <li key={i} className="list-disc list-inside">{a}</li>
          ))}
        </ul>
      ) : null}

      {expanded === "tools" ? (
        <ul className="border-t px-3 py-2 space-y-1 text-muted-foreground">
          {tools.map((t, i) => (
            <li key={`${t.name}-${i}`} className="flex items-start gap-1.5">
              <code className="font-mono text-[10px] text-foreground">{t.name}</code>
              {t.isRunning ? <span className="text-[10px]">· running</span> : null}
              {t.result ? (
                <span className="truncate text-[10px]" title={t.result}>
                  → {t.result.slice(0, 80)}{t.result.length > 80 ? "…" : ""}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {expanded === "thinking" ? (
        <ul className="border-t px-3 py-2 space-y-1 text-muted-foreground">
          {thinkings.map((t, i) => (
            <li key={i} className="text-[11px] leading-tight whitespace-pre-wrap">
              {t.length > 240 ? `${t.slice(0, 240)}…` : t}
            </li>
          ))}
        </ul>
      ) : null}

      {intent?.last_updated_at ? (
        <div className="border-t px-2 py-1 text-[10px] text-muted-foreground">
          last updated: {intent.last_updated_at}
        </div>
      ) : null}
    </div>
  );
}

function Chip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  const ChevronIcon = active ? ChevronDownIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] transition-colors",
        active ? "border-primary bg-primary/10 text-foreground" : "border-transparent bg-background/60 hover:border-primary/40 text-muted-foreground",
      )}
    >
      <ChevronIcon className="h-3 w-3" />
      {label}
    </button>
  );
}
