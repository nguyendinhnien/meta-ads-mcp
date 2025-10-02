describe("Authentication", () => {
  it("Logs in", () => {
    cy.visit("http://localhost:3000/login/");
    cy.get('[name="username"]').type("quangdn3");
    cy.get('[name="password"]').type("12354@");
    cy.get("button").first().click();
    cy.get('img[src*="zps_icon_square_bg_white2.jpg"]').should("exist");
  });
});
