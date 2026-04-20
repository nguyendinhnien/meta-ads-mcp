/// <reference types="cypress" />

describe("Preview v2 — EDIT workspace render", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";
  const adAccountId = "301031781327416";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
  });

  it("renders EDIT preview workspace with intent header + diff", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      req.reply({
        statusCode: 200,
        headers: { "content-type": "text/event-stream" },
        body: [
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "risk_summary", preview_id: "cmpm_test", totals: { campaigns: 1, adsets: 1, ads: 1 }, blocked_reasons: [], threshold_profile: "conservative", drift_status: "clean", auto_run_eligible: true } })}\n\n`,
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "campaign_diff", preview_id: "cmpm_test", data: { op: "campaign_bundle.edit", source_campaign_id: "fb_1", changed_fields: ["campaigns[0].daily_budget"] } } })}\n\n`,
          `data: ${JSON.stringify({ type: "preview", preview: { kind: "execution_plan", preview_id: "cmpm_test", data: { surface: "fb_campaign_manage", action: "edit", creation_type: "manage-campaign", queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" }, audit: { preview_id: "cmpm_test", contract_version: "campaign_manage_v1", surface: "fb_campaign_manage", action: "edit", revision: 0, dirty: false, source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" }, source_ad_account_id: "act_src", target_ad_account_id: "act_tgt", changed_fields: ["daily_budget"], changed_entity_ids: [], drift_status: "clean", blocked_reasons: [], threshold_profile: "conservative", payload_fingerprint: "fp", queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" } }, steps: [], blocked_reasons: [] } } })}\n\n`,
          `data: ${JSON.stringify({ type: "result", session_id: "s", cost_usd: 0.01, turns: 1, duration_ms: 100, is_error: false })}\n\n`,
        ].join(""),
      });
    }).as("agentChat");

    cy.get("textarea").type("edit campaign budget{enter}");
    cy.wait("@agentChat");
    // Heuristic smoke: pane should show "EDIT PREVIEW" text (v1 won't)
    cy.contains(/edit preview/i, { timeout: 10000 }).should("be.visible");
  });
});
