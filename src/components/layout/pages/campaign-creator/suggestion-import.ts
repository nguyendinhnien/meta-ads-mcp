import type { AnalyzerCampaignSuggestion, AnalyzerCampaignSuggestionTarget } from "@/lib/hooks/use-api-smart-dashboard";

export type SuggestionImportMode = "source-adset" | "target-adset";
export const MATRIX_CREATIVE_GROUP_HEADER = "Nhóm creative";

export const normalizeSuggestionTarget = (target: unknown): AnalyzerCampaignSuggestionTarget | null => {
  if (!target || typeof target !== "object") return null;
  const rawTarget = target as Record<string, unknown>;
  const targetLevel = rawTarget.targetLevel ? String(rawTarget.targetLevel).trim() : "adset";
  const targetAdsetId = rawTarget.targetAdsetId ? String(rawTarget.targetAdsetId).trim() : "";
  if (targetLevel !== "adset" || !targetAdsetId) return null;
  return {
    targetLevel: "adset",
    targetAdsetId,
  };
};

export const getSourceAdsetIds = (suggestions: AnalyzerCampaignSuggestion[]) =>
  Array.from(new Set(suggestions.map((suggestion) => String(suggestion.sourceAdsetId || "").trim()).filter(Boolean)));

export const getTargetAdsetIds = (suggestions: AnalyzerCampaignSuggestion[]) =>
  Array.from(new Set(
    suggestions
      .map((suggestion) => normalizeSuggestionTarget(suggestion.target)?.targetAdsetId || "")
      .filter(Boolean),
  ));

export const getSuggestionImportMode = (suggestions: AnalyzerCampaignSuggestion[]): SuggestionImportMode => {
  if (suggestions.length === 0) return "source-adset";
  return suggestions.every((suggestion) => Boolean(normalizeSuggestionTarget(suggestion.target)))
    ? "target-adset"
    : "source-adset";
};

export const getSuggestionRowAdsetId = (suggestion: AnalyzerCampaignSuggestion, mode: SuggestionImportMode) =>
  mode === "target-adset"
    ? normalizeSuggestionTarget(suggestion.target)?.targetAdsetId || ""
    : String(suggestion.sourceAdsetId || "").trim();

export const groupSuggestionsByTargetAdset = (suggestions: AnalyzerCampaignSuggestion[]) => {
  const grouped = new Map<string, AnalyzerCampaignSuggestion[]>();
  suggestions.forEach((suggestion) => {
    const targetAdsetId = normalizeSuggestionTarget(suggestion.target)?.targetAdsetId;
    if (!targetAdsetId) return;
    grouped.set(targetAdsetId, [...(grouped.get(targetAdsetId) ?? []), suggestion]);
  });
  return grouped;
};

const cloneDraftValue = <T>(value: T): T => {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

export const makeCreativeGroupSyncKey = (group: any) => {
  if (group?.batchId) return `batch:${group.batchId}`;
  if (group?.creativeGroupKey) return `batch:${group.creativeGroupKey}`;
  const assetKey = (group?.assets ?? []).slice().sort().join(",");
  return `${String(group?.name || "ad-group").trim().toLowerCase()}::${assetKey}`;
};

export const syncCampaignAdGroupByCreativeGroup = (
  campaigns: any[],
  target: { campaignIndex: number; adsetIndex: number; adGroupIndex: number },
  updater: (group: any, adset: any) => any,
) => {
  const targetGroup = campaigns?.[target.campaignIndex]?.adsets?.[target.adsetIndex]?.adGroups?.[target.adGroupIndex];
  const targetKey = makeCreativeGroupSyncKey(targetGroup);
  return (campaigns ?? []).map((campaign: any) => ({
    ...campaign,
    adsets: (campaign.adsets ?? []).map((adset: any) => ({
      ...adset,
      adGroups: (adset.adGroups ?? [])
        .map((group: any) => makeCreativeGroupSyncKey(group) === targetKey ? updater(group, adset) : group)
        .filter((group: any) => (group.assets?.length ?? 0) > 0),
    })),
  }));
};

const canonicalDraftValue = (value: any): any => {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(canonicalDraftValue);
  return Object.keys(value).sort().reduce((acc: Record<string, any>, key) => {
    acc[key] = canonicalDraftValue(value[key]);
    return acc;
  }, {});
};

export const makeAudienceSyncKey = (adset: any) => {
  const savedAudienceId = adset?.savedAudienceId || adset?.saved_audience?.id;
  if (savedAudienceId) return `audience:${savedAudienceId}`;
  if (adset?.targeting) return `targeting:${JSON.stringify(canonicalDraftValue(adset.targeting))}`;
  return `name:${String(adset?.name || "adset").trim().toLowerCase()}`;
};

export const getUniqueCampaignAdsetRows = (campaigns: any[] = []) => {
  const rows = new Map<string, any>();
  (campaigns ?? []).forEach((campaign: any, campaignIndex: number) => {
    (campaign.adsets ?? []).forEach((adset: any, adsetIndex: number) => {
      const key = makeAudienceSyncKey(adset);
      if (!rows.has(key)) {
        rows.set(key, { campaignIndex, adsetIndex, adset });
      }
    });
  });
  return Array.from(rows.values());
};

export const getCustomAudienceRows = (campaigns: any[] = []) => {
  const rows = new Map<string, any>();
  (campaigns ?? []).forEach((campaign: any, campaignIndex: number) => {
    (campaign.adsets ?? []).forEach((adset: any, adsetIndex: number) => {
      if (!adset?.targeting || adset?.savedAudienceId || adset?.saved_audience) return;
      const key = makeAudienceSyncKey(adset);
      if (!rows.has(key)) {
        rows.set(key, {
          key,
          label: adset.name || "Custom cloned from source",
          campaignIndex,
          adsetIndex,
          adset,
        });
      }
    });
  });
  return Array.from(rows.values());
};

export const removeCampaignAdsetsByAudienceKeys = (campaigns: any[] = [], audienceKeys: string[] = []) => {
  const removeKeys = new Set(audienceKeys);
  if (removeKeys.size === 0) return campaigns;
  return (campaigns ?? []).map((campaign: any) => ({
    ...campaign,
    adsets: (campaign.adsets ?? []).filter((adset: any) => !removeKeys.has(makeAudienceSyncKey(adset))),
  }));
};

export const getAdsetBudgetVariationCents = (dataConfig: any) => {
  const configuredBudgets: number[] = (dataConfig?.adsetConfig?.budgets ?? [])
    .map((budget: any) => Number(budget) || 0)
    .filter((budget: number) => budget > 0);
  if (configuredBudgets.length > 0) {
    return Array.from(new Set(configuredBudgets)).sort((a, b) => a - b);
  }

  const rowBudgets: number[] = (dataConfig?.campaigns ?? []).flatMap((campaign: any) =>
    (campaign.adsets ?? [])
      .map((adset: any) => Number(adset.daily_budget) || 0)
      .filter((budget: number) => budget > 0)
  );
  return Array.from(new Set(rowBudgets)).sort((a, b) => a - b);
};

export const syncCampaignAdsetsByAudience = (
  campaigns: any[],
  target: { campaignIndex: number; adsetIndex: number },
  updater: (adset: any) => any,
) => {
  const targetAdset = campaigns?.[target.campaignIndex]?.adsets?.[target.adsetIndex];
  const targetKey = makeAudienceSyncKey(targetAdset);
  return (campaigns ?? []).map((campaign: any) => ({
    ...campaign,
    adsets: (campaign.adsets ?? []).map((adset: any) =>
      makeAudienceSyncKey(adset) === targetKey ? updater(adset) : adset
    ),
  }));
};

export const getUniqueSummaryCreativeGroups = (campaigns: any[] = []) => {
  const groups = new Map<string, any>();
  (campaigns ?? []).forEach((campaign: any, campaignIndex: number) => {
    (campaign.adsets ?? []).forEach((adset: any, adsetIndex: number) => {
      (adset.adGroups ?? []).forEach((adGroup: any, adGroupIndex: number) => {
        const key = makeCreativeGroupSyncKey(adGroup);
        if (!groups.has(key)) {
          groups.set(key, {
            ...adGroup,
            summaryName: adGroup.name || "Ad Group",
            editTarget: { type: "campaignAdGroup", campaignIndex, adsetIndex, adGroupIndex },
          });
        }
      });
    });
  });
  return Array.from(groups.values());
};

export const syncImportedAdsetsWithSavedAudiences = (baseAdsets: any[], savedAudiences: any[] = [], budgets: number[] = []) => {
  if (!Array.isArray(baseAdsets) || baseAdsets.length === 0) return [];
  const budgetValues = Array.isArray(budgets) && budgets.length > 0 ? budgets : [null];

  if (!Array.isArray(savedAudiences) || savedAudiences.length === 0) {
    return baseAdsets.flatMap((adset) =>
      budgetValues.map((budget) => ({
        ...cloneDraftValue(adset),
        ...(budget === null ? {} : { daily_budget: budget }),
      }))
    );
  }

  return savedAudiences.flatMap((audience, index) => {
    const templateAdset = baseAdsets[index] ?? baseAdsets[index % baseAdsets.length];
    return budgetValues.map((budget) => ({
      ...cloneDraftValue(templateAdset),
      name: audience.name,
      targeting: cloneDraftValue(audience.targeting ?? null),
      saved_audience: cloneDraftValue(audience),
      savedAudienceId: audience.id,
      ...(budget === null ? {} : { daily_budget: budget }),
    }));
  });
};
