import type { ResultMeta } from "./chat-types";

interface ResultFooterProps {
  meta: ResultMeta;
}

// `next dev` sets NODE_ENV=development; `next build` and CI builds set
// it to production. Lets us hide diagnostics in deployed environments
// without introducing yet another NEXT_PUBLIC_* env var.
const IS_DEV = process.env.NODE_ENV === "development";

/**
 * Per-turn cost / turn-count / duration stamp. Operators don't need
 * this on every reply (visual noise — they care about the agent
 * answer, not token cost). Hidden in deployed builds; rendered in
 * `pnpm dev` so QA + dev can still validate latency / cost
 * regressions. Errors always surface so a failed turn never goes
 * silent.
 */
export default function ChatResultFooter({ meta }: ResultFooterProps) {
  if (!IS_DEV && !meta.isError) return null;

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
