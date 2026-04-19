import type { CampaignManagePreviewPayload } from "../global-chat-contract";
import type { PreviewConfirmState } from "../preview/shared/PreviewConfirmButton";
import { RED_REASONS } from "../preview/shared/risk-severity";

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
