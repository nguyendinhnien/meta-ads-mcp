import { describe, expect, it, vi, beforeEach } from "vitest";

import axiosInstance from "@/lib/axios-instance";

import {
  buildPublishTrackingPayload,
  buildSuggestionPublishCounts,
  buildSuggestionTrackingMeta,
  fireAndForgetTracking,
  trackSuggestionUsageEvent,
} from "./suggestion-tracking";

vi.mock("@/lib/axios-instance", () => ({
  default: {
    post: vi.fn(),
  },
}));

describe("suggestion tracking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API = "https://tracking.test";
  });

  it("builds draft tracking meta from insight context and selected suggestions", () => {
    const meta = buildSuggestionTrackingMeta({
      game: "cacheta_br",
      insightRunId: "run_123",
      traceId: "trace_123",
      suggestionsDraftKey: "campaign_creator_suggestions:instance:draft",
      selectedSuggestionIds: ["sug_1", "sug_2"],
    });

    expect(meta).toEqual({
      source: "smart_dashboard_insight_card",
      flow: "campaign",
      game: "cacheta_br",
      insightRunId: "run_123",
      traceId: "trace_123",
      suggestionsDraftKey: "campaign_creator_suggestions:instance:draft",
      selectedSuggestionIds: ["sug_1", "sug_2"],
    });
  });

  it("builds minimal publish attribution payload with queue and count data", () => {
    const payload = buildPublishTrackingPayload({
      tracking: {
        source: "smart_dashboard_insight_card",
        flow: "campaign",
        game: "cacheta_br",
        insightRunId: "run_123",
        traceId: "trace_123",
        suggestionsDraftKey: "campaign_creator_suggestions:instance:draft",
        selectedSuggestionIds: ["sug_1", "sug_2"],
      },
      queueId: 1128,
      queueStatus: "success",
      counts: {
        sugTACount: 1,
        sugCreativeCount: 2,
        keepTACount: 1,
        keepCreativeCount: 2,
      },
    });

    expect(payload).toEqual({
      eventType: "campaign_publish_success",
      insightRunId: "run_123",
      traceId: "trace_123",
      suggestionsDraftKey: "campaign_creator_suggestions:instance:draft",
      selectedSuggestionIds: ["sug_1", "sug_2"],
      publish: {
        queueId: "1128",
        queueStatus: "success",
        sugTACount: 1,
        sugCreativeCount: 2,
        keepTACount: 1,
        keepCreativeCount: 2,
      },
      clientContext: {
        source: "smart_dashboard_insight_card",
        flow: "campaign",
        game: "cacheta_br",
      },
    });
  });

  it("computes publish counts from imported Campaign Creator draft lineage", () => {
    const counts = buildSuggestionPublishCounts({
      sourceAdsetIds: ["adset_1", "adset_1", "adset_2"],
      sourceSuggestionIds: ["sug_1", "sug_2"],
      campaigns: [
        {
          adsets: [
            {
              status: "ACTIVE",
              adGroups: [
                { status: "ACTIVE", suggestionId: "sug_1", assets: ["asset_1"] },
                { status: "PAUSED", suggestionId: "sug_2", assets: ["asset_2"] },
              ],
            },
            {
              status: "PAUSED",
              adGroups: [
                { status: "ACTIVE", suggestionId: "sug_2", assets: ["asset_3"] },
              ],
            },
          ],
        },
      ],
    });

    expect(counts).toEqual({
      sugTACount: 2,
      sugCreativeCount: 2,
      keepTACount: 1,
      keepCreativeCount: 1,
    });
  });

  it("sends tracking without throwing when the request fails", async () => {
    vi.mocked(axiosInstance.post).mockRejectedValueOnce(new Error("network"));

    await expect(
      fireAndForgetTracking("/dashboard/test", { eventName: "create_clicked" }),
    ).resolves.toBeUndefined();

    expect(axiosInstance.post).toHaveBeenCalledWith(
      "https://tracking.test/api/v1/dashboard/dashboard/test",
      { eventName: "create_clicked" },
      expect.objectContaining({
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
      }),
    );
  });

  it("does not send usage events without a game", () => {
    trackSuggestionUsageEvent({
      eventName: "suggestion_view_opened",
      game: "",
      source: "smart_dashboard_insight_card",
    });

    expect(axiosInstance.post).not.toHaveBeenCalled();
  });
});
