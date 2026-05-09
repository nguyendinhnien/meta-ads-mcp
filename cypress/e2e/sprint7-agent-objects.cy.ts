/// <reference types="cypress" />

describe("Sprint 7 — Agent objects in chat", () => {
  const workspaceCode = "workspace_xd6ydywv6xk6wgyth9r5wson7";

  beforeEach(() => {
    cy.login(Cypress.env("USERNAME"), Cypress.env("PASSWORD"));
    cy.visit(`${Cypress.env("BASE_URL")}/chat?workspaceCode=${workspaceCode}`);
    cy.window().then((win) => {
      win.localStorage.setItem(
        "globalChat.agentScope",
        JSON.stringify({
          activeAgentId: "generalist",
          workspaceCode,
          gameId: "pusoy",
          adAccountIds: ["act_meta_brl_main"],
          campaignIds: [],
          metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
        }),
      );
    });
    cy.reload();
  });

  it("Case A — agent select routes ?agent=daily_ua_manager", () => {
    cy.intercept("POST", "**/api/v2/agent/chat/stream**").as("send");
    cy.contains("button", "Agents").click();
    cy.contains("Daily UA Manager").parent().contains("button", "Use in chat").click();
    cy.contains("Daily UA Manager").should("be.visible");
    cy.get("textarea").type("Tạo brief");
    cy.contains("button", /Send|Gửi/).click();
    cy.wait("@send").its("request").then((req) => {
      expect(req.url).to.include("agent=daily_ua_manager");
      const body = req.body as Record<string, unknown>;
      expect(body.workspace_code).to.eq(workspaceCode);
      expect(body.game_id).to.eq("pusoy");
      expect(body.ad_account_id).to.eq("act_meta_brl_main");
    });
  });

  it("Case B — scope chips persist + cascade clear", () => {
    cy.contains("Workspace:").should("be.visible");
    cy.contains("Game: pusoy").should("be.visible");
    cy.reload();
    cy.contains("Workspace:").should("be.visible");
    cy.contains("Game: pusoy").should("be.visible");

    cy.contains("Workspace:").parent().find("[aria-label^='Bỏ Workspace']").click();
    cy.contains("Workspace:").should("not.exist");
    cy.contains("Game:").should("not.exist");
    cy.contains("Ad Account:").should("not.exist");
  });

  it("Case C — schedule modal disabled state", () => {
    cy.contains("button", "Agents").click();
    cy.contains("Daily UA Manager").parent().contains("button", "Schedule").click();
    cy.contains("Lập lịch agent").should("be.visible");
    cy.contains("button", "Tạo lịch").should("be.disabled");
    cy.contains("button", "Huỷ").click();
    cy.contains("Lập lịch agent").should("not.exist");
  });
});
