/// <reference types="cypress" />

describe("Chat route landing", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("shows Open Chat button on / after workspace select", () => {
    cy.visit("/");
    cy.get('[data-testid="workspace-switcher"]', { timeout: 10000 }).should("exist");
    cy.contains("a", "Open Chat", { timeout: 10000 }).should("be.visible");
  });

  it("navigates to /chat and renders 3-col shell", () => {
    cy.visit("/");
    cy.contains("a", "Open Chat", { timeout: 10000 }).click();
    cy.url().should("include", "/chat");
    cy.contains("New Chat", { timeout: 10000 }).should("be.visible"); // sidebar
    cy.contains(/em có thể help anh/i).should("be.visible"); // welcome state
    cy.contains(/📋 Preview sẽ hiện ở đây/i).should("be.visible"); // preview placeholder
  });
});
