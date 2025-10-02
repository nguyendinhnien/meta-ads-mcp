describe("Campaigns", () => {
  it("View list page", () => {
    cy.visit("http://localhost:3000/login/");
    cy.get('[name="username"]').type("quangdn3");
    cy.get('[name="password"]').type("12354@");
    cy.get("button").first().click();
    cy.get('img[src*="zps_icon_square_bg_white2.jpg"]').should("exist");
    // delay for 1s
    cy.wait(1000);
    cy.get("a").contains("Goto Workspace").click();

    cy.get("a").contains("Facebook Ad").should("exist");

    cy.visit("http://localhost:3000/?workspaceCode=workspace_xd6ydywv6xk6wgyth9r5wson7");

    // delay for 1s
    cy.wait(1000);
    cy.get("a").contains("Goto Workspace").click();

    cy.get("button").contains("List Campaigns").click();

    cy.get(".campaign_name").should("exist");
  });
});
