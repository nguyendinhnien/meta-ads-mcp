import { describe, it, expect, vi, afterEach } from "vitest";
import {
  deriveComposerIntent,
  buildComposerCreateBody,
  submitComposerCreate,
  submitComposerEdit,
  artifactOutToPayload,
} from "./composer-submit";
import type { ComposerEditRequest } from "./composer-submit";
import type { ComposerSpec } from "./ComposerForm";
import type { ChatMessage } from "../chat-types";
import { buildComposerTurn } from "./composer-submit";

const spec: ComposerSpec = {
  game_id: "103",
  country_codes: ["US"],
  objective: "OUTCOME_APP_PROMOTION",
  optimization_goal: "APP_INSTALLS",
  adset_daily_budgets: [100],
  saved_audience_ids: ["aud_1"],
  creative_pack_ids: ["pack_winter_2026"],
  status: "ACTIVE",
  app_code: "app_xyz",
  page_code: "page_abc",
};

describe("deriveComposerIntent", () => {
  it("builds summary using labels when provided", () => {
    const intent = deriveComposerIntent(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      audienceName: "lookalike_1pct",
      creativeName: "Winter 2026",
      appName: "Hay Day iOS",
      pageName: "Hay Day Official",
    });
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · Hay Day · United States");
    expect(intent.assumptions).toEqual([
      "Adset daily budgets = $100/day",
      "Optimization goal = APP_INSTALLS",
      "App = Hay Day iOS",
      "Page = Hay Day Official",
      "Saved audiences = lookalike_1pct",
      "Creative packs = Winter 2026",
      "Status on create = ACTIVE",
    ]);
  });

  it("falls back to raw IDs when labels missing", () => {
    const intent = deriveComposerIntent(spec);
    expect(intent.summary).toBe("CREATE campaign OUTCOME_APP_PROMOTION · 103 · US");
    expect(intent.assumptions).toContain("App = app_xyz");
    expect(intent.assumptions).toContain("Page = page_abc");
  });

  it("joins multi values with comma in summary + assumptions", () => {
    const multi: ComposerSpec = {
      ...spec,
      country_codes: ["US", "UK"],
      adset_daily_budgets: [50, 100],
      saved_audience_ids: ["aud_1", "aud_2"],
      creative_pack_ids: ["pack_a", "pack_b"],
    };
    const intent = deriveComposerIntent(multi);
    expect(intent.summary).toContain("US, UK");
    expect(intent.assumptions[0]).toBe("Adset daily budgets = $50, $100/day");
    expect(intent.assumptions).toContain("Saved audiences = aud_1, aud_2");
  });

  it("surfaces CBO campaign_daily_budgets in assumptions when present", () => {
    const cbo: ComposerSpec = { ...spec, campaign_daily_budgets: [200, 500] };
    const intent = deriveComposerIntent(cbo);
    expect(intent.assumptions[0]).toBe("Adset daily budgets = $100/day · CBO $200, $500");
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

  it("unwraps nested JSON detail payload for error message", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      statusText: "Unprocessable Entity",
      text: async () => JSON.stringify({ detail: JSON.stringify({ error: "Permission denied" }) }),
    }) as unknown as typeof fetch;
    const body = buildComposerCreateBody("sess_abc", spec);
    await expect(submitComposerCreate(body, { baseUrl: "http://api.test" })).rejects.toThrow(
      /422.*Permission denied/,
    );
  });
});

describe("submitComposerEdit", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const editBody: ComposerEditRequest = {
    session_id: "sess_abc",
    intent: { summary: "Edit campaign cacheta_br BR", assumptions: [] },
    campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "120241307586790705" },
    patch: { daily_budget: 75 },
    adset_patches: [
      { source_adset_id: "adset_1", action: "update", fields: { status: "PAUSED" } },
    ],
  };

  it("POSTs to /api/v2/preview/edit with bearer token + body", async () => {
    const fakeResponse = { artifact_id: "art_e1", artifact_kind: "edit_preview", preview_state: "proposed" };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => fakeResponse });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const result = await submitComposerEdit(editBody, { accessToken: "jwt-x", baseUrl: "http://api.test" });
    expect(result).toEqual(fakeResponse);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/api/v2/preview/edit",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          Authorization: "Bearer jwt-x",
        }),
      }),
    );
    const call = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(call.body as string)).toEqual(editBody);
  });

  it("throws on 404 session_not_found", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
      text: async () => JSON.stringify({ detail: "session_not_found" }),
    }) as unknown as typeof fetch;
    await expect(submitComposerEdit(editBody, { baseUrl: "http://api.test" })).rejects.toThrow(
      /404.*session_not_found/,
    );
  });

  it("throws on 403 campaign_not_in_ad_account", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      text: async () => JSON.stringify({ detail: "campaign_not_in_ad_account" }),
    }) as unknown as typeof fetch;
    await expect(submitComposerEdit(editBody, { baseUrl: "http://api.test" })).rejects.toThrow(
      /403.*campaign_not_in_ad_account/,
    );
  });

  it("throws on 422 missing scope", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      statusText: "Unprocessable Entity",
      text: async () => "at least one of patch / adset_patches / ad_patches required",
    }) as unknown as typeof fetch;
    await expect(submitComposerEdit(editBody, { baseUrl: "http://api.test" })).rejects.toThrow(
      /422.*at least one/,
    );
  });
});

describe("buildComposerTurn", () => {
  it("produces a user + assistant pair with non-streaming flags", () => {
    const turn = buildComposerTurn(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      appName: "Hay Day iOS",
      pageName: "Hay Day Official",
      audienceName: "lookalike_1pct",
      creativeName: "Winter 2026",
    }, "art_abc123");
    expect(turn.user.role).toBe("user");
    expect(turn.assistant.role).toBe("assistant");
    expect(turn.user.isStreaming).toBe(false);
    expect(turn.assistant.isStreaming).toBe(false);
  });

  it("user bubble first line is the title summary and bullet lines cover all spec fields", () => {
    const turn = buildComposerTurn(spec, {
      gameName: "Hay Day",
      countryName: "United States",
    }, "art_abc123");
    const lines = turn.user.content.split("\n");
    expect(lines[0]).toBe("Composer · CREATE · Hay Day · United States · $100/day");
    const joined = lines.join("\n");
    expect(joined).toContain("- Game: Hay Day (103)");
    expect(joined).toContain("- Market: United States");
    expect(joined).toContain("- App: app_xyz");
    expect(joined).toContain("- Page: page_abc");
    expect(joined).toContain("- Objective: OUTCOME_APP_PROMOTION");
    expect(joined).toContain("- Optimization: APP_INSTALLS");
    expect(joined).toContain("- Adset budgets: $100/day");
    expect(joined).toContain("- Audiences: aud_1");
    expect(joined).toContain("- Creatives: pack_winter_2026");
    expect(joined).toContain("- Status: ACTIVE");
  });

  it("assistant bubble contains the artifact id and a follow-up invitation", () => {
    const turn = buildComposerTurn(spec, {}, "art_xyz999");
    expect(turn.assistant.content).toContain("art_xyz999");
    expect(turn.assistant.content).toMatch(/chỉnh gì|hỏi thêm/);
  });

  it("joins multi-value arrays with comma in bullets", () => {
    const multi: typeof spec = { ...spec, country_codes: ["US", "UK"], adset_daily_budgets: [50, 100] };
    const turn = buildComposerTurn(multi, {}, "art_m");
    expect(turn.user.content).toContain("- Market: US, UK");
    expect(turn.user.content).toContain("- Adset budgets: $50, $100/day");
  });
});

describe("artifactOutToPayload", () => {
  it("maps top-level v2 fields + data.risk_summary into FE payload", () => {
    const artifactOut = {
      artifact_id: "art_xyz",
      version_id: "v1",
      parent_version_id: null,
      artifact_type: "campaign_preview",
      artifact_kind: "create_preview",
      preview_state: "proposed",
      revision: 0,
      data: {
        artifact_kind: "create_preview",
        preview_state: "proposed",
        revision: 0,
        agent_intent: {
          summary: "CREATE campaign Hay Day US",
          assumptions: ["Budget = $100/day"],
          source: "composer_form",
        },
        editable_fields: {
          "campaigns[0].daily_budget": {
            edit_widget: "number",
            agent_suggested_value: 100,
          },
        },
        campaign_diff: null,
        risk_summary: {
          auto_run_eligible: false,
          blocked_reasons: ["manual_confirm_required"],
          warnings: [],
          drift_status: "clean",
          totals: { campaigns: 1, adsets: 1, ads: 3 },
        },
      },
    };
    const payload = artifactOutToPayload(artifactOut);
    expect(payload).not.toBeNull();
    expect(payload!.previewId).toBe("art_xyz");
    expect(payload!.artifact_kind).toBe("create_preview");
    expect(payload!.preview_state).toBe("proposed");
    expect(payload!.revision).toBe(0);
    expect(payload!.agent_intent?.source).toBe("composer_form");
    expect(payload!.editable_fields?.["campaigns[0].daily_budget"]?.edit_widget).toBe("number");
    expect(payload!.riskSummary?.totals).toEqual({ campaigns: 1, adsets: 1, ads: 3 });
    expect(payload!.riskSummary?.blocked_reasons).toEqual(["manual_confirm_required"]);
  });

  it("returns null when no artifact_id or data.preview_id is present", () => {
    expect(artifactOutToPayload(null)).toBeNull();
    expect(artifactOutToPayload({ data: {} })).toBeNull();
  });

  it("falls back to data.preview_id when top-level artifact_id missing", () => {
    const payload = artifactOutToPayload({
      data: { preview_id: "cmpm_fallback", artifact_kind: "edit_preview" },
    });
    expect(payload?.previewId).toBe("cmpm_fallback");
    expect(payload?.artifact_kind).toBe("edit_preview");
  });

  it("prefers data.preview_id over top.artifact_id when both are present", () => {
    // BE emits both; chat-flow publish keys on preview_id, not artifact_id.
    const payload = artifactOutToPayload({
      artifact_id: "art_should_be_ignored",
      data: { preview_id: "cmpm_canonical" },
    });
    expect(payload?.previewId).toBe("cmpm_canonical");
  });
});
