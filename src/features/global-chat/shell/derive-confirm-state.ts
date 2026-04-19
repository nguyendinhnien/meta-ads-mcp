import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";

// Risk reasons that hard-block publishing. Kept in sync with BE's classification.
const RED_REASONS = new Set<string>([
  "policy_violation",
  "schema_invalid",
  "missing_required_field",
]);

export function deriveConfirmState(
  bundle: CampaignManagePreviewPayload | null,
  isConfirming: boolean,
  errorMessage: string | undefined,
  queueGroupId: number | undefined,
): PreviewConfirmState {
  if (queueGroupId !== undefined) return "published";
  if (errorMessage) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  // Risk summary is the source of truth for "server validated OK". executionPlan
  // is informational — BE doesn't send it for composer-built previews, so gating
  // Publish on it keeps the button perpetually disabled after a composer submit.
  if (!bundle.riskSummary) return "validating";
  return "ready";
}
