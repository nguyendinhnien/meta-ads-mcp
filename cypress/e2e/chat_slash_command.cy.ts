/// <reference types="cypress" />

describe("Chat slash commands + keyboard", () => {
  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
    cy.visit(Cypress.env("BASE_URL") + "/chat");
  });

  it("shows slash menu when typing /d", () => {
    cy.get("textarea").type("/d");
    cy.contains("/dup").should("be.visible");
    cy.contains("/duplicate").should("be.visible");
    cy.contains("/new").should("not.exist");
  });

  it("expands /dup camp_1 into Duplicate template with arg injected", () => {
    cy.get("textarea").type("/dup camp_1");
    cy.contains("/dup").click();
    cy.get("textarea").invoke("val").should("match", /Duplicate campaign camp_1/);
  });

  it("Cmd+K creates new session + focuses input", () => {
    cy.get("textarea").type("hello");
    cy.get("body").type("{meta}k");
    cy.get("textarea").should("have.value", "");
    cy.get("textarea").should("have.focus");
  });

  it("Cmd+/ opens help modal, Esc closes", () => {
    cy.get("body").type("{meta}/");
    cy.contains("Shortcuts & Commands").should("be.visible");
    cy.get("body").type("{esc}");
    cy.contains("Shortcuts & Commands").should("not.exist");
  });
});
