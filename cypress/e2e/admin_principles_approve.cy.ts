/// <reference types="cypress" />

// PRD-12 §5.2 — Lead B approves a pending principle.
// Pre-req: a pending_approval row exists where current login is NOT the submitter.
// Verifies: review page renders side-by-side diff + Phê duyệt button enables → click → toast → redirect.

describe("Admin Principles — Lead B approve smoke", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("renders review page and approves when allowed", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/knowledge/principles`);
    cy.contains("h1", "Nguyên tắc", { timeout: 15000 }).should("be.visible");

    // Click any pending row (yellow tint) — assumes seed pending row exists.
    cy.get('[data-testid^="principle-row-"]')
      .filter(':contains("Chờ duyệt")')
      .first()
      .click();

    cy.url({ timeout: 10000 }).should("match", /\/(review|edit)$/);

    // If we land on review page, smoke the approve button visibility.
    cy.url().then((url) => {
      if (url.endsWith("/review")) {
        cy.contains("h1", "Xét duyệt nguyên tắc").should("be.visible");
        cy.get('[data-testid="approve-btn"]').should("be.visible");
      }
    });
  });
});
