import type { CampaignManageRiskSummaryEvent } from "@/features/global-chat/global-chat-contract";

export const RED_REASONS = new Set([
  "objective_change",
  "validation_failed",
  "structural_change",
  "audience_change",
  "cross_account_copy",
  "tenant_mismatch",
  "asset_not_ready",
  "unsafe_drift",
  "single_operation_required",
]);

export const YELLOW_REASONS = new Set([
  "threshold_exceeded",
  "creative_change",
]);

export type Severity = "red" | "yellow" | "green" | "gray";

export function severityFor(reason: string): Severity {
  if (RED_REASONS.has(reason)) return "red";
  if (YELLOW_REASONS.has(reason)) return "yellow";
  return "gray";
}

export const SEVERITY_EMOJI: Record<Severity, string> = {
  red: "🔴",
  yellow: "🟡",
  green: "🟢",
  gray: "⚪",
};

// "manual_confirm_required" is the everyday "you need to click Publish" gate
// BE returns on every CREATE preview — not actually a risk. Strip it before
// surfacing reasons to the user (banner, badge, auto-expand triggers).
export function realBlockedReasons(
  rs: CampaignManageRiskSummaryEvent | null | undefined,
): string[] {
  return (rs?.blocked_reasons ?? []).filter((r) => r !== "manual_confirm_required");
}

// Compact label used as the badge on the collapsed Risk section trigger so
// users can tell whether expanding is worth their time without opening it.
export function summarizeRiskBadge(rs: CampaignManageRiskSummaryEvent | null | undefined): string | undefined {
  if (!rs) return undefined;
  const realBlocks = realBlockedReasons(rs);
  if (realBlocks.length === 0) return "pass";
  const reds = realBlocks.filter((r) => severityFor(r) === "red").length;
  if (reds > 0) return `${reds} blocker${reds === 1 ? "" : "s"}`;
  return `${realBlocks.length} flagged`;
}
