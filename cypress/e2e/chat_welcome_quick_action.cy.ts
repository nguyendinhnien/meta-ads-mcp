/// <reference types="cypress" />

describe("Chat welcome quick action", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
    cy.visit(Cypress.env("BASE_URL") + "/chat");
  });

  it("opens composer form on Create click (no prefill)", () => {
    cy.contains("button", "Create campaign").click();
    cy.contains("button", /build preview/i).should("be.visible");
    cy.get("textarea").invoke("val").should("not.match", /Tạo campaign UA/);
  });

  it("does not auto-send (must press Enter)", () => {
    cy.contains("button", "Edit campaign").click();
    cy.get("textarea").invoke("val").should("match", /Edit campaign/);
    cy.contains(/đang xử lý/i).should("not.exist");
  });
});
