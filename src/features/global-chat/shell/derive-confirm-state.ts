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
  if (bundle?.queueResult && bundle.queueResult.queue_group_id <= 0) return "failed";
  if (isConfirming) return "confirming";
  if (!bundle) return "validating";
  if (bundle.preview_state === "locked") return "confirming";
  const reasons = bundle.riskSummary?.blocked_reasons ?? [];
  if (reasons.some((r) => RED_REASONS.has(r))) return "blocked";
  // Missing riskSummary → treat as "ready" (no-news-is-good-news). The
  // agent + composer flows don't always emit the event, and keeping the
  // button gated on it leaves the user permanently unable to publish. If
  // BE later ships a risk_summary with blocked_reasons the RED check
  // above still kicks in and we go back to "blocked".
  return "ready";
}
