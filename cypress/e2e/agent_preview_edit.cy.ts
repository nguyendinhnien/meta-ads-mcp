/// <reference types="cypress" />

describe("Agent preview — Edit happy path", () => {
  const webUrl = Cypress.env("BASE_URL");
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";
  const adAccountId = "301031781327416";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${webUrl}/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
  });

  it("renders Edit preview with 3 zones when SSE emits edit artifacts", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      req.reply({
        statusCode: 200,
        headers: { "content-type": "text/event-stream" },
        body: buildEditSseStream(),
      });
    }).as("agentChat");

    // Test is structural: depends on actual chat-open + chat-input UI elements.
    // If selectors don't match live UI, test fails and requires test-id attributes.
    cy.contains("Global Chat", { matchCase: false, timeout: 5000 })
      .first()
      .click({ force: true });

    cy.get("textarea").first().type("tăng budget 50% adset X{enter}");
    cy.wait("@agentChat");

    // Verify zone titles render
    cy.contains("What Changed").should("be.visible");
    cy.contains("Risk Assessment").should("be.visible");
    cy.contains("daily_budget").should("be.visible");

    // Verify confirm button enabled
    cy.contains("button", /Confirm.*Publish/i).should("be.visible").and("not.be.disabled");
  });
});

function buildEditSseStream(): string {
  const events = [
    {
      type: "preview",
      preview: {
        kind: "risk_summary",
        preview_id: "prv_test",
        totals: { campaigns: 1, adsets: 1, ads: 0 },
        blocked_reasons: [],
        threshold_profile: "conservative",
        drift_status: "clean",
        auto_run_eligible: false,
        budget_deltas: [],
      },
    },
    {
      type: "preview",
      preview: {
        kind: "campaign_diff",
        preview_id: "prv_test",
        data: {
          op: "campaign_bundle.edit",
          source_campaign_id: "fb_1",
          changed_fields: ["daily_budget"],
          campaign_patch: {},
          adset_patches: [
            { source_adset_id: "as_1", action: "update", fields: { daily_budget: 75 } },
          ],
        },
      },
    },
    {
      type: "preview",
      preview: {
        kind: "execution_plan",
        preview_id: "prv_test",
        data: {
          surface: "fb_campaign_manage",
          action: "edit",
          creation_type: "",
          queue_contract: {
            log_endpoint: "/v1/queue/facebook/log/",
            queue_endpoint: "/v2/queue/facebook/",
            api_version: "v2",
          },
          audit: { payload_fingerprint: "abc" },
          steps: ["refetch_source", "apply_semantic_patch", "await_follow_up"],
          blocked_reasons: [],
        },
      },
    },
    { type: "result", session_id: "sess_test" },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}
