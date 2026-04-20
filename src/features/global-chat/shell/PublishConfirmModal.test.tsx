import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PublishConfirmModal } from "./PublishConfirmModal";
import type { CampaignManagePreviewPayload } from "../global-chat-contract";

function makeBundle(): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "prv_1",
    riskSummary: {
      kind: "risk_summary",
      preview_id: "prv_1",
      auto_run_eligible: true,
      blocked_reasons: [],
      drift_status: "clean",
      threshold_profile: "conservative",
      totals: { campaigns: 3, adsets: 5, ads: 10 },
    },
    executionPlan: {
      kind: "execution_plan",
      preview_id: "prv_1",
      data: {
        surface: "fb_campaign_manage",
        action: "edit",
        creation_type: "manage-campaign",
        queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
        audit: {
          preview_id: "prv_1",
          contract_version: "campaign_manage_v1",
          surface: "fb_campaign_manage",
          action: "edit",
          revision: 1,
          dirty: false,
          source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" },
          source_ad_account_id: "act_src",
          target_ad_account_id: "act_tgt",
          changed_fields: [],
          changed_entity_ids: [],
          drift_status: "clean",
          blocked_reasons: [],
          threshold_profile: "conservative",
          payload_fingerprint: "fp",
          queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
        },
        steps: [],
        blocked_reasons: [],
      },
    },
  };
}

describe("PublishConfirmModal", () => {
  it("shows totals + target account when open", () => {
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText(/3 campaigns/i)).toBeDefined();
    expect(screen.getByText(/5 adsets/i)).toBeDefined();
    expect(screen.getByText(/10 ads/i)).toBeDefined();
    expect(screen.getByText(/act_tgt/)).toBeDefined();
  });

  it("fires onConfirm when primary clicked", () => {
    const onConfirm = vi.fn();
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /xác nhận publish/i }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("fires onCancel when Hủy clicked", () => {
    const onCancel = vi.fn();
    render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={true}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^hủy$/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("renders nothing when open=false", () => {
    const { container } = render(
      <PublishConfirmModal
        bundle={makeBundle()}
        open={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(container.querySelector("[role=dialog]")).toBeNull();
  });
});
