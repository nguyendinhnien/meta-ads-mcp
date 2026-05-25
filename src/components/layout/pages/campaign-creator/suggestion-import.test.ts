import { describe, expect, it } from "vitest";

import {
  MATRIX_CREATIVE_GROUP_HEADER,
  getAdsetBudgetVariationCents,
  getCustomAudienceRows,
  getUniqueCampaignAdsetRows,
  getUniqueSummaryCreativeGroups,
  getSourceAdsetIds,
  getSuggestionImportMode,
  getTargetAdsetIds,
  groupSuggestionsByTargetAdset,
  makeCreativeGroupSyncKey,
  normalizeSuggestionTarget,
  removeCampaignAdsetsByAudienceKeys,
  syncCampaignAdGroupByCreativeGroup,
  syncCampaignAdsetsByAudience,
  syncImportedAdsetsWithSavedAudiences,
} from "./suggestion-import";

describe("campaign creator suggestion import helpers", () => {
  it("uses the creative group label for matrix column headers", () => {
    expect(MATRIX_CREATIVE_GROUP_HEADER).toBe("Nhóm creative");
  });

  it("normalizes valid target adset ids", () => {
    expect(normalizeSuggestionTarget({ targetLevel: "adset", targetAdsetId: " 120250447457400197 " })).toEqual({
      targetLevel: "adset",
      targetAdsetId: "120250447457400197",
    });
  });

  it("rejects invalid target levels", () => {
    expect(normalizeSuggestionTarget({ targetLevel: "campaign", targetAdsetId: "120250447457400197" })).toBeNull();
    expect(normalizeSuggestionTarget({ targetLevel: "adset" })).toBeNull();
  });

  it("detects source and target import modes", () => {
    expect(getSuggestionImportMode([
      {
        suggestionId: "sug_1",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: [],
        reason: "Source only.",
      },
    ])).toBe("source-adset");

    expect(getSuggestionImportMode([
      {
        suggestionId: "sug_2",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902680197"],
        reason: "Targeted.",
        target: { targetLevel: "adset", targetAdsetId: "120250447457400197" },
      },
    ])).toBe("target-adset");
  });

  it("groups suggestions by target adset", () => {
    const suggestions = [
      {
        suggestionId: "sug_1",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902680197"],
        reason: "Crochet to Mass.",
        target: { targetLevel: "adset" as const, targetAdsetId: "120250447457400197" },
      },
      {
        suggestionId: "sug_2",
        sourceAdsetId: "120250906902880197",
        sourceAdIds: ["120250906902780197"],
        reason: "Crochet to China.",
        target: { targetLevel: "adset" as const, targetAdsetId: "120250563496390197" },
      },
    ];

    expect(getSourceAdsetIds(suggestions)).toEqual(["120250906902880197"]);
    expect(getTargetAdsetIds(suggestions)).toEqual(["120250447457400197", "120250563496390197"]);
    expect(groupSuggestionsByTargetAdset(suggestions).get("120250447457400197")?.[0]?.suggestionId).toBe("sug_1");
  });

  it("uses stable creative group identity before asset-derived fallback keys", () => {
    expect(makeCreativeGroupSyncKey({
      batchId: "source:120:abc",
      creativeGroupKey: "source:120:def",
      name: "Batch A",
      assets: ["asset-2"],
    })).toBe("batch:source:120:abc");

    expect(makeCreativeGroupSyncKey({
      creativeGroupKey: "source:120:def",
      name: "Batch A",
      assets: ["asset-2"],
    })).toBe("batch:source:120:def");

    expect(makeCreativeGroupSyncKey({
      name: "Batch A",
      assets: ["asset-2", "asset-1"],
    })).toBe("batch a::asset-1,asset-2");
  });

  it("syncs creative asset edits across imported ad groups with the same creative group", () => {
    const campaigns = [
      {
        adsets: [
          {
            adGroups: [
              {
                name: "Crochet",
                batchId: "source:crochet",
                assets: ["asset-a", "asset-b"],
                dataAssets: [{ assetCode: "asset-a" }, { assetCode: "asset-b" }],
              },
              {
                name: "Toad",
                batchId: "source:toad",
                assets: ["asset-c"],
                dataAssets: [{ assetCode: "asset-c" }],
              },
            ],
          },
          {
            adGroups: [
              {
                name: "Crochet",
                batchId: "source:crochet",
                assets: ["asset-a", "asset-b"],
                dataAssets: [{ assetCode: "asset-a" }, { assetCode: "asset-b" }],
              },
            ],
          },
        ],
      },
    ];

    const synced = syncCampaignAdGroupByCreativeGroup(
      campaigns,
      { campaignIndex: 0, adsetIndex: 0, adGroupIndex: 0 },
      (group) => ({
        ...group,
        assets: ["asset-b"],
        dataAssets: [{ assetCode: "asset-b" }],
      }),
    );

    expect(synced[0].adsets[0].adGroups[0].assets).toEqual(["asset-b"]);
    expect(synced[0].adsets[1].adGroups[0].assets).toEqual(["asset-b"]);
    expect(synced[0].adsets[0].adGroups[1].assets).toEqual(["asset-c"]);
    expect(synced[0].adsets[0].adGroups[0]).not.toBe(campaigns[0].adsets[0].adGroups[0]);
  });

  it("dedupes summary creative groups by creative group identity", () => {
    const campaigns = [
      {
        adsets: [
          {
            name: "TW Core",
            adGroups: [
              { name: "GuanYu", batchId: "batch-guan", assets: ["a1"] },
              { name: "BlueMat", batchId: "batch-blue", assets: ["a2"] },
            ],
          },
          {
            name: "TW Mass",
            adGroups: [
              { name: "GuanYu", batchId: "batch-guan", assets: ["a1"] },
            ],
          },
        ],
      },
    ];

    const groups = getUniqueSummaryCreativeGroups(campaigns);

    expect(groups).toHaveLength(2);
    expect(groups.map((group) => group.summaryName)).toEqual(["GuanYu", "BlueMat"]);
    expect(groups[0].editTarget).toEqual({ type: "campaignAdGroup", campaignIndex: 0, adsetIndex: 0, adGroupIndex: 0 });
  });

  it("dedupes matrix rows by audience across campaign copies", () => {
    const campaigns = [
      {
        adsets: [
          { name: "TW Core", savedAudienceId: "aud-core", adGroups: [] },
          { name: "TW Mass", savedAudienceId: "aud-mass", adGroups: [] },
        ],
      },
      {
        adsets: [
          { name: "TW Core", savedAudienceId: "aud-core", adGroups: [] },
          { name: "TW Mass", savedAudienceId: "aud-mass", adGroups: [] },
        ],
      },
    ];

    const rows = getUniqueCampaignAdsetRows(campaigns);

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.adset.name)).toEqual(["TW Core", "TW Mass"]);
  });

  it("syncs audience row status across campaign copies", () => {
    const campaigns = [
      {
        adsets: [
          { name: "TW Core", savedAudienceId: "aud-core", status: "ACTIVE" },
          { name: "TW Mass", savedAudienceId: "aud-mass", status: "ACTIVE" },
        ],
      },
      {
        adsets: [
          { name: "TW Core", savedAudienceId: "aud-core", status: "ACTIVE" },
          { name: "TW Mass", savedAudienceId: "aud-mass", status: "ACTIVE" },
        ],
      },
    ];

    const synced = syncCampaignAdsetsByAudience(
      campaigns,
      { campaignIndex: 0, adsetIndex: 0 },
      (adset) => ({ ...adset, status: "PAUSED" }),
    );

    expect(synced[0].adsets[0].status).toBe("PAUSED");
    expect(synced[1].adsets[0].status).toBe("PAUSED");
    expect(synced[0].adsets[1].status).toBe("ACTIVE");
  });

  it("extracts custom cloned audience rows without saved audience matches", () => {
    const campaigns = [
      {
        adsets: [
          {
            name: "Custom Core",
            targeting: { age_min: 18, genders: [1] },
            adGroups: [],
          },
          {
            name: "Saved Core",
            savedAudienceId: "aud-core",
            saved_audience: { id: "aud-core", name: "Saved Core" },
            targeting: { age_min: 18 },
            adGroups: [],
          },
        ],
      },
      {
        adsets: [
          {
            name: "Custom Core Copy",
            targeting: { genders: [1], age_min: 18 },
            adGroups: [],
          },
        ],
      },
    ];

    const rows = getCustomAudienceRows(campaigns);

    expect(rows).toHaveLength(1);
    expect(rows[0].label).toBe("Custom Core");
    expect(rows[0].key).toContain("targeting:");
  });

  it("removes campaign adsets by custom audience keys across campaign copies", () => {
    const campaigns = [
      {
        adsets: [
          { name: "Custom Core", targeting: { age_min: 18 }, adGroups: [] },
          { name: "Saved Core", savedAudienceId: "aud-core", adGroups: [] },
        ],
      },
      {
        adsets: [
          { name: "Custom Core Copy", targeting: { age_min: 18 }, adGroups: [] },
          { name: "Saved Core", savedAudienceId: "aud-core", adGroups: [] },
        ],
      },
    ];
    const customKey = getCustomAudienceRows(campaigns)[0].key;

    const filtered = removeCampaignAdsetsByAudienceKeys(campaigns, [customKey]);

    expect(filtered[0].adsets.map((adset: any) => adset.name)).toEqual(["Saved Core"]);
    expect(filtered[1].adsets.map((adset: any) => adset.name)).toEqual(["Saved Core"]);
  });

  it("falls back to adset-level budgets from campaign draft rows", () => {
    const dataConfig = {
      adsetConfig: { budgets: [] },
      campaigns: [
        {
          adsets: [
            { name: "Custom A", daily_budget: 300 },
            { name: "Custom B", daily_budget: 1000 },
          ],
        },
        {
          adsets: [
            { name: "Custom A Copy", daily_budget: 300 },
            { name: "No Budget", daily_budget: 0 },
          ],
        },
      ],
    };

    expect(getAdsetBudgetVariationCents(dataConfig)).toEqual([300, 1000]);
  });

  it("prefers explicit adsetConfig budget variations over draft row budgets", () => {
    const dataConfig = {
      adsetConfig: { budgets: [500, 1500] },
      campaigns: [
        {
          adsets: [
            { name: "Custom A", daily_budget: 300 },
          ],
        },
      ],
    };

    expect(getAdsetBudgetVariationCents(dataConfig)).toEqual([500, 1500]);
  });

  it("syncs imported adset rows from summary saved audiences while preserving creative batches", () => {
    const baseAdsets = [
      {
        name: "Old Audience A",
        daily_budget: 300,
        status: "PAUSED",
        targeting: { age_min: 18 },
        savedAudienceId: "old-a",
        saved_audience: { id: "old-a", name: "Old Audience A" },
        adGroups: [{ name: "Batch 1", creativeGroupKey: "batch-1" }],
      },
      {
        name: "Old Audience B",
        daily_budget: 500,
        status: "ACTIVE",
        targeting: { age_min: 21 },
        savedAudienceId: "old-b",
        saved_audience: { id: "old-b", name: "Old Audience B" },
        adGroups: [{ name: "Batch 2", creativeGroupKey: "batch-2" }],
      },
    ];
    const savedAudiences = [
      { id: "new-a", name: "New Audience A", targeting: { age_min: 25, genders: [1] } },
      { id: "new-b", name: "New Audience B", targeting: { age_min: 35, genders: [2] } },
    ];

    const synced = syncImportedAdsetsWithSavedAudiences(baseAdsets, savedAudiences);

    expect(synced).toHaveLength(2);
    expect(synced[0]).toMatchObject({
      name: "New Audience A",
      daily_budget: 300,
      status: "PAUSED",
      targeting: { age_min: 25, genders: [1] },
      savedAudienceId: "new-a",
      saved_audience: savedAudiences[0],
      adGroups: [{ name: "Batch 1", creativeGroupKey: "batch-1" }],
    });
    expect(synced[1]).toMatchObject({
      name: "New Audience B",
      daily_budget: 500,
      status: "ACTIVE",
      targeting: { age_min: 35, genders: [2] },
      savedAudienceId: "new-b",
      saved_audience: savedAudiences[1],
      adGroups: [{ name: "Batch 2", creativeGroupKey: "batch-2" }],
    });
    expect(synced[0]).not.toBe(baseAdsets[0]);
  });

  it("syncs imported adset rows from summary budget variations", () => {
    const baseAdsets = [
      {
        name: "New Audience A",
        daily_budget: 300,
        targeting: { age_min: 25 },
        adGroups: [{ name: "Batch 1", creativeGroupKey: "batch-1" }],
      },
    ];
    const savedAudiences = [
      { id: "new-a", name: "New Audience A", targeting: { age_min: 25 } },
    ];

    const synced = syncImportedAdsetsWithSavedAudiences(baseAdsets, savedAudiences, [300, 1000]);

    expect(synced).toHaveLength(2);
    expect(synced.map((adset) => adset.daily_budget)).toEqual([300, 1000]);
    expect(synced.map((adset) => adset.name)).toEqual(["New Audience A", "New Audience A"]);
    expect(synced[1].adGroups).toEqual([{ name: "Batch 1", creativeGroupKey: "batch-1" }]);
  });
});
