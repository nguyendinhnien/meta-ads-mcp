import type { AnalyzerCampaignSuggestion, AnalyzerCampaignSuggestionTarget } from "@/lib/hooks/use-api-smart-dashboard";

export type SuggestionImportMode = "source-adset" | "target-adset";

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
