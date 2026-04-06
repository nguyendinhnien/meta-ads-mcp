import type { ResultMeta } from "./agent-chat-types";

interface ResultFooterProps {
  meta: ResultMeta;
}

export default function AgentChatResultFooter({ meta }: ResultFooterProps) {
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
