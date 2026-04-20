import { describe, it, expect } from "vitest";
import { resolveErrorMessage, V2_ERROR_MESSAGES } from "./error-messages";

describe("resolveErrorMessage", () => {
  it("returns mapped entry for known V2 code", () => {
    const result = resolveErrorMessage("INVALID_CAMPAIGN_NAME_FORMAT");
    expect(result.message).toContain("11 thành phần");
    expect(result.retryable).toBe(true);
  });

  it("returns mapped entry for PRD-01 taxonomy code", () => {
    const result = resolveErrorMessage("single_operation_required");
    expect(result.message).toContain("1 operation");
    expect(result.retryable).toBe(false);
  });

  it("returns fallback for unknown code with fallback string", () => {
    const result = resolveErrorMessage("unknown_code", "raw message");
    expect(result.message).toBe("raw message");
    expect(result.retryable).toBe(false);
  });

  it("returns code as message for unknown code without fallback", () => {
    const result = resolveErrorMessage("unknown_code");
    expect(result.message).toBe("unknown_code");
  });

  it("covers all 28 documented codes (V2 + PRD-01 taxonomy)", () => {
    const expectedCodes = [
      "INVALID_CAMPAIGN_NAME_FORMAT",
      "CAMPAIGN_ACTION_INVALID",
      "ADSET_ACTION_INVALID",
      "AD_ACTION_INVALID",
      "ASSET_NOT_READY",
      "single_operation_required",
      "tenant_mismatch",
      "contract_version_mismatch",
      "invalid_page_context",
      "invalid_draft_context",
      "source_refetch_failed",
      "unsafe_drift",
      "objective_change",
      "validation_failed",
      "structural_change",
      "audience_change",
      "creative_change",
      "cross_account_copy",
      "threshold_exceeded",
      "preview_cache_unavailable",
      "preview_already_publishing",
      "preview_expired",
      "log_failed",
      "queue_failed",
      "zps_action_invalid",
      "campaign_name_format_invalid",
      "asset_not_ready",
      "workspace_permission_denied",
    ];
    for (const code of expectedCodes) {
      expect(V2_ERROR_MESSAGES[code], `missing code: ${code}`).toBeDefined();
    }
  });
});
