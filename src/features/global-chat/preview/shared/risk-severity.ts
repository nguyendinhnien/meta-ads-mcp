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
