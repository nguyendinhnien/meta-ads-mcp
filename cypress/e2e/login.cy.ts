describe("Authentication", () => {
  it("Logs in", () => {
    cy.visit(Cypress.env("BASE_URL") + "/login/");
    cy.get('[name="username"]').type(Cypress.env("USERNAME"));
    cy.get('[name="password"]').type(Cypress.env("PASSWORD"));
    cy.get("button").first().click();
    cy.get('img[src*="zps_icon_square_bg_white2.jpg"]').should("exist");
  });
});
