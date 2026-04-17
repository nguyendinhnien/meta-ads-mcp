import { describe, it, expect } from "vitest";
import {
  deriveSourceTargetMapping,
  deriveCreativeRefs,
} from "./preview-derivers";
import type {
  CampaignManageDiffData,
  CampaignManagePageContext,
} from "@/features/global-chat/global-chat-contract";

const basePage: CampaignManagePageContext = {
  contract_version: "campaign_manage_v1",
  surface: "fb_campaign_manage",
  action: "copy",
  workspace_code: "ws_1",
  ad_account_id: "act_source",
  campaign_code: "cmp_1",
  original_campaign_platform_id: "fb_123",
  revision: 1,
  dirty: true,
};

describe("deriveSourceTargetMapping", () => {
  it("returns null for edit op", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
      campaign_patch: { daily_budget: 100 },
    };
    expect(deriveSourceTargetMapping(diff, { ...basePage, action: "edit" })).toBeNull();
  });

  it("returns cross-account mapping for copy op with different target", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
      target_ad_account_id: "act_target",
      campaign_patch: { daily_budget: 100 },
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result).not.toBeNull();
    expect(result!.sourceAdAccountId).toBe("act_source");
    expect(result!.targetAdAccountId).toBe("act_target");
    expect(result!.isCrossAccount).toBe(true);
    expect(result!.adaptedFields).toContain("daily_budget");
  });

  it("returns same-account mapping when target equals source", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_source",
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result!.isCrossAccount).toBe(false);
  });

  it("collects skip blueprints into skippedEntities", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_target",
      adset_blueprints: [
        { source_adset_id: "as_1", action: "clone" },
        { source_adset_id: "as_2", action: "skip" },
      ],
    };
    const result = deriveSourceTargetMapping(diff, basePage);
    expect(result!.skippedEntities).toEqual(["as_2"]);
  });

  it("returns null when diff is undefined", () => {
    expect(deriveSourceTargetMapping(undefined, basePage)).toBeNull();
  });
});

describe("deriveCreativeRefs", () => {
  it("returns empty array when no creative change", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["daily_budget"],
    };
    expect(deriveCreativeRefs(diff, undefined)).toEqual([]);
  });

  it("collects creative_ref from ad_patches", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["creative_ref"],
      ad_patches: [
        { source_ad_id: "ad_1", action: "update", fields: { creative_ref: "asset_abc" } },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs.map((r) => r.assetCode)).toContain("asset_abc");
  });

  it("collects creative_ref from ad_blueprints (copy op)", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.copy",
      source_campaign_id: "fb_123",
      changed_fields: [],
      target_ad_account_id: "act_target",
      ad_blueprints: [
        {
          source_ad_id: "ad_1",
          parent_source_adset_id: "as_1",
          action: "clone",
          fields: { creative_ref: "asset_xyz" },
        },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs.map((r) => r.assetCode)).toContain("asset_xyz");
  });

  it("deduplicates same creative_ref appearing twice", () => {
    const diff: CampaignManageDiffData = {
      op: "campaign_bundle.edit",
      source_campaign_id: "fb_123",
      changed_fields: ["creative_ref"],
      ad_patches: [
        { source_ad_id: "ad_1", action: "update", fields: { creative_ref: "asset_abc" } },
        { source_ad_id: "ad_2", action: "update", fields: { creative_ref: "asset_abc" } },
      ],
    };
    const refs = deriveCreativeRefs(diff, undefined);
    expect(refs).toHaveLength(1);
  });
});
