/// <reference types="cypress" />

describe("Chat publish confirm modal", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
    cy.visit(Cypress.env("BASE_URL") + "/chat");
    cy.intercept("POST", "**/api/v1/agent/chat", {
      statusCode: 200,
      headers: { "Content-Type": "text/event-stream" },
      body: [
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "risk_summary", preview_id: "prv_test",
          auto_run_eligible: true, blocked_reasons: [], drift_status: "clean",
          threshold_profile: "conservative",
          totals: { campaigns: 2, adsets: 4, ads: 8 },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "campaign_diff", preview_id: "prv_test",
          data: { op: "campaign_bundle.edit", source_campaign_id: "fb_1", changed_fields: ["daily_budget"] },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "preview", preview: {
          kind: "execution_plan", preview_id: "prv_test",
          data: {
            surface: "fb_campaign_manage", action: "edit", creation_type: "manage-campaign",
            queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
            audit: {
              preview_id: "prv_test", contract_version: "campaign_manage_v1",
              surface: "fb_campaign_manage", action: "edit", revision: 1, dirty: false,
              source_ref: { workspace_code: "ws", ad_account_id: "act_src", campaign_code: "c", campaign_platform_id: "fb_1" },
              source_ad_account_id: "act_src", target_ad_account_id: "act_tgt_test",
              changed_fields: ["daily_budget"], changed_entity_ids: [], drift_status: "clean",
              blocked_reasons: [], threshold_profile: "conservative", payload_fingerprint: "fp",
              queue_contract: { log_endpoint: "/l", queue_endpoint: "/q", creation_type: "manage-campaign" },
            },
            steps: [], blocked_reasons: [],
          },
        }})}\n\n`,
        `data: ${JSON.stringify({ type: "result", session_id: "sess_test", cost_usd: 0.01, turns: 1, duration_ms: 100, is_error: false })}\n\n`,
      ].join(""),
    }).as("agentChat");
  });

  it("opens Publish confirm modal with campaign counts", () => {
    cy.get("textarea").type("edit campaign daily_budget 50{enter}");
    cy.wait("@agentChat");
    cy.contains("button", "Publish", { timeout: 10000 }).click();
    cy.contains(/2 campaigns/).should("be.visible");
    cy.contains(/4 adsets/).should("be.visible");
    cy.contains(/8 ads/).should("be.visible");
    cy.contains(/act_tgt_test/).should("be.visible");
    cy.contains("button", "Hủy").click();
    cy.contains(/2 campaigns/).should("not.exist");
  });
});
