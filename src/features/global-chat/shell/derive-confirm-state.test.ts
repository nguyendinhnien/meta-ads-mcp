import { describe, it, expect } from "vitest";
import { deriveConfirmState } from "./derive-confirm-state";
import type {
  CampaignManagePreviewPayload,
  CampaignManageRiskSummaryEvent,
  CampaignManageExecutionPlanEvent,
} from "../global-chat-contract";

function riskSummary(overrides: Partial<CampaignManageRiskSummaryEvent> = {}): CampaignManageRiskSummaryEvent {
  return {
    kind: "risk_summary",
    preview_id: "cmpm_abc",
    auto_run_eligible: true,
    blocked_reasons: [],
    warnings: [],
    drift_status: "clean",
    threshold_profile: "conservative",
    totals: { campaigns: 1, adsets: 1, ads: 1 },
    ...overrides,
  };
}

function executionPlan(): CampaignManageExecutionPlanEvent {
  return {
    kind: "execution_plan",
    preview_id: "cmpm_abc",
    data: {} as CampaignManageExecutionPlanEvent["data"],
  };
}

function bundle(
  partial: Partial<CampaignManagePreviewPayload> = {},
): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "cmpm_abc",
    artifact_kind: "create_preview",
    ...partial,
  } as CampaignManagePreviewPayload;
}

describe("deriveConfirmState", () => {
  it("published when queueGroupId is present", () => {
    expect(deriveConfirmState(bundle(), false, undefined, 42)).toBe("published");
  });

  it("does not treat non-positive queue ids as published", () => {
    const b = bundle({
      queueResult: {
        kind: "queue_result",
        preview_id: "cmpm_abc",
        queue_group_id: 0,
        approval_state: "failed",
        stats: {},
      },
    });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("failed");
  });

  it("failed when error message is set", () => {
    expect(deriveConfirmState(bundle(), false, "boom", undefined)).toBe("failed");
  });

  it("confirming while the confirm request is in flight", () => {
    expect(deriveConfirmState(bundle(), true, undefined, undefined)).toBe("confirming");
  });

  it("keeps locked preview without queue in confirming instead of ready", () => {
    expect(deriveConfirmState(bundle({ preview_state: "locked" }), false, undefined, undefined)).toBe("confirming");
  });

  it("validating when bundle is null", () => {
    expect(deriveConfirmState(null, false, undefined, undefined)).toBe("validating");
  });

  it("blocked when riskSummary has a red blocked_reason", () => {
    const b = bundle({ riskSummary: riskSummary({ blocked_reasons: ["validation_failed"] }) });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("blocked");
  });

  it("does not block on a reason that is not in RED_REASONS (yellow / unknown)", () => {
    const b = bundle({ riskSummary: riskSummary({ blocked_reasons: ["threshold_exceeded"] }) });
    // threshold_exceeded is a yellow reason — should NOT block publishing.
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });

  it("ready when riskSummary is missing (no-news-is-good-news fallback)", () => {
    // BE's agent + composer flows don't always emit risk_summary; gating on
    // its presence left Publish permanently disabled. Treat missing as
    // ready and only block when an actual RED reason arrives later.
    expect(deriveConfirmState(bundle(), false, undefined, undefined)).toBe("ready");
  });

  it("ready with riskSummary green + executionPlan present (chat-flow)", () => {
    const b = bundle({
      riskSummary: riskSummary(),
      executionPlan: executionPlan(),
    });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });

  it("ready with riskSummary green + executionPlan missing (composer flow — bug fix)", () => {
    const b = bundle({ riskSummary: riskSummary() });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });

  it("edit artifact ready when riskSummary green, even without campaignDiff", () => {
    const b = bundle({
      artifact_kind: "edit_preview",
      riskSummary: riskSummary(),
    });
    expect(deriveConfirmState(b, false, undefined, undefined)).toBe("ready");
  });
});
