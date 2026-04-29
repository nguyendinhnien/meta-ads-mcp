/// <reference types="cypress" />

// PRD-12 §5.5 — same-user 2-person gate.
// Lead A who submitted a pending principle navigates to its review page →
// Phê duyệt button must be disabled with the same-user tooltip note visible.

describe("Admin Principles — same-user 2-person gate smoke", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("disables Approve button when current user submitted the pending edit", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/knowledge/principles/new`);
    cy.contains("h1", "Tạo nguyên tắc mới", { timeout: 15000 }).should("be.visible");
    const text = `SameUser Gate ${Date.now()} — must NOT be self-approvable.`;
    cy.get("textarea").first().type(text);
    cy.contains("button", "Gửi để duyệt").click();
    cy.url({ timeout: 15000 }).should("match", /\/admin\/principles$/);

    cy.contains(text.slice(0, 40))
      .closest('[data-testid^="principle-row-"]')
      .click();

    // Land on edit (since current user IS the submitter, list routes here)
    // OR review (if backend assigned current user as approver — unlikely but
    // covered by both branches: both must guard the approve action).
    cy.url({ timeout: 10000 }).should("match", /\/(review|edit)$/);
    cy.url().then((url) => {
      if (url.endsWith("/review")) {
        cy.get('[data-testid="approve-btn"]').should("be.disabled");
        cy.contains("Không thể duyệt thay đổi của chính mình").should("be.visible");
      } else {
        // Edit branch: form must show pending lock banner
        cy.contains("Đang chờ duyệt").should("be.visible");
      }
    });
  });
});
