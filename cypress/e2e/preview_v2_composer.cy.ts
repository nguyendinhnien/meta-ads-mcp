/// <reference types="cypress" />

describe("Preview v2 — composer form", () => {
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(username, password);
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}`);
  });

  it("Welcome Create quick action opens composer in preview pane", () => {
    cy.contains("button", /create campaign/i).click();
    cy.contains("button", /build preview/i).should("be.visible");
    cy.get("#game").should("exist");
    cy.get("#market").should("exist");
  });

  it("Build preview disabled until required filled", () => {
    cy.contains("button", /create campaign/i).click();
    cy.contains("button", /build preview/i).should("be.disabled");
  });
});
