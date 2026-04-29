/// <reference types="cypress" />

// PRD-12 §5.2 — Lead A creates + submits a new principle.
// Verifies happy path: form fill → POST→PUT chain → redirect → list shows pending badge.

describe("Admin Principles — Lead A submit smoke", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("creates a draft and submits for approval", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/knowledge/principles/new`);
    cy.contains("h1", "Tạo nguyên tắc mới", { timeout: 15000 }).should("be.visible");
    cy.get("textarea")
      .first()
      .type(`Cypress smoke principle ${Date.now()} — submitted via Lead A.`);
    cy.contains("button", "Gửi để duyệt").click();
    cy.url({ timeout: 15000 }).should("match", /\/admin\/principles$/);
    cy.contains("Chờ duyệt", { timeout: 15000 }).should("exist");
  });
});
