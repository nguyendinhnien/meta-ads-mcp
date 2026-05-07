import { describe, expect, it } from "vitest";
import type { CampaignManagePreviewPayload, EditableFieldSpec } from "../global-chat-contract";
import {
  buildDuplicateAdsetIntentMessage,
  clampDuplicateCopies,
  collectAdsetDuplicateRefsFromBundle,
  collectAdsetDuplicateRefs,
  deriveDuplicateCampaignQuery,
  resolveSourceCampaignId,
} from "./duplicate-adset-intent";

const field = (value: unknown): EditableFieldSpec => ({
  edit_widget: "text",
  agent_suggested_value: value,
});

describe("duplicate adset intent", () => {
  it("builds structured agent handoff for full legacy duplicate behavior", () => {
    const message = buildDuplicateAdsetIntentMessage({
      source_adset_id: "adset_1",
      source_campaign_id: "camp_1",
      target_campaign_ids: ["camp_2", "camp_3"],
      number_of_copies: 2,
    });

    expect(message).toContain("duplicate_adset_to_campaign");
    const json = JSON.parse(message.slice(message.indexOf("{")));
    expect(json).toEqual({
      action: "duplicate_adset_to_campaign",
      source_adset_id: "adset_1",
      source_campaign_id: "camp_1",
      target_campaign_ids: ["camp_2", "camp_3"],
      number_of_copies: 2,
      include_ads: true,
      new_name_strategy: "legacy_copy_suffix",
    });
  });

  it("clamps copy count to legacy 1-10 bounds", () => {
    expect(clampDuplicateCopies(0)).toBe(1);
    expect(clampDuplicateCopies(4)).toBe(4);
    expect(clampDuplicateCopies(99)).toBe(10);
  });

  it("collects duplicate refs and display summary from editable adset fields", () => {
    const refs = collectAdsetDuplicateRefs(
      {
        "adsets[0].adset_id": field("adset_1"),
        "adsets[0].name": field("Adset One"),
        "adsets[0].daily_budget": field(25),
        "adsets[1].source_adset_id": field("adset_2"),
        "adsets[1].status": field(true),
      },
      "camp_1",
    );

    expect(refs).toEqual([
      {
        index: 0,
        source_adset_id: "adset_1",
        source_campaign_id: "camp_1",
        name: "Adset One",
        daily_budget: 25,
      },
      {
        index: 1,
        source_adset_id: "adset_2",
        source_campaign_id: "camp_1",
        status: true,
      },
    ]);
  });

  it("falls back to campaign audit platform id when diff source id is absent", () => {
    const bundle = {
        type: "campaign_manage",
        previewId: "p1",
        editable_fields: {
          "campaigns[0].daily_budget": {
            edit_widget: "number",
            agent_suggested_value: 50,
          },
        },
        executionPlan: {
          kind: "execution_plan",
          preview_id: "p1",
          data: {
            surface: "fb_campaign_manage",
            action: "edit",
            creation_type: "x",
            steps: [],
            blocked_reasons: [],
            queue_contract: { log_endpoint: "", queue_endpoint: "", creation_type: "" },
            audit: {
              preview_id: "p1",
              contract_version: "campaign_manage_v1",
              surface: "fb_campaign_manage",
              action: "edit",
              revision: 1,
              dirty: false,
              source_ref: {
                workspace_code: "w",
                ad_account_id: "a",
                campaign_code: "MAI|129|P01|IOS|UA|479|T|2026-05-07|0|TH",
                campaign_platform_id: "camp_audit",
              },
              source_ad_account_id: "a",
              target_ad_account_id: "a",
              changed_fields: [],
              changed_entity_ids: [],
              drift_status: "clean",
              blocked_reasons: [],
              threshold_profile: "conservative",
              payload_fingerprint: "fp",
              queue_contract: { log_endpoint: "", queue_endpoint: "", creation_type: "" },
            },
          },
        },
      } as CampaignManagePreviewPayload;

    expect(resolveSourceCampaignId(bundle)).toBe("camp_audit");
    expect(deriveDuplicateCampaignQuery(bundle)).toEqual({
      platform: "IOS",
      gameId: "479",
      budgetStrategy: "campaign",
    });
  });

  it("uses adset patch ids when editable fields only expose display fields", () => {
    const refs = collectAdsetDuplicateRefsFromBundle({
      type: "campaign_manage",
      previewId: "p1",
      editable_fields: {
        "adsets[0].name": field("Adset One"),
        "adsets[0].status": field("PAUSED"),
      },
      campaignDiff: {
        kind: "campaign_diff",
        preview_id: "p1",
        data: {
          op: "campaign_bundle.edit",
          source_campaign_id: "camp_1",
          changed_fields: [],
          adset_patches: [
            {
              source_adset_id: "adset_from_patch",
              action: "update",
              fields: { status: "PAUSED" },
            },
          ],
        },
      },
    });

    expect(refs[0]).toMatchObject({
      index: 0,
      source_adset_id: "adset_from_patch",
      source_campaign_id: "camp_1",
      name: "Adset One",
    });
  });
});
