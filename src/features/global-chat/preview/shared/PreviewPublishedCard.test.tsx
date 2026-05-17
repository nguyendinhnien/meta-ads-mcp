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
  it("prefers canonical queue_url from queue_result over FE scope fallbacks", () => {
    const bundle = makeBundle();
    bundle.queueResult = {
      kind: "queue_result",
      preview_id: "preview_1",
      queue_group_id: 1100,
      queue_url: "/fb/approval-workflow/?workspaceCode=ws_be&adAccountId=act_be&from=2026-01-01&to=2026-05-16&idQueueGroup=1100",
      workspace_code: "ws_be",
      ad_account_id: "act_be",
      stats: {},
      approval_state: "approverL1",
    };

    render(
      <PreviewPublishedCard
        bundle={bundle}
        queueGroupId={1100}
        approvalState="approverL1"
        workspaceCode="ws_fe"
        adAccountId="act_fe"
      />,
    );

    const link = screen.getByRole("link", { name: /xem queue #1100/i }) as HTMLAnchorElement;
    const url = new URL(link.href);
    expect(url.pathname).toBe("/fb/approval-workflow/");
    expect(url.searchParams.get("workspaceCode")).toBe("ws_be");
    expect(url.searchParams.get("adAccountId")).toBe("act_be");
    expect(url.searchParams.get("idQueueGroup")).toBe("1100");
  });

  it("falls back to audit source_ref when workspace/ad-account props are missing for queue deeplink", () => {
    render(
      <PreviewPublishedCard
        bundle={makeBundle()}
        queueGroupId={1100}
        approvalState="approverL1"
      />,
    );

    const link = screen.getByRole("link", { name: /xem queue #1100/i }) as HTMLAnchorElement;
    const url = new URL(link.href);
    expect(url.pathname).toBe("/fb/approval-workflow/");
    expect(url.searchParams.get("workspaceCode")).toBe("ws_1");
    expect(url.searchParams.get("adAccountId")).toBe("act_1");
    expect(url.searchParams.get("idQueueGroup")).toBe("1100");
  });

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
