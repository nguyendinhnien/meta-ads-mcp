import axiosInstance from "@/lib/axios-instance";
import { generateBaseApiTrackingUrl } from "@/lib/utils";

export type SuggestionTrackingMeta = {
  source: "smart_dashboard_insight_card";
  flow: "campaign";
  game: string;
  insightRunId: string;
  traceId?: string | null;
  suggestionsDraftKey: string;
  selectedSuggestionIds: string[];
};

export type SuggestionPublishCounts = {
  sugTACount: number;
  sugCreativeCount: number;
  keepTACount: number;
  keepCreativeCount: number;
};

type BuildSuggestionTrackingMetaInput = {
  game?: string | null;
  insightRunId?: string | null;
  traceId?: string | null;
  suggestionsDraftKey: string;
  selectedSuggestionIds: string[];
};

type BuildPublishTrackingPayloadInput = {
  tracking: SuggestionTrackingMeta;
  queueId?: string | number | null;
  queueStatus: string;
  counts: SuggestionPublishCounts;
};

type SuggestionDraftLike = {
  sourceAdsetIds?: unknown[];
  sourceSuggestionIds?: unknown[];
  campaigns?: Array<{
    adsets?: Array<{
      status?: string;
      adGroups?: Array<{
        status?: string;
        suggestionId?: string | null;
        assets?: unknown[];
      }>;
    }>;
  }>;
};

export function buildSuggestionTrackingMeta(
  input: BuildSuggestionTrackingMetaInput,
): SuggestionTrackingMeta | null {
  const insightRunId = String(input.insightRunId || "").trim();
  const suggestionsDraftKey = String(input.suggestionsDraftKey || "").trim();
  const selectedSuggestionIds = input.selectedSuggestionIds
    .map((id) => String(id || "").trim())
    .filter(Boolean);

  if (!insightRunId || !suggestionsDraftKey || selectedSuggestionIds.length === 0) {
    return null;
  }

  return {
    source: "smart_dashboard_insight_card",
    flow: "campaign",
    game: String(input.game || "").trim(),
    insightRunId,
    traceId: input.traceId ? String(input.traceId).trim() : null,
    suggestionsDraftKey,
    selectedSuggestionIds,
  };
}

export function buildPublishTrackingPayload(input: BuildPublishTrackingPayloadInput) {
  return {
    eventType: "campaign_publish_success",
    insightRunId: input.tracking.insightRunId,
    traceId: input.tracking.traceId || undefined,
    suggestionsDraftKey: input.tracking.suggestionsDraftKey,
    selectedSuggestionIds: input.tracking.selectedSuggestionIds,
    publish: {
      queueId: input.queueId === undefined || input.queueId === null
        ? undefined
        : String(input.queueId),
      queueStatus: input.queueStatus,
      sugTACount: Math.max(0, input.counts.sugTACount),
      sugCreativeCount: Math.max(0, input.counts.sugCreativeCount),
      keepTACount: Math.max(0, input.counts.keepTACount),
      keepCreativeCount: Math.max(0, input.counts.keepCreativeCount),
    },
    clientContext: {
      source: input.tracking.source,
      flow: input.tracking.flow,
      game: input.tracking.game,
    },
  };
}

export function buildSuggestionPublishCounts(
  dataConfig: SuggestionDraftLike,
): SuggestionPublishCounts {
  const sourceAdsets = new Set(
    (dataConfig.sourceAdsetIds ?? [])
      .map((id) => String(id || "").trim())
      .filter(Boolean),
  );
  const sourceSuggestions = new Set(
    (dataConfig.sourceSuggestionIds ?? [])
      .map((id) => String(id || "").trim())
      .filter(Boolean),
  );

  const activeAdsets = (dataConfig.campaigns ?? []).flatMap((campaign) =>
    (campaign.adsets ?? []).filter((adset) => adset.status !== "PAUSED"),
  );
  const activeSuggestionGroups = activeAdsets.flatMap((adset) =>
    (adset.adGroups ?? []).filter((group) =>
      group.status !== "PAUSED" &&
      Boolean(String(group.suggestionId || "").trim()) &&
      (group.assets?.length ?? 0) > 0
    ),
  );

  return {
    sugTACount: sourceAdsets.size,
    sugCreativeCount: sourceSuggestions.size,
    keepTACount: activeAdsets.length,
    keepCreativeCount: activeSuggestionGroups.length,
  };
}

export async function fireAndForgetTracking(path: string, payload: unknown) {
  try {
    await axiosInstance.post(`${generateBaseApiTrackingUrl()}/dashboard${path}`, payload, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.debug("suggestion tracking failed", error);
    }
  }
}

export function trackSuggestionUsageEvent(payload: Record<string, unknown>) {
  if (!String(payload.game || "").trim()) return;
  void fireAndForgetTracking("/agent/usage-events", payload);
}

export function trackSuggestionPublishSuccess(
  input: BuildPublishTrackingPayloadInput,
) {
  void fireAndForgetTracking(
    "/insights/suggestions/events",
    buildPublishTrackingPayload(input),
  );
}
