import { describe, it, expect } from "vitest";
import {
  INITIAL_COMPOSER_STATE,
  composerReducer,
  toComposerSpec,
  slotCount,
  getSlotCreatives,
  getSlotCreativeGroups,
  isStep1Valid,
  isStep1ValidWithCatalog,
  isStep2Valid,
  isStep3Valid,
} from "./composer-state";

describe("composerReducer", () => {
  it("set_field updates the named field without touching others", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, {
      type: "set_field", field: "app_code", value: "app_123",
    });
    expect(next.app_code).toBe("app_123");
    expect(next.daily_budgets).toEqual(INITIAL_COMPOSER_STATE.daily_budgets);
  });

  it("add_audience appends an empty slot", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_audience" });
    expect(next.saved_audience_ids).toEqual(["", ""]);
  });

  it("remove_audience is a no-op when only one audience remains", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, { type: "remove_audience", index: 0 });
    expect(next.saved_audience_ids.length).toBe(1);
  });

  it("remove_audience drops the indexed entry when count > 1", () => {
    const seeded = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "a" });
    const withTwo = composerReducer(
      composerReducer(seeded, { type: "add_audience" }),
      { type: "set_audience_at", index: 1, id: "b" },
    );
    const removed = composerReducer(withTwo, { type: "remove_audience", index: 0 });
    expect(removed.saved_audience_ids).toEqual(["b"]);
  });

  it("set_axis_mode vary_audience trims daily_budgets to length 1", () => {
    const matrix = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_budget" });
    expect(matrix.daily_budgets.length).toBe(2);
    const next = composerReducer(matrix, { type: "set_axis_mode", mode: "vary_audience" });
    expect(next.daily_budgets.length).toBe(1);
  });

  it("set_axis_mode vary_budget trims saved_audience_ids to length 1", () => {
    const withTwoAudiences = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_audience" });
    const next = composerReducer(withTwoAudiences, { type: "set_axis_mode", mode: "vary_budget" });
    expect(next.saved_audience_ids.length).toBe(1);
  });

  it("set_restructure_mode stores legacy restructure configuration", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_restructure_mode", mode: "B" });
    expect(next.restructure_mode).toBe("B");
  });

  it("toggle_market stores multiple selected markets and remove_market drops one", () => {
    let next = composerReducer(INITIAL_COMPOSER_STATE, { type: "toggle_market", code: "US" });
    next = composerReducer(next, { type: "toggle_market", code: "BR" });
    expect(next.markets).toEqual(["US", "BR"]);

    next = composerReducer(next, { type: "remove_market", code: "US" });
    expect(next.markets).toEqual(["BR"]);
  });

  it("set_slot_creatives stores by composite key and survives audience adds", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, {
      type: "set_slot_creatives", bi: 0, ai: 0, codes: ["asset_a"],
    });
    s = composerReducer(s, { type: "add_audience" });
    // Slot 0_0 still resolves to ["asset_a"] even after adding a new audience.
    expect(getSlotCreatives(s, 0, 0)).toEqual(["asset_a"]);
    expect(getSlotCreatives(s, 0, 1)).toEqual([]);
  });

  it("creative groups can be added, renamed, removed, and flatten to slot creatives", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_creative_group", bi: 0, ai: 0 });
    expect(getSlotCreativeGroups(s, 0, 0).map((group) => group.name)).toEqual(["Ad Group #1", "Ad Group #2"]);

    s = composerReducer(s, {
      type: "rename_creative_group",
      bi: 0,
      ai: 0,
      groupId: "group_2",
      name: "Video hooks",
    });
    s = composerReducer(s, {
      type: "set_group_creatives",
      bi: 0,
      ai: 0,
      groupId: "group_1",
      codes: ["asset_a"],
    });
    s = composerReducer(s, {
      type: "set_group_creatives",
      bi: 0,
      ai: 0,
      groupId: "group_2",
      codes: ["asset_b", "asset_c"],
    });
    expect(getSlotCreativeGroups(s, 0, 0)[1].name).toBe("Video hooks");
    expect(getSlotCreatives(s, 0, 0)).toEqual(["asset_a", "asset_b", "asset_c"]);

    s = composerReducer(s, { type: "remove_creative_group", bi: 0, ai: 0, groupId: "group_1" });
    expect(getSlotCreatives(s, 0, 0)).toEqual(["asset_b", "asset_c"]);
  });

  it("toggle_share_creatives flips the flag", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, { type: "toggle_share_creatives" });
    expect(next.share_creatives_across_slots).toBe(true);
    const back = composerReducer(next, { type: "toggle_share_creatives" });
    expect(back.share_creatives_across_slots).toBe(false);
  });

  it("seed_from_spec hydrates fields and broadcasts creatives via share toggle", () => {
    const next = composerReducer(INITIAL_COMPOSER_STATE, {
      type: "seed_from_spec",
      spec: {
        game_id: "129",
        country_codes: ["BR", "US"],
        app_code: "app_123",
        page_code: "page_xyz",
        adset_daily_budgets: [50, 100],
        saved_audience_ids: ["aud_a", "aud_b", "aud_c"],
        creative_pack_ids: ["asset_x", "asset_y"],
      },
    });
    expect(next.game_id).toBe("129");
    expect(next.markets).toEqual(["BR", "US"]);
    expect(next.daily_budgets).toEqual([50, 100]);
    expect(next.saved_audience_ids).toEqual(["aud_a", "aud_b", "aud_c"]);
    expect(next.share_creatives_across_slots).toBe(true);
    expect(next.shared_asset_codes).toEqual(["asset_x", "asset_y"]);
  });
});

describe("slotCount", () => {
  it("equals M*P", () => {
    let s = INITIAL_COMPOSER_STATE;
    expect(slotCount(s)).toBe(1);
    s = composerReducer(s, { type: "add_audience" });
    expect(slotCount(s)).toBe(2);
    s = composerReducer(s, { type: "add_budget" });
    expect(slotCount(s)).toBe(4);
  });
});

describe("toComposerSpec mapper", () => {
  it("emits every selected market as country_codes", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "toggle_market", code: "US" });
    s = composerReducer(s, { type: "toggle_market", code: "UK" });

    expect(toComposerSpec(s).country_codes).toEqual(["US", "UK"]);
  });

  it("vary_audience M=1 P=3 produces 3 slots row-major", () => {
    let s = INITIAL_COMPOSER_STATE;
    s = composerReducer(s, { type: "set_audience_at", index: 0, id: "aud_a" });
    s = composerReducer(s, { type: "add_audience" });
    s = composerReducer(s, { type: "set_audience_at", index: 1, id: "aud_b" });
    s = composerReducer(s, { type: "add_audience" });
    s = composerReducer(s, { type: "set_audience_at", index: 2, id: "aud_c" });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 0, codes: ["x"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 1, codes: ["y"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 2, codes: ["z"] });

    const spec = toComposerSpec(s);
    expect(spec.adset_daily_budgets).toEqual([50]);
    expect(spec.saved_audience_ids).toEqual(["aud_a", "aud_b", "aud_c"]);
    expect(spec.asset_codes_per_adset).toEqual([["x"], ["y"], ["z"]]);
    expect(spec.creative_pack_ids).toEqual(["x", "y", "z"]);
  });

  it("vary_budget M=3 P=1 produces 3 slots", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_axis_mode", mode: "vary_budget" });
    s = composerReducer(s, { type: "set_audience_at", index: 0, id: "only_aud" });
    s = composerReducer(s, { type: "set_budget_at", index: 0, value: 50 });
    s = composerReducer(s, { type: "add_budget" });
    s = composerReducer(s, { type: "set_budget_at", index: 1, value: 100 });
    s = composerReducer(s, { type: "add_budget" });
    s = composerReducer(s, { type: "set_budget_at", index: 2, value: 200 });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 0, codes: ["a"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 1, ai: 0, codes: ["b"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 2, ai: 0, codes: ["c"] });

    const spec = toComposerSpec(s);
    expect(spec.adset_daily_budgets).toEqual([50, 100, 200]);
    expect(spec.saved_audience_ids).toEqual(["only_aud"]);
    expect(spec.asset_codes_per_adset).toEqual([["a"], ["b"], ["c"]]);
  });

  it("matrix M=2 P=2 produces 4 slots row-major (bi outer, ai inner)", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_axis_mode", mode: "matrix" });
    s = composerReducer(s, { type: "set_audience_at", index: 0, id: "aud_a" });
    s = composerReducer(s, { type: "add_audience" });
    s = composerReducer(s, { type: "set_audience_at", index: 1, id: "aud_b" });
    s = composerReducer(s, { type: "add_budget" });
    s = composerReducer(s, { type: "set_budget_at", index: 1, value: 100 });
    // bi=0 ai=0, bi=0 ai=1, bi=1 ai=0, bi=1 ai=1
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 0, codes: ["00"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 1, codes: ["01"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 1, ai: 0, codes: ["10"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 1, ai: 1, codes: ["11"] });

    const spec = toComposerSpec(s);
    expect(spec.asset_codes_per_adset).toEqual([["00"], ["01"], ["10"], ["11"]]);
  });

  it("share_creatives_across_slots ON broadcasts shared codes to every slot", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_audience" });
    s = composerReducer(s, { type: "add_audience" });
    s = composerReducer(s, { type: "toggle_share_creatives" });
    s = composerReducer(s, { type: "set_shared_creatives", codes: ["sh_1", "sh_2"] });

    const spec = toComposerSpec(s);
    expect(spec.asset_codes_per_adset).toEqual([
      ["sh_1", "sh_2"],
      ["sh_1", "sh_2"],
      ["sh_1", "sh_2"],
    ]);
    expect(spec.creative_pack_ids).toEqual(["sh_1", "sh_2"]);
  });

  it("creative_pack_ids parent is deduped union of all slot codes", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "add_audience" });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 0, codes: ["a", "b"] });
    s = composerReducer(s, { type: "set_slot_creatives", bi: 0, ai: 1, codes: ["b", "c"] });

    const spec = toComposerSpec(s);
    expect(spec.creative_pack_ids.sort()).toEqual(["a", "b", "c"]);
  });

  it("flattens multiple creative groups per adset into existing BE slot contract", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "aud_a" });
    s = composerReducer(s, { type: "set_group_creatives", bi: 0, ai: 0, groupId: "group_1", codes: ["a"] });
    s = composerReducer(s, { type: "add_creative_group", bi: 0, ai: 0 });
    s = composerReducer(s, { type: "set_group_creatives", bi: 0, ai: 0, groupId: "group_2", codes: ["b", "c"] });

    const spec = toComposerSpec(s);
    expect(spec.asset_codes_per_adset).toEqual([["a", "b", "c"]]);
    expect(spec.creative_pack_ids).toEqual(["a", "b", "c"]);
  });

  it("preserves creative group detail in the composer spec for edit and split-by-ad-group", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "aud_a" });
    s = composerReducer(s, { type: "set_group_creatives", bi: 0, ai: 0, groupId: "group_1", codes: ["a"] });
    s = composerReducer(s, { type: "add_creative_group", bi: 0, ai: 0 });
    s = composerReducer(s, {
      type: "update_creative_group_details",
      bi: 0,
      ai: 0,
      groupId: "group_2",
      details: {
        name: "Video hooks",
        titles: ["Install now"],
        bodies: ["Play Cacheta today"],
        call_to_action: "INSTALL_MOBILE_APP",
      },
    });
    s = composerReducer(s, { type: "set_group_creatives", bi: 0, ai: 0, groupId: "group_2", codes: ["b", "c"] });
    s = composerReducer(s, { type: "set_restructure_mode", mode: "B" });

    const spec = toComposerSpec(s);
    expect(spec.asset_codes_per_adset).toEqual([["a", "b", "c"]]);
    expect(spec.creative_pack_ids).toEqual(["a", "b", "c"]);
    expect(spec.restructure_mode).toBe("B");
    expect((spec as any).creative_groups_per_adset).toEqual([
      [
        {
          name: "Ad Group #1",
          asset_codes: ["a"],
          titles: [],
          bodies: [],
          call_to_action: "",
          advantage_creative: [],
        },
        {
          name: "Video hooks",
          asset_codes: ["b", "c"],
          titles: ["Install now"],
          bodies: ["Play Cacheta today"],
          call_to_action: "INSTALL_MOBILE_APP",
          advantage_creative: [],
        },
      ],
    ]);
  });

  it("includes restructure_mode only when enabled", () => {
    const base = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "aud_a" });
    expect(toComposerSpec(base).restructure_mode).toBeUndefined();

    const splitByAdGroup = composerReducer(base, { type: "set_restructure_mode", mode: "B" });
    expect(toComposerSpec(splitByAdGroup).restructure_mode).toBe("B");
  });
});

describe("validation predicates", () => {
  it("isStep1Valid requires platform + app + page (budget moved to step 2)", () => {
    expect(isStep1Valid(INITIAL_COMPOSER_STATE)).toBe(false);
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "app_code", value: "app_x" });
    expect(isStep1Valid(s)).toBe(false);
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "page_x" });
    expect(isStep1Valid(s)).toBe(false);
    s = composerReducer(s, { type: "set_field", field: "platform", value: "iOS" });
    expect(isStep1Valid(s)).toBe(true);
  });

  it("isStep1ValidWithCatalog rejects when app_code is not in the catalog", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_STALE" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_OK" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
    })).toBe(false);
  });

  it("isStep1ValidWithCatalog rejects when page_code is not in the catalog", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_OK" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_STALE" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
    })).toBe(false);
  });

  it("isStep1ValidWithCatalog passes when both codes are in the catalog (legacy mode)", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_OK" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_OK" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }, { code: "APP_OTHER" }],
      pages: [{ code: "PAGE_OK" }],
    })).toBe(true);
  });

  it("isStep1ValidWithCatalog (picker mode) requires workspace_code + ad_account_id", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_OK" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_OK" });
    // Pickers rendered (catalog has workspaces/adAccounts), but state hasn't picked → reject.
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
      workspaces: [{ workspaceCode: "ws_x" }],
      adAccounts: [{ id: "act_x" }],
    })).toBe(false);
    s = composerReducer(s, { type: "set_field", field: "workspace_code", value: "ws_x" });
    s = composerReducer(s, { type: "set_field", field: "ad_account_id", value: "act_x" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
      workspaces: [{ workspaceCode: "ws_x" }],
      adAccounts: [{ id: "act_x" }],
    })).toBe(true);
  });

  it("isStep1ValidWithCatalog rejects when workspace_code is not a member of catalog.workspaces", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_OK" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_OK" });
    s = composerReducer(s, { type: "set_field", field: "workspace_code", value: "ws_stale" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
      workspaces: [{ workspaceCode: "ws_other" }],
    })).toBe(false);
  });

  it("isStep1ValidWithCatalog rejects when ad_account_id is not a member of catalog.adAccounts", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_field", field: "platform", value: "iOS" });
    s = composerReducer(s, { type: "set_field", field: "app_code", value: "APP_OK" });
    s = composerReducer(s, { type: "set_field", field: "page_code", value: "PAGE_OK" });
    s = composerReducer(s, { type: "set_field", field: "ad_account_id", value: "act_stale" });
    expect(isStep1ValidWithCatalog(s, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
      adAccounts: [{ id: "act_other" }],
    })).toBe(false);
  });

  it("isStep1ValidWithCatalog still requires the field-set check", () => {
    // app_code blank → fails before catalog check.
    expect(isStep1ValidWithCatalog(INITIAL_COMPOSER_STATE, {
      apps: [{ code: "APP_OK" }],
      pages: [{ code: "PAGE_OK" }],
    })).toBe(false);
  });

  it("isStep2Valid requires every audience filled and every budget > 0", () => {
    expect(isStep2Valid(INITIAL_COMPOSER_STATE)).toBe(false);
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "aud_a" });
    expect(isStep2Valid(s)).toBe(true);
    s = composerReducer(s, { type: "set_budget_at", index: 0, value: 0 });
    expect(isStep2Valid(s)).toBe(false);
  });

  it("isStep3Valid requires every slot or shared codes non-empty", () => {
    let s = composerReducer(INITIAL_COMPOSER_STATE, { type: "set_audience_at", index: 0, id: "aud_a" });
    expect(isStep3Valid(s)).toBe(false);
    s = composerReducer(s, { type: "toggle_share_creatives" });
    s = composerReducer(s, { type: "set_shared_creatives", codes: ["x"] });
    expect(isStep3Valid(s)).toBe(true);
    s = composerReducer(s, { type: "set_shared_creatives", codes: [] });
    expect(isStep3Valid(s)).toBe(false);
  });
});
