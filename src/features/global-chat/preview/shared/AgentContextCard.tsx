"use client";

import { useMemo, useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, TargetIcon, AlertTriangleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentIntent } from "../../global-chat-contract";
import type { ToolCall } from "../../chat-types";
import type { PrincipleCitation, MemoryCaseCitation } from "@/lib/types/memory-citation";
import type { MemoryRecall } from "@/lib/types/memory-recall";

export type AgentContext = {
  tools?: ToolCall[];
  thinkingBlocks?: string[];
  principles?: PrincipleCitation[];
  cases?: MemoryCaseCitation[];
  memoryRecalls?: MemoryRecall[];
};

interface Props {
  intent?: AgentIntent;
  context?: AgentContext;
}

type Section = "assumptions" | "tools" | "thinking" | "principles" | "cases" | "memoryRecalls" | null;

const THINKING_PREVIEW_CHARS = 120;

// Strip MCP namespace prefix so tool names read as the bare function.
// e.g. "mcp__campaign__chat_first_create_campaign" → "chat_first_create_campaign".
function shortToolName(name: string): string {
  const parts = name.split("__");
  return parts[parts.length - 1] || name;
}

function uniqueBy<T>(arr: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of arr) {
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    unique.push(item);
  }
  return unique;
}

export function AgentContextCard({ intent, context }: Props) {
  const [expanded, setExpanded] = useState<Section>(null);
  const assumptions = intent?.assumptions ?? [];
  const rawTools = context?.tools ?? [];
  const tools = useMemo(() => uniqueBy(rawTools, (t) => shortToolName(t.name)), [rawTools]);
  const thinkings = context?.thinkingBlocks ?? [];
  const ambiguities = intent?.ambiguities ?? [];
  const rawPrinciples = context?.principles ?? [];
  const principles = useMemo(() => uniqueBy(rawPrinciples, (p) => p.principle_id), [rawPrinciples]);
  const rawCases = context?.cases ?? [];
  const cases = useMemo(() => uniqueBy(rawCases, (c) => c.case_id), [rawCases]);
  const rawMemoryRecalls = context?.memoryRecalls ?? [];
  const memoryRecalls = useMemo(
    () => uniqueBy(rawMemoryRecalls, (m) => m.request_id),
    [rawMemoryRecalls],
  );

  const toggle = (s: Section) => setExpanded((prev) => (prev === s ? null : s));
  const hasAnyChip =
    assumptions.length + tools.length + thinkings.length + ambiguities.length
      + principles.length + cases.length + memoryRecalls.length > 0;

  return (
    <div className="rounded-md border bg-muted/30 text-xs">
      <div className="flex items-center gap-2 p-2">
        <TargetIcon className="h-3.5 w-3.5 text-primary shrink-0" />
        <div className="flex-1 min-w-0 font-medium">Context</div>
        {intent ? (
          <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
            {intent.source}
          </Badge>
        ) : null}
      </div>

      {intent?.summary ? (
        <div className="border-t px-2 py-1 text-[11px] text-muted-foreground truncate" title={intent.summary}>
          {intent.summary}
        </div>
      ) : null}

      {hasAnyChip ? (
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
          {principles.length > 0 ? (
            <Chip
              active={expanded === "principles"}
              onClick={() => toggle("principles")}
              label={`📜 ${principles.length} principle${principles.length === 1 ? "" : "s"}`}
            />
          ) : null}
          {cases.length > 0 ? (
            <Chip
              active={expanded === "cases"}
              onClick={() => toggle("cases")}
              label={`🧠 ${cases.length} case${cases.length === 1 ? "" : "s"}`}
            />
          ) : null}
          {memoryRecalls.length > 0 ? (
            <Chip
              active={expanded === "memoryRecalls"}
              onClick={() => toggle("memoryRecalls")}
              label={`📝 ${memoryRecalls.length} memory recall${memoryRecalls.length === 1 ? "" : "s"}`}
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
            <li key={`${t.name}-${i}`} className="flex items-center gap-1.5">
              <code className="font-mono text-[10px] text-foreground" title={t.name}>
                {shortToolName(t.name)}
              </code>
              {t.isRunning ? <span className="text-[10px]">· running</span> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {expanded === "thinking" ? (
        <ul className="border-t px-3 py-2 space-y-1 text-muted-foreground">
          {thinkings.map((t, i) => (
            <li key={i} className="text-[11px] leading-tight whitespace-pre-wrap" title={t}>
              {t.length > THINKING_PREVIEW_CHARS ? `${t.slice(0, THINKING_PREVIEW_CHARS)}…` : t}
            </li>
          ))}
        </ul>
      ) : null}

      {expanded === "principles" ? (
        <ul className="border-t px-3 py-2 space-y-1 text-muted-foreground">
          {principles.map((p) => (
            <li key={p.principle_id} className="flex items-start gap-1.5 text-[11px] leading-tight">
              <code className="font-mono text-[10px] text-foreground shrink-0" title={p.principle_id}>
                {p.principle_id}
              </code>
              <Badge variant="outline" className="text-[9px] shrink-0 font-mono">
                {p.domain}
              </Badge>
              <span className="min-w-0" title={p.principle_text_excerpt}>
                {p.principle_text_excerpt}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {expanded === "cases" ? (
        <ul className="border-t px-3 py-2 space-y-1 text-muted-foreground">
          {cases.map((c) => (
            <li key={c.case_id} className="flex items-start gap-1.5 text-[11px] leading-tight">
              <code className="font-mono text-[10px] text-foreground shrink-0" title={c.case_id}>
                {c.case_id}
              </code>
              {typeof c.score === "number" ? (
                <span className="font-mono text-[9px] text-muted-foreground/70 shrink-0">
                  {c.score.toFixed(2)}
                </span>
              ) : null}
              <span className="min-w-0" title={c.case_summary}>
                {c.case_summary}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {expanded === "memoryRecalls" ? (
        <ul className="border-t px-3 py-2 space-y-1.5 text-muted-foreground">
          {memoryRecalls.map((m) => (
            <li key={m.request_id} className="text-[11px] leading-tight">
              <div className="flex items-start gap-1.5">
                <span className="min-w-0 flex-1 truncate font-medium text-foreground" title={m.field_label}>
                  {m.field_label}
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[9px] shrink-0 font-mono uppercase",
                    m.action === "accept"
                      ? "border-green-500/40 bg-green-500/10 text-green-700"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-700",
                  )}
                >
                  {m.action}
                </Badge>
                <code className="font-mono text-[10px] text-foreground shrink-0" title={m.final_value}>
                  {m.final_value}
                </code>
              </div>
              {m.default_source_ref ? (
                <div className="mt-0.5 text-[9px] text-muted-foreground/70 truncate" title={m.default_source_ref}>
                  ref: {m.default_source_ref}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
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
