/// <reference types="cypress" />

describe("Agent preview — V2 error message", () => {
  const webUrl = Cypress.env("BASE_URL");
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";
  const adAccountId = "301031781327416";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${webUrl}/fb/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
  });

  it("renders Vietnamese message for INVALID_CAMPAIGN_NAME_FORMAT", () => {
    cy.intercept("POST", "**/api/v1/agent/chat", {
      statusCode: 200,
      headers: { "content-type": "text/event-stream" },
      body: `data: ${JSON.stringify({
        type: "error",
        code: "INVALID_CAMPAIGN_NAME_FORMAT",
        message: "raw PHP error",
      })}\n\n`,
    }).as("agentChat");

    cy.contains("Global Chat", { matchCase: false, timeout: 5000 }).first().click({ force: true });
    cy.get("textarea").first().type("publish preview{enter}");
    cy.wait("@agentChat");

    cy.contains("11 thành phần").should("be.visible");
  });
});
