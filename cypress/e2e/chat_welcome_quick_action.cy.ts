/// <reference types="cypress" />

describe("Chat welcome quick action", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
    cy.visit(Cypress.env("BASE_URL") + "/chat");
  });

  it("prefills input with Create template on click + cursor at [tên game]", () => {
    cy.contains("button", "Create campaign").click();
    cy.get("textarea").invoke("val").should("match", /Tạo campaign UA cho game/);
    cy.get("textarea").then(($ta) => {
      const ta = $ta[0] as HTMLTextAreaElement;
      expect(ta.selectionStart).to.be.greaterThan(0);
      expect(ta.value.substring(ta.selectionStart, ta.selectionEnd)).to.equal("[tên game]");
    });
  });

  it("does not auto-send (must press Enter)", () => {
    cy.contains("button", "Edit campaign").click();
    cy.get("textarea").invoke("val").should("match", /Edit campaign/);
    cy.contains(/đang xử lý/i).should("not.exist");
  });
});
