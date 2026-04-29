// Tiny dev/qc-only indicator showing which agent-api version the global chat
// is currently hitting. Mirrors the ReasoningToggle state (localStorage), so
// the badge always reflects what /chat will actually request — env var only
// seeds the default before the user toggles. Hidden on production.
// Remove once all environments are on v2 and the toggle is retired.

"use client";

import { useReasoningMode } from "../lib/use-reasoning-mode";

const ENV = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
const SHOW = ENV !== "" && ENV !== "production";

export function AgentApiVersionBadge() {
  const { mode } = useReasoningMode();
  if (!SHOW) return null;
  return (
    <span
      className="text-muted-foreground border-muted-foreground/30 font-mono rounded-full border px-1.5 py-0.5 text-[10px] uppercase tracking-wider shrink-0"
      title={`agent-api ${mode} on ${ENV}`}
      aria-label={`agent api version ${mode}`}
      data-testid="agent-api-version-badge"
    >
      {mode}
    </span>
  );
}
