/// <reference types="cypress" />

// PRD-12 §5.4 — admin principles list smoke.
// Validates list page renders + Vietnamese title + filter dropdown + new button.
// Full coverage = Sprint 4 W9 D8-9 QA.

describe("Admin Principles — list smoke", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
  });

  it("renders list page with Vietnamese title and toolbar", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/knowledge/principles`);
    cy.contains("h1", "Nguyên tắc", { timeout: 15000 }).should("be.visible");
    cy.get('input[aria-label="Tìm kiếm nguyên tắc..."]').should("be.visible");
    cy.contains("Tạo nguyên tắc mới").should("be.visible");
  });

  it("opens new principle form on button click", () => {
    cy.visit(`${Cypress.env("BASE_URL")}/knowledge/principles`);
    cy.contains("Tạo nguyên tắc mới", { timeout: 15000 }).click();
    cy.url().should("include", "/knowledge/principles/new");
    cy.contains("h1", "Tạo nguyên tắc mới").should("be.visible");
    cy.contains("button", "Gửi để duyệt").should("be.visible");
  });
});
