/// <reference types="cypress" />

describe("Chat route landing", () => {
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("shows Open Chat button on / after workspace select", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/?workspaceCode=${workspaceCode}`);
    cy.contains("a", "Open Chat", { timeout: 15000 }).should("be.visible");
  });

  it("navigates to /chat and renders 3-col shell", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/?workspaceCode=${workspaceCode}`);
    cy.contains("a", "Open Chat", { timeout: 15000 }).click();
    cy.url().should("include", "/chat");
    cy.contains("New Chat", { timeout: 15000 }).should("be.visible"); // sidebar
    cy.contains(/em có thể help anh/i).should("be.visible"); // welcome state
    cy.contains(/📋 Preview sẽ hiện ở đây/i).should("be.visible"); // preview placeholder
  });
});
