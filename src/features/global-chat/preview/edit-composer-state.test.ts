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
    // BE actual shape — flat campaign fields + adsets[] in cents (5000 = $50).
    current_state: {
      campaign_id: "120241307586790705",
      campaign_name: "MAI|129|...",
      status: "ACTIVE",
      total_daily_budget: 5000,
      objective: "OUTCOME_APP_PROMOTION",
      adsets: [
        { adset_id: "adset_1", adset_name: "Adset 1", status: "ACTIVE", daily_budget: 2000, optimization_goal: "APP_INSTALLS", saved_audience_id: "238506398573401" },
        { adset_id: "adset_2", adset_name: "Adset 2", status: "PAUSED", daily_budget: 3000, optimization_goal: "APP_INSTALLS", saved_audience_id: null },
      ],
      ads: [
        { ad_id: "ad_1", adset_id: "adset_1", ad_name: "Ad 1", status: "ACTIVE", creative_ref: { code: "asset_jaih552k147" }, text_payload: null },
        { ad_id: "ad_2", adset_id: "adset_2", ad_name: "Ad 2", status: "PAUSED", creative_ref: { code: "asset_xyz" }, text_payload: { headline: "Play now" } },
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

  it("seeds campaign + adsets + ads keyed by id, budgets in dollars", () => {
    const seed = mapRedirectToEditSeed(baseRedirect());
    expect(seed).not.toBeNull();
    expect(seed!.campaignRef.campaign_platform_id).toBe("120241307586790705");
    expect(seed!.state.campaign.name).toBe("MAI|129|...");
    expect(seed!.state.campaign.daily_budget).toBe(50); // 5000 cents → $50
    expect(Object.keys(seed!.state.adsets)).toEqual(["adset_1", "adset_2"]);
    expect(seed!.state.adsets.adset_1.daily_budget).toBe(20); // 2000 → $20
    expect(seed!.state.ads.ad_1.creative_ref).toBe("asset_jaih552k147");
    expect(seed!.state.ads.ad_2.text_payload).toEqual({ headline: "Play now" });
  });

  it("falls back to empty string when ad has no creative_ref", () => {
    const r = baseRedirect();
    r.prefilled.current_state!.ads![0].creative_ref = null;
    const seed = mapRedirectToEditSeed(r)!;
    expect(seed.state.ads.ad_1.creative_ref).toBe("");
  });

  it("handles current_state without ads (BE Sprint 6 W2 ships campaign + adset only)", () => {
    const r = baseRedirect();
    delete r.prefilled.current_state!.ads;
    const seed = mapRedirectToEditSeed(r)!;
    expect(Object.keys(seed.state.ads)).toEqual([]);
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

  it("emits campaign_patch with cents value when budget changes (dollars → cents on submit)", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.daily_budget = 75;
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.campaign_patch).toEqual({ daily_budget: 7500 });
    expect(op.adset_patches).toBeUndefined();
    expect(op.ad_patches).toBeUndefined();
  });

  it("emits adset_patches with only diffed fields", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.adsets.adset_1.status = "PAUSED";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.adset_patches?.[0]).toEqual({ source_adset_id: "adset_1", action: "update", fields: { status: "PAUSED" } });
  });

  it("skips saved_audience_id when current is null (no change to set null)", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    // adset_2 originally had null audience; setting it to null again = no patch.
    seed.state.adsets.adset_2.saved_audience_id = null;
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.adset_patches).toBeUndefined();
  });

  it("emits ad_patches creative_ref + status independently", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.ads.ad_1.status = "PAUSED";
    seed.state.ads.ad_2.creative_ref = "asset_new";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.ad_patches?.length).toBe(2);
    expect(op.ad_patches?.find((p) => p.source_ad_id === "ad_1")?.fields).toEqual({ status: "PAUSED" });
    expect(op.ad_patches?.find((p) => p.source_ad_id === "ad_2")?.fields).toEqual({ creative_ref: "asset_new" });
  });

  it("combines campaign + adset + ad patches in one op", () => {
    const seed = mapRedirectToEditSeed(baseRedirect())!;
    seed.state.campaign.name = "new name";
    seed.state.adsets.adset_1.daily_budget = 99;
    seed.state.ads.ad_1.status = "PAUSED";
    const op = toEditOperation(seed.state, seed.campaignRef.campaign_platform_id);
    expect(op.campaign_patch).toEqual({ name: "new name" });
    expect(op.adset_patches?.[0].fields).toEqual({ daily_budget: 9900 });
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
