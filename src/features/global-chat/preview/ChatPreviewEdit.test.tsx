import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CampaignManagePreviewPayload, EditableFieldSpec } from "../global-chat-contract";
import { ChatPreviewEdit } from "./ChatPreviewEdit";

const getListCampaigns = vi.fn();

vi.mock("@/lib/hooks/use-api-campaign", () => ({
  useApiCampaign: () => ({
    getListCampaigns,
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
    preview_state: "proposed",
    editable_fields: {
      "adsets[0].adset_id": field("adset_1"),
      "adsets[0].name": field("Adset One"),
      "adsets[0].daily_budget": {
        edit_widget: "number",
        agent_suggested_value: 25,
      },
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

describe("ChatPreviewEdit duplicate adset wizard", () => {
  it("opens the mini wizard from an adset card and submits structured chat intent", () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    const onSendChatMessage = vi.fn();

    render(
      <ChatPreviewEdit
        bundle={makeBundle()}
        confirmState="ready"
        workspaceAssets={[]}
        onConfirm={vi.fn()}
        onSendChatMessage={onSendChatMessage}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /duplicate adset #1/i }));
    expect(screen.getByRole("dialog", { name: /duplicate your adset/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    expect(onSendChatMessage).toHaveBeenCalledTimes(1);
    const message = onSendChatMessage.mock.calls[0][0];
    const payload = JSON.parse(message.slice(message.indexOf("{")));
    expect(payload).toMatchObject({
      action: "duplicate_adset_to_campaign",
      source_adset_id: "adset_1",
      source_campaign_id: "camp_1",
      target_campaign_ids: ["camp_1"],
      number_of_copies: 1,
      include_ads: true,
      new_name_strategy: "legacy_copy_suffix",
    });
  });

  it("opens the mini wizard from the Agent V2 ui_action handoff", async () => {
    getListCampaigns.mockResolvedValueOnce({ campaigns: [] });
    const onSendChatMessage = vi.fn();
    const bundle = makeBundle();
    bundle.editable_fields = undefined;
    bundle.campaignDiff = undefined;
    bundle.executionPlan = undefined;
    bundle.ui_action = {
      type: "open_duplicate_adset_wizard",
      source: {
        index: 0,
        source_adset_id: "adset_1",
        source_campaign_id: "camp_1",
        name: "Adset One",
      },
      campaign_query: {
        workspace_code: "ws_1",
        ad_account_id: "act_1",
        platform: "AND",
        gameId: "103",
      },
    };

    render(
      <ChatPreviewEdit
        bundle={bundle}
        confirmState="ready"
        workspaceAssets={[]}
        onConfirm={vi.fn()}
        onSendChatMessage={onSendChatMessage}
      />,
    );

    expect(await screen.findByRole("dialog", { name: /duplicate your adset/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^duplicate$/i }));

    const message = onSendChatMessage.mock.calls[0][0];
    const payload = JSON.parse(message.slice(message.indexOf("{")));
    expect(payload).toMatchObject({
      source_adset_id: "adset_1",
      source_campaign_id: "camp_1",
      target_campaign_ids: ["camp_1"],
      include_ads: true,
    });
  });
});
