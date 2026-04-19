import { describe, it, expect, vi, afterEach } from "vitest";
import {
  deriveComposerIntent,
  buildComposerCreateBody,
  submitComposerCreate,
} from "./composer-submit";
import type { ComposerSpec } from "./ComposerForm";

const spec: ComposerSpec = {
  game_id: "103",
  country_code: "US",
  objective: "OUTCOME_APP_PROMOTION",
  optimization_goal: "APP_INSTALLS",
  daily_budget: 100,
  saved_audience_id: "aud_1",
  creative_pack_id: "pack_winter_2026",
  status: "ACTIVE",
};

describe("deriveComposerIntent", () => {
  it("builds summary using labels when provided", () => {
    const intent = deriveComposerIntent(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      audienceName: "lookalike_1pct",
      creativeName: "Winter 2026",
    });
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · Hay Day · United States");
    expect(intent.assumptions).toEqual([
      "Daily budget = $100/day",
      "Optimization goal = APP_INSTALLS",
      "Saved audience = lookalike_1pct",
      "Creative pack = Winter 2026",
      "Status on create = ACTIVE",
    ]);
  });

  it("falls back to raw IDs when labels missing", () => {
    const intent = deriveComposerIntent(spec);
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · 103 · US");
    expect(intent.assumptions[2]).toBe("Saved audience = aud_1");
  });
});

describe("buildComposerCreateBody", () => {
  it("wraps spec with session_id + derived intent", () => {
    const body = buildComposerCreateBody("sess_abc", spec, { gameName: "Hay Day" });
    expect(body.session_id).toBe("sess_abc");
    expect(body.spec).toEqual(spec);
    expect(body.intent.summary).toContain("Hay Day");
  });
});

describe("submitComposerCreate", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("POSTs JSON body with bearer token and returns parsed response", async () => {
    const fakeResponse = { artifact_id: "art_1", preview_state: "proposed" };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => fakeResponse,
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const body = buildComposerCreateBody("sess_abc", spec);
    const result = await submitComposerCreate(body, { accessToken: "jwt-x", baseUrl: "http://api.test" });
    expect(result).toEqual(fakeResponse);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/api/v1/preview/create",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          Authorization: "Bearer jwt-x",
        }),
      }),
    );
    const call = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(call.body as string)).toEqual(body);
  });

  it("throws an informative error on non-ok response", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      statusText: "Unprocessable Entity",
      text: async () => "missing spec.game_id",
    }) as unknown as typeof fetch;
    const body = buildComposerCreateBody("sess_abc", spec);
    await expect(submitComposerCreate(body, { baseUrl: "http://api.test" })).rejects.toThrow(
      /422.*missing spec.game_id/,
    );
  });
});
