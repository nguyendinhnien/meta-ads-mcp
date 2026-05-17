import { describe, expect, it } from "vitest";
import {
  extractCanonicalScopeFromToolResult,
  extractComposerRedirectFromToolResult,
} from "./tool-result-extractors";

const wrapText = (data: Record<string, unknown>): unknown => [
  { text: JSON.stringify({ type: "composer_redirect", data }) },
];

describe("extractComposerRedirectFromToolResult", () => {
  it("returns null for non-redirect payloads", () => {
    expect(extractComposerRedirectFromToolResult([{ text: '{"type":"other"}' }])).toBeNull();
  });

  it("defaults mode to CREATE when missing (back-compat)", () => {
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "vague",
        intent_summary: "CREATE camp",
        prefilled: { game_id: "129" },
      }),
    );
    expect(out?.mode).toBe("CREATE");
    expect(out?.prefilled.game_id).toBe("129");
  });

  it("parses EDIT mode with campaign_ref + current_state", () => {
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "edit reason",
        intent_summary: "EDIT camp",
        mode: "EDIT",
        campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "1202" },
        prefilled: {
          current_state: {
            campaign: { name: "n", status: "ACTIVE", daily_budget: 50, objective: "OUTCOME_APP_PROMOTION" },
            adsets: [],
            ads: [],
          },
        },
      }),
    );
    expect(out?.mode).toBe("EDIT");
    expect(out?.campaign_ref?.campaign_platform_id).toBe("1202");
    expect(out?.prefilled.current_state?.campaign.name).toBe("n");
  });

  it("rejects EDIT payload missing campaign_ref", () => {
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "r",
        intent_summary: "s",
        mode: "EDIT",
        prefilled: { current_state: { campaign: {}, adsets: [], ads: [] } },
      }),
    );
    expect(out).toBeNull();
  });

  it("sniffs EDIT mode + extracts campaign_ref from current_state when BE omits explicit fields", () => {
    // Defensive parser path: BE Sprint 6 W2 occasionally emits the redirect
    // without a top-level `mode`/`campaign_ref`, embedding them inside the
    // legacy flat `current_state` shape instead. Parser sniffs and returns
    // a normalized EDIT redirect.
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "edit",
        intent_summary: "Edit campaign",
        prefilled: {
          current_state: {
            campaign_code: "campaign_aaa",
            campaign_platform_id: "1202",
            campaign_name: "n",
            status: "ACTIVE",
            total_daily_budget: 50,
            adsets: [],
          },
        },
      }),
    );
    expect(out?.mode).toBe("EDIT");
    expect(out?.campaign_ref).toEqual({ campaign_code: "campaign_aaa", campaign_platform_id: "1202" });
  });

  it("rejects EDIT payload missing current_state", () => {
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "r",
        intent_summary: "s",
        mode: "EDIT",
        campaign_ref: { campaign_code: "c", campaign_platform_id: "p" },
        prefilled: {},
      }),
    );
    expect(out).toBeNull();
  });

  it("backfills prefilled scope from owner_scope when missing", () => {
    const out = extractComposerRedirectFromToolResult(
      wrapText({
        reason: "edit",
        intent_summary: "Edit campaign",
        mode: "EDIT",
        campaign_ref: { campaign_code: "campaign_aaa", campaign_platform_id: "1202" },
        owner_scope: { workspace_code: "ws_owner", ad_account_id: "act_owner" },
        prefilled: {
          current_state: {
            campaign: { name: "n", status: "ACTIVE", daily_budget: 50, objective: "OUTCOME_APP_PROMOTION" },
            adsets: [],
            ads: [],
          },
        },
      }),
    );
    expect(out?.prefilled.workspace_code).toBe("ws_owner");
    expect(out?.prefilled.ad_account_id).toBe("act_owner");
  });
});

describe("extractCanonicalScopeFromToolResult", () => {
  it("extracts owner_scope when present", () => {
    const scope = extractCanonicalScopeFromToolResult([{
      text: JSON.stringify({
        owner_scope: { workspace_code: "ws_owner", ad_account_id: "act_owner" },
      }),
    }]);
    expect(scope).toEqual({ workspace_code: "ws_owner", ad_account_id: "act_owner" });
  });

  it("extracts execution_plan audit source_ref when present", () => {
    const scope = extractCanonicalScopeFromToolResult([{
      text: JSON.stringify({
        execution_plan: {
          data: {
            audit: {
              source_ref: { workspace_code: "ws_ep", ad_account_id: "act_ep" },
            },
          },
        },
      }),
    }]);
    expect(scope).toEqual({ workspace_code: "ws_ep", ad_account_id: "act_ep" });
  });

  it("returns null when no canonical pair exists", () => {
    const scope = extractCanonicalScopeFromToolResult([{ text: JSON.stringify({ campaign_code: "cmp_1" }) }]);
    expect(scope).toBeNull();
  });
});
