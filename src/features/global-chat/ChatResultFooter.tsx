import type { ResultMeta } from "./chat-types";

interface ResultFooterProps {
  meta: ResultMeta;
}

const DEV_MODE = process.env.NEXT_PUBLIC_DEV_MODE === "true";

/**
 * Per-turn cost / turn-count / duration stamp. Operators don't need
 * this on every reply (visual noise — they care about the agent
 * answer, not token cost). Hidden in operator mode and only shown
 * when NEXT_PUBLIC_DEV_MODE=true so QA + dev can still validate
 * latency / cost regressions. Errors still surface inline so a
 * failed turn never goes silent.
 */
export default function ChatResultFooter({ meta }: ResultFooterProps) {
  if (!DEV_MODE && !meta.isError) return null;

  const parts: string[] = [];
  if (meta.costUsd != null) parts.push(`$${meta.costUsd.toFixed(2)}`);
  if (meta.turns != null) parts.push(`${meta.turns} turn${meta.turns !== 1 ? "s" : ""}`);
  if (meta.durationMs != null) {
    const sec = (meta.durationMs / 1000).toFixed(1);
    parts.push(`${sec}s`);
  }

  if (parts.length === 0) return null;

  return (
    <div
      className={`mt-1.5 border-t pt-1.5 text-[10px] ${
        meta.isError ? "border-red-500/30 text-red-400" : "border-border text-muted-foreground"
      }`}
    >
      {parts.join(" · ")}
    </div>
  );
}
