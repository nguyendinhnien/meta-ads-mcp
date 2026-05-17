import { describe, it, expect, vi, afterEach } from "vitest";
import {
  deriveComposerIntent,
  buildComposerCreateBody,
  submitComposerCreate,
  submitComposerEdit,
  artifactOutToPayload,
  readComposerEditStructuredError,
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

  it("surfaces restructure mode in assumptions when selected", () => {
    const intent = deriveComposerIntent({ ...spec, restructure_mode: "A" });
    expect(intent.assumptions).toContain("Restructure = Split by Adset");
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
      "http://api.test/api/v2/preview/create",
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

  it("exposes structured mismatch metadata for 403 detail object", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      statusText: "Forbidden",
      text: async () => JSON.stringify({
        detail: {
          code: "campaign_not_in_ad_account",
          reason: "campaign_owner_scope_mismatch",
          scope: {
            session: { workspace_code: "ws_session", ad_account_id: "act_session" },
            body: { workspace_code: "ws_body", ad_account_id: "act_body" },
            effective: { workspace_code: "ws_effective", ad_account_id: "act_effective" },
            campaign_owner: { workspace_code: "ws_owner", ad_account_id: "act_owner" },
          },
          legacy_detail: "campaign_not_in_ad_account",
        },
      }),
    }) as unknown as typeof fetch;
    await expect(async () => submitComposerEdit(editBody, { baseUrl: "http://api.test" })).rejects.toThrow(
      /403.*campaign_not_in_ad_account/,
    );
    try {
      await submitComposerEdit(editBody, { baseUrl: "http://api.test" });
    } catch (err) {
      const structured = readComposerEditStructuredError(err);
      expect(structured).toMatchObject({
        status: 403,
        code: "campaign_not_in_ad_account",
        reason: "campaign_owner_scope_mismatch",
        legacy_detail: "campaign_not_in_ad_account",
      });
      expect(structured?.scope?.effective).toEqual({
        workspace_code: "ws_effective",
        ad_account_id: "act_effective",
      });
      expect(structured?.scope?.campaign_owner).toEqual({
        workspace_code: "ws_owner",
        ad_account_id: "act_owner",
      });
      return;
    }
    throw new Error("Expected submitComposerEdit to throw");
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

  it("user bubble carries headline + subheadline + sectioned bullets", () => {
    const turn = buildComposerTurn(spec, {
      gameName: "Hay Day",
      countryName: "United States",
      appName: "Hay Day iOS",
      pageName: "Hay Day Official",
    }, "art_abc123");
    const content = turn.user.content;
    const lines = content.split("\n");
    expect(lines[0]).toBe("Composer · CREATE");
    // Subheadline summarises adset count + total daily spend.
    expect(lines[1]).toBe("Hay Day · United States · 1 adset · $100/day total");
    // Section headers exist on their own lines.
    expect(content).toContain("\nCAMPAIGN\n");
    expect(content).toContain("\nADSETS (1)\n");
    expect(content).toContain("\nCREATIVES (1)\n");
    // Field bullets use a "•" prefix and pair name + raw id when both exist.
    expect(content).toContain("• Game: Hay Day (103)");
    expect(content).toContain("• Market: United States (US)");
    expect(content).toContain("• App: Hay Day iOS (app_xyz)");
    expect(content).toContain("• Page: Hay Day Official (page_abc)");
    expect(content).toContain("• Objective: OUTCOME_APP_PROMOTION");
    expect(content).toContain("• Optimization: APP_INSTALLS");
    expect(content).toContain("• Status: ACTIVE");
    // Single audience inlined; raw id shown when no display name resolved.
    expect(content).toContain("• Audience: aud_1");
    // Single creative is its own bullet under CREATIVES.
    expect(content).toContain("• pack_winter_2026");
  });

  it("renders selected restructure mode in composer recap", () => {
    const turn = buildComposerTurn({ ...spec, restructure_mode: "B" }, {}, "art_restructure");
    expect(turn.user.content).toContain("• Restructure: Split by Ad Group");
  });

  it("App / Page bullets fall back to bare code when no display name resolved", () => {
    const turn = buildComposerTurn(spec, {}, "art_no_labels");
    const content = turn.user.content;
    expect(content).toContain("• App: app_xyz");
    expect(content).toContain("• Page: page_abc");
    // No "(app_xyz)" duplication when label === code.
    expect(content).not.toContain("app_xyz (app_xyz)");
  });

  it("assistant bubble contains the artifact id and a follow-up invitation", () => {
    const turn = buildComposerTurn(spec, {}, "art_xyz999");
    expect(turn.assistant.content).toContain("art_xyz999");
    expect(turn.assistant.content).toMatch(/chỉnh gì|hỏi thêm/);
  });

  it("multi-audience renders as an indented sub-list with name + id pairs", () => {
    const multi: typeof spec = { ...spec, saved_audience_ids: ["aud_1", "aud_2", "aud_3"] };
    const turn = buildComposerTurn(
      multi,
      { audienceNames: ["AudA", "AudB", "AudC"] },
      "art_m",
    );
    expect(turn.user.content).toContain("• Audiences:");
    expect(turn.user.content).toContain("   – AudA (aud_1)");
    expect(turn.user.content).toContain("   – AudB (aud_2)");
    expect(turn.user.content).toContain("   – AudC (aud_3)");
    // Subheadline reflects cartesian fanout (M=1 × P=3 = 3 adsets).
    expect(turn.user.content).toContain("3 adsets");
    // Mode line is the first ADSETS bullet for any non-trivial fanout.
    expect(turn.user.content).toContain("• Mode: vary audience (1 budget × 3 audience)");
  });

  it("matrix mode subheadline + ADSETS header reflect M × P fanout and total spend", () => {
    const matrix: typeof spec = {
      ...spec,
      adset_daily_budgets: [50, 100],
      saved_audience_ids: ["a", "b", "c"],
    };
    const turn = buildComposerTurn(matrix, {}, "art_mtx");
    // M=2, P=3 → 6 adsets; total = (50+100) * 3 = $450.
    expect(turn.user.content).toContain("6 adsets");
    expect(turn.user.content).toContain("$450/day total");
    expect(turn.user.content).toContain("ADSETS (6)");
    expect(turn.user.content).toContain("• Mode: matrix (2 budget × 3 audience)");
    expect(turn.user.content).toContain("• Daily budget: $50 · $100 · $450/day total");
  });

  it("vary_budget mode shows mode line and skips Mode for trivial 1×1", () => {
    const vb: typeof spec = {
      ...spec,
      adset_daily_budgets: [50, 100, 200],
      saved_audience_ids: ["aud_only"],
    };
    const turn = buildComposerTurn(vb, {}, "art_vb");
    expect(turn.user.content).toContain("• Mode: vary budget (3 budget × 1 audience)");

    const single: typeof spec = {
      ...spec,
      adset_daily_budgets: [50],
      saved_audience_ids: ["aud_only"],
    };
    const turn2 = buildComposerTurn(single, {}, "art_single");
    expect(turn2.user.content).not.toContain("• Mode:");
  });

  it("CREATIVES header annotates 'shared across all adsets' when slots are uniform", () => {
    const shared: typeof spec = {
      ...spec,
      saved_audience_ids: ["aud_a", "aud_b", "aud_c"],
      asset_codes_per_adset: [["x"], ["x"], ["x"]],
    };
    const turn = buildComposerTurn(shared, {}, "art_shared");
    expect(turn.user.content).toContain("CREATIVES (1 · shared across all adsets)");

    const perSlot: typeof spec = {
      ...spec,
      saved_audience_ids: ["aud_a", "aud_b", "aud_c"],
      creative_pack_ids: ["x", "y", "z"],
      asset_codes_per_adset: [["x"], ["y"], ["z"]],
    };
    const turn2 = buildComposerTurn(perSlot, {}, "art_per");
    expect(turn2.user.content).toContain("CREATIVES (3 · per-adset)");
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

  it("maps campaign refs, ui_action, list payload and supplemental preview events", () => {
    const payload = artifactOutToPayload({
      artifact_id: "art_ignored",
      parent_version_id: "cmpm_parent",
      data: {
        preview_id: "cmpm_canonical",
        campaign_ref: {
          campaign_code: "camp_ref",
          campaign_platform_id: "120241307586790705",
        },
        ui_action: {
          type: "open_duplicate_adset_wizard",
          source: { source_adset_id: "adset_1" },
        },
        campaign_diff: {
          data: {
            op: "campaign_bundle.edit",
            source_campaign_id: "120241307586790705",
            changed_fields: ["campaigns[0].daily_budget"],
          },
        },
        execution_plan: {
          data: {
            surface: "fb_campaign_manage",
            action: "edit",
            creation_type: "manual_submit",
            queue_contract: {
              log_endpoint: "/api/v2/queue/log",
              queue_endpoint: "/api/v2/queue",
              creation_type: "manual_submit",
            },
            audit: {},
            steps: ["validate", "enqueue"],
            blocked_reasons: [],
          },
        },
        queue_result: {
          queue_group_id: 1128,
          queue_url: "/fb/approval-workflow/?idQueueGroup=1128",
          workspace_code: "ws_be",
          ad_account_id: "act_be",
          stats: { total: 1 },
          approval_state: "approverL1",
        },
        agent_interpretation: {
          data: {
            summary: "Updated budget to 75",
            parsed_fields: [],
            missing_info: [],
          },
        },
        reasoning_bundle: {
          data: {
            entries: [],
          },
        },
        rows: [
          { id: "row_1", campaign_code: "camp_ref", name: "Camp 1", status: "ACTIVE" },
        ],
        total_count: 2,
        truncated: true,
        filters_applied: {
          offset: 0,
          workspace_code: "ws_be",
          ad_account_id: "act_be",
        },
      },
    });

    expect(payload).not.toBeNull();
    expect(payload?.previewId).toBe("cmpm_canonical");
    expect(payload?.parent_preview_id).toBe("cmpm_parent");
    expect(payload?.campaign_code).toBe("camp_ref");
    expect(payload?.campaign_platform_id).toBe("120241307586790705");
    expect(payload?.ui_action?.type).toBe("open_duplicate_adset_wizard");
    expect(payload?.campaignDiff?.kind).toBe("campaign_diff");
    expect(payload?.executionPlan?.kind).toBe("execution_plan");
    expect(payload?.queueResult?.queue_group_id).toBe(1128);
    expect(payload?.agentInterpretation?.data.summary).toBe("Updated budget to 75");
    expect(payload?.reasoningBundle?.data.entries).toEqual([]);
    expect(payload?.list_rows).toHaveLength(1);
    expect(payload?.list_total_count).toBe(2);
    expect(payload?.list_truncated).toBe(true);
    expect(payload?.list_has_more).toBe(true);
    expect(payload?.list_filters_applied).toMatchObject({
      workspace_code: "ws_be",
      ad_account_id: "act_be",
    });
  });

  it("prefers list_filters_applied over legacy filters_applied for list scope", () => {
    const payload = artifactOutToPayload({
      data: {
        preview_id: "cmpm_scope",
        artifact_kind: "list_preview",
        rows: [{ id: "row_1", name: "Camp 1", status: "ACTIVE" }],
        total_count: 1,
        truncated: false,
        has_more: false,
        list_filters_applied: {
          workspace_code: "ws_canonical",
          ad_account_id: "act_canonical",
          offset: 0,
          limit: 25,
        },
        filters_applied: {
          workspace_code: "ws_legacy",
          ad_account_id: "act_legacy",
          offset: 0,
          limit: 25,
        },
      },
    });

    expect(payload).not.toBeNull();
    expect(payload?.list_filters_applied).toMatchObject({
      workspace_code: "ws_canonical",
      ad_account_id: "act_canonical",
    });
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
