// Tiny dev/qc-only indicator showing which agent-api version the global chat
// is hitting (v1 default vs v2 opt-in via NEXT_PUBLIC_AGENT_API_VERSION).
// Hidden on production to keep the surface clean once rollout completes.
// Remove once all environments are on v2 and the helper defaults to v2.

const VERSION = process.env.NEXT_PUBLIC_AGENT_API_VERSION ?? "v1";
const ENV = process.env.NEXT_PUBLIC_ENVIRONMENT ?? "";
const SHOW = ENV !== "" && ENV !== "production";

export function AgentApiVersionBadge() {
  if (!SHOW) return null;
  return (
    <span
      className="text-muted-foreground border-muted-foreground/30 font-mono rounded-full border px-1.5 py-0.5 text-[10px] uppercase tracking-wider shrink-0"
      title={`agent-api ${VERSION} on ${ENV}`}
      aria-label={`agent api version ${VERSION}`}
      data-testid="agent-api-version-badge"
    >
      {VERSION}
    </span>
  );
}
