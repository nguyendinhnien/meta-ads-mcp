import { describe, expect, it } from "vitest";
import {
  changeCount,
  isAdsetFieldChanged,
  isCampaignFieldChanged,
  mapRedirectToEditSeed,
  toEditOperation,
} from "./edit-composer-state";
import type { ComposerRedirect } from "../global-chat-contract";

const baseRedirect = (): ComposerRedirect => ({
  reason: "Anh muốn edit camp này",
  intent_summary: "Edit campaign cacheta_br BR",
  mode: "EDIT",
  campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "120241307586790705" },
  prefilled: {
    // Per BE dispatch spec: nested campaign + adsets + ads, currency units.
    current_state: {
      campaign: { name: "MAI|129|...", status: "ACTIVE", daily_budget: 50, objective: "OUTCOME_APP_PROMOTION" },
      adsets: [
        { id: "adset_1", name: "Adset 1", status: "ACTIVE", daily_budget: 20, optimization_goal: "APP_INSTALLS", saved_audience_id: "238506398573401" },
        { id: "adset_2", name: "Adset 2", status: "PAUSED", daily_budget: 30, optimization_goal: "APP_INSTALLS", saved_audience_id: null },
      ],
      ads: [
        { id: "ad_1", adset_id: "adset_1", name: "Ad 1", status: "ACTIVE", creative_ref: { code: "asset_jaih552k147" }, text_payload: null },
        { id: "ad_2", adset_id: "adset_2", name: "Ad 2", status: "PAUSED", creative_ref: { code: "asset_xyz" }, text_payload: { headline: "Play now" } },
      ],
    },
  },
});

describe("mapRedirectToEditSeed", () => {
  it("returns null when mode is not EDIT", () => {
    const seed = mapRedirectToEditSeed({ ...baseRedirect(), mode: "CREATE" });
    expect(seed).toBeNull();
  });

  it("returns null when campaign_ref is missing", () => {
    const r = baseRedirect();
    delete (r as { campaign_ref?: unknown }).campaign_ref;
    expect(mapRedirectToEditSeed(r)).toBeNull();
  });

  it("returns null when current_state is missing", () => {
    const r = baseRedirect();
    delete r.prefilled.current_state;
    expect(mapRedirectToEditSeed(r)).toBeNull();
  });

  it("seeds campaign + adsets + ads keyed by id (BA spec shape)", () => {
    const seed = mapRedirectToEditSeed(baseRedirect());
    expect(seed).not.toBeNull();
    expect(seed!.campaignRef.campaign_platform_id).toBe("120241307586790705");
    expect(seed!.state.campaign.name).toBe("MAI|129|...");
    expect(seed!.state.campaign.daily_budget).toBe(50);
    expect(Object.keys(seed!.state.adsets)).toEqual(["adset_1", "adset_2"]);
    expect(seed!.state.adsets.adset_1.daily_budget).toBe(20);
    expect(seed!.state.ads.ad_1.creative_ref).toBe("asset_jaih552k147");
    expect(seed!.state.ads.ad_2.text_payload).toEqual({ headline: "Play now" });
  });

  it("normalizes BE legacy flat emission to spec shape (defensive adapter)", () => {
    // BE Sprint 6 W2 sometimes ships a flat `current_state` with
    // adset_id/adset_name keys instead of the dispatch-promised nested
    // shape. Mapper should still produce a valid seed.
    const seed = mapRedirectToEditSeed({
      reason: "r",
      intent_summary: "Edit campaign",
      mode: "EDIT",
      campaign_ref: { campaign_code: "c", campaign_platform_id: "1202" },
      // Cast through unknown — fixture exercises the legacy flat shape that
      // the contract type rejects but the runtime adapter still accepts.
      prefilled: {
        current_state: {
          campaign_name: "OLD",
          status: "ACTIVE",
          total_daily_budget: 50,
          adsets: [
            { adset_id: "a1", adset_name: "A", status: "ACTIVE", daily_budget: 20, optimization_goal: "APP_INSTALLS" },
          ],
        } as unknown as ComposerRedirect["prefilled"]["current_state"],
      },
    });
    expect(seed).not.toBeNull();
    expect(seed!.state.campaign.name).toBe("OLD");
    expect(seed!.state.adsets.a1.daily_budget).toBe(20);
  });

  it("falls back to empty string when ad has no creative_ref", () => {
    const r = baseRedirect();
    r.prefilled.current_state!.ads[0].creative_ref = null;
    const seed = mapRedirectToEditSeed(r)!;
    expect(seed.state.ads.ad_1.creative_ref).toBe("");
  });

  it("falls back to current_state.source_ref scope when prefilled scope is missing", () => {
    const r = baseRedirect();
    delete r.prefilled.workspace_code;
    delete r.prefilled.ad_account_id;
    r.prefilled.current_state = {
      ...r.prefilled.current_state!,
      source_ref: {
        workspace_code: "ws_from_source_ref",
        ad_account_id: "act_from_source_ref",
      },
    } as unknown as ComposerRedirect["prefilled"]["current_state"];
    const seed = mapRedirectToEditSeed(r)!;
    expect(seed.workspaceCode).toBe("ws_from_source_ref");
    expect(seed.adAccountId).toBe("act_from_source_ref");
  });

  it("falls back to owner_scope before source_ref when prefilled scope is missing", () => {
    const r = baseRedirect();
    delete r.prefilled.workspace_code;
    delete r.prefilled.ad_account_id;
    r.prefilled.current_state = {
      ...r.prefilled.current_state!,
      owner_scope: {
        workspace_code: "ws_from_owner_scope",
        ad_account_id: "act_from_owner_scope",
      },
      source_ref: {
        workspace_code: "ws_from_source_ref",
        ad_account_id: "act_from_source_ref",
      },
    } as unknown as ComposerRedirect["prefilled"]["current_state"];
    const seed = mapRedirectToEditSeed(r)!;
    expect(seed.workspaceCode).toBe("ws_from_owner_scope");
    expect(seed.adAccountId).toBe("act_from_owner_scope");
  });

  it("prefers prefilled scope over fallback scope from current_state", () => {
    const r = baseRedirect();
    r.prefilled.workspace_code = "ws_prefilled";
    r.prefilled.ad_account_id = "act_prefilled";
    r.prefilled.current_state = {
      ...r.prefilled.current_state!,
      owner_scope: {
        workspace_code: "ws_from_owner_scope",
        ad_account_id: "act_from_owner_scope",
      },
      source_ref: {
        workspace_code: "ws_from_source_ref",
        ad_account_id: "act_from_source_ref",
      },
    } as unknown as ComposerRedirect["prefilled"]["current_state"];
    const seed = mapRedirectToEditSeed(r)!;
    expect(seed.workspaceCode).toBe("ws_prefilled");
    expect(seed.adAccountId).toBe("act_prefilled");
  });
});

describe("toEditOperation diff", () => {
  it("emits empty op when nothing changed", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op).toEqual({
      op: "campaign_bundle.edit",
      source_campaign_id: "120241307586790705",
    });
  });

  it("emits campaign_patch in currency units (no x100 — BE handles cents conversion)", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.daily_budget = 75;
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.campaign_patch).toEqual({ daily_budget: 75 });
    expect(op.adset_patches).toBeUndefined();
    expect(op.ad_patches).toBeUndefined();
  });

  it("emits adset_patches with only diffed fields", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.adsets.adset_1.status = "PAUSED";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.adset_patches).toEqual([
      { source_adset_id: "adset_1", action: "update", fields: { status: "PAUSED" } },
    ]);
  });

  it("skips saved_audience_id when current is null (no change to set null)", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.adsets.adset_2.saved_audience_id = null;
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.adset_patches).toBeUndefined();
  });

  it("emits ad_patches creative_ref + status independently", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.ads.ad_1.status = "PAUSED";
    seed.state.ads.ad_2.creative_ref = "asset_new";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.ad_patches).toEqual([
      { source_ad_id: "ad_1", action: "update", fields: { status: "PAUSED" } },
      { source_ad_id: "ad_2", action: "update", fields: { creative_ref: "asset_new" } },
    ]);
  });

  it("emits remove actions for adsets and ads marked removed", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.removed_adset_ids = ["adset_1"];
    seed.state.removed_ad_ids = ["ad_2"];

    const op = toEditOperation(seed.state, "1202");
    expect(op.adset_patches).toEqual([
      { source_adset_id: "adset_1", action: "remove" },
    ]);
    expect(op.ad_patches).toEqual([
      { source_ad_id: "ad_2", action: "remove" },
    ]);
    expect(changeCount(seed.state)).toBe(2);
  });

  it("combines campaign + adset + ad patches in one op", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.name = "new name";
    seed.state.adsets.adset_1.daily_budget = 99;
    seed.state.ads.ad_1.status = "PAUSED";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.campaign_patch).toEqual({ name: "new name" });
    expect(op.adset_patches?.[0].fields).toEqual({ daily_budget: 99 });
    expect(op.ad_patches).toHaveLength(1);
  });
});

describe("changeCount", () => {
  it("returns 0 when nothing changed", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    expect(changeCount(seed.state)).toBe(0);
  });

  it("counts each changed slot once regardless of fields-per-row", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.name = "new";
    seed.state.campaign.daily_budget = 60;
    seed.state.adsets.adset_1.status = "PAUSED";
    seed.state.adsets.adset_1.daily_budget = 25;
    expect(changeCount(seed.state)).toBe(2);
  });
});

describe("field-level isChanged helpers", () => {
  it("flags only the specific field that changed", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.daily_budget = 75;
    expect(isCampaignFieldChanged(seed.state, "daily_budget")).toBe(true);
    expect(isCampaignFieldChanged(seed.state, "name")).toBe(false);
    expect(isAdsetFieldChanged(seed.state, "adset_1", "status")).toBe(false);
  });
});
