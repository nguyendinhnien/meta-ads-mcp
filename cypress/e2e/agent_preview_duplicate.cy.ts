/// <reference types="cypress" />

describe("Agent preview — Duplicate with clarification", () => {
  const webUrl = Cypress.env("BASE_URL");
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";
  const adAccountId = "301031781327416";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${webUrl}/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
  });

  it("blocks on clarification modal until user picks, then renders mapping", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", (req) => {
      const body = req.body as { clarification_response?: unknown };
      if (body.clarification_response) {
        req.reply({
          statusCode: 200,
          headers: { "content-type": "text/event-stream" },
          body: buildDuplicateArtifactStream(),
        });
      } else {
        req.reply({
          statusCode: 200,
          headers: { "content-type": "text/event-stream" },
          body: buildClarificationStream(),
        });
      }
    }).as("agentChat");

    cy.contains("Global Chat", { matchCase: false, timeout: 5000 }).first().click({ force: true });
    cy.get("textarea").first().type("copy campaign X to UK ad account{enter}");
    cy.wait("@agentChat");

    cy.contains("Agent cần anh quyết", { timeout: 5000 }).should("be.visible");
    cy.contains("UK không có").should("be.visible");

    cy.contains("label", "giữ US page").click();
    cy.contains("button", "Gửi").click();

    cy.wait("@agentChat");

    cy.contains("Source → Target Mapping").should("be.visible");
    cy.contains("Cross-account").should("be.visible");
  });
});

function buildClarificationStream(): string {
  const events = [
    {
      type: "clarification_request",
      request: {
        request_id: "req_1",
        question: "UK không có page equivalent US. Pick:",
        options: [
          { id: "keep_us", label: "giữ US page", default: true },
          { id: "skip", label: "skip page" },
        ],
        severity: "critical",
      },
    },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}

function buildDuplicateArtifactStream(): string {
  const events = [
    {
      type: "preview",
      preview: {
        kind: "risk_summary",
        preview_id: "prv_dup",
        totals: { campaigns: 1, adsets: 2, ads: 4 },
        blocked_reasons: ["cross_account_copy"],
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
        preview_id: "prv_dup",
        data: {
          op: "campaign_bundle.copy",
          source_campaign_id: "fb_1",
          changed_fields: ["currency"],
          target_ad_account_id: "act_uk",
        },
      },
    },
    {
      type: "preview",
      preview: {
        kind: "execution_plan",
        preview_id: "prv_dup",
        data: {
          surface: "fb_campaign_manage",
          action: "copy",
          creation_type: "manage-campaign",
          queue_contract: {
            log_endpoint: "/v1/queue/facebook/log/",
            queue_endpoint: "/v2/queue/facebook/",
            api_version: "v2",
          },
          audit: { payload_fingerprint: "def" },
          steps: [],
          blocked_reasons: [],
        },
      },
    },
    { type: "result", session_id: "sess_test" },
  ];
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}
