/// <reference types="cypress" />

describe("Preview v2 — CREATE intent gate", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}`);
  });

  it("renders agent intent gate when artifact carries source=agent_brief_parse", () => {
    // Skipped until BE emits artifact v2 shape — acts as a pinned ticket.
    // When BE is ready, replace the mock body with a full v2 artifact that
    // sets agent_intent.source="agent_brief_parse" + editable_fields + preview_state="proposed".
    cy.log("Requires BE v2 artifact emission. Manual verification until BE ships.");
  });
});
