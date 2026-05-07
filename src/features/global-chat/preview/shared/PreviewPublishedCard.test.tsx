import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CampaignManagePreviewPayload, EditableFieldSpec } from "../../global-chat-contract";
import { PreviewPublishedCard } from "./PreviewPublishedCard";

vi.mock("@/lib/hooks/use-api-campaign", () => ({
  useApiCampaign: () => ({
    getListCampaigns: vi.fn().mockResolvedValue({ campaigns: [] }),
    isLoading: false,
    isError: false,
  }),
}));

const field = (value: unknown): EditableFieldSpec => ({
  edit_widget: "text",
  agent_suggested_value: value,
});

function makeBundle(): CampaignManagePreviewPayload {
  return {
    type: "campaign_manage",
    previewId: "preview_1",
    artifact_kind: "edit_preview",
    editable_fields: {
      "adsets[0].adset_id": field("adset_1"),
      "adsets[0].name": field("Adset One"),
    },
    campaignDiff: {
      kind: "campaign_diff",
      preview_id: "preview_1",
      data: {
        op: "campaign_bundle.edit",
        source_campaign_id: "camp_1",
        changed_fields: [],
      },
    },
    executionPlan: {
      kind: "execution_plan",
      preview_id: "preview_1",
      data: {
        surface: "fb_campaign_manage",
        action: "edit",
        creation_type: "campaign_manage_edit",
        steps: [],
        blocked_reasons: [],
        queue_contract: { log_endpoint: "", queue_endpoint: "", creation_type: "" },
        audit: {
          preview_id: "preview_1",
          contract_version: "campaign_manage_v1",
          surface: "fb_campaign_manage",
          action: "edit",
          revision: 1,
          dirty: false,
          source_ref: {
            workspace_code: "ws_1",
            ad_account_id: "act_1",
            campaign_code: "code_1",
            campaign_platform_id: "camp_1",
          },
          source_ad_account_id: "act_1",
          target_ad_account_id: "act_1",
          changed_fields: [],
          changed_entity_ids: [],
          drift_status: "clean",
          blocked_reasons: [],
          threshold_profile: "conservative",
          payload_fingerprint: "fp_1",
          queue_contract: { log_endpoint: "", queue_endpoint: "", creation_type: "" },
        },
      },
    },
  };
}

describe("PreviewPublishedCard adset duplicate action", () => {
  it("keeps duplicate adset handoff available after an auto-published edit preview", () => {
    const onSendChatMessage = vi.fn();

    render(
      <PreviewPublishedCard
        bundle={makeBundle()}
        queueGroupId={1100}
        approvalState="auto"
        workspaceCode="ws_1"
        adAccountId="act_1"
        onSendChatMessage={onSendChatMessage}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /duplicate adset #1/i }));
    expect(screen.getByRole("dialog", { name: /duplicate your adset/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    const message = onSendChatMessage.mock.calls[0][0];
    const payload = JSON.parse(message.slice(message.indexOf("{")));
    expect(payload).toMatchObject({
      action: "duplicate_adset_to_campaign",
      source_adset_id: "adset_1",
      source_campaign_id: "camp_1",
      target_campaign_ids: ["camp_1"],
      include_ads: true,
    });
  });
});
