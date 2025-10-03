describe("Campaigns", () => {
  const webUrl = Cypress.env("BASE_URL");
  const username = Cypress.env("USERNAME");
  const password = Cypress.env("PASSWORD");

  beforeEach(() => {
    cy.login(username, password);
  });

  it("Campaign list page", () => {
    cy.visit(webUrl);
    // delay for 1s
    cy.wait(1000);
    cy.get("a").contains("Goto Workspace").click();

    cy.get("a").contains("Facebook Ad").should("exist");

    cy.visit(webUrl + "/?workspaceCode=workspace_xd6ydywv6xk6wgyth9r5wson7");

    // delay for 1s
    cy.wait(1000);
    cy.get("a").contains("Goto Workspace").click();

    cy.get("button").contains("List Campaigns").click();
    cy.wait(1000);
    cy.get(".campaign_name").should("exist");
  });
  it("Approval Workflow page", () => {
    cy.visit(
      webUrl +
        "/fb/approval-workflow/?workspaceCode=workspace_xd6ydywv6xk6wgyth9r5wson7&adAccountId=301031781327416",
    );
    cy.get("a").contains("Approval Workflow").click();

    cy.get("span").contains("Approval Workflow").should("exist");
  });
});
