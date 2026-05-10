/// <reference types="cypress" />

describe("Sprint 7 — Agent objects in chat (post-UX-refresh)", () => {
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
          gameSlug: "pusoy",
          adAccountIds: ["act_meta_brl_main"],
          campaignIds: [],
          metricWindow: { preset: "yesterday", timezone: "Asia/Ho_Chi_Minh" },
        }),
      );
    });
    cy.reload();
  });

  it("Case A — agent chip dropdown switches to daily_ua_manager and routes ?agent=", () => {
    cy.intercept("POST", "**/api/v2/agent/chat/stream**").as("send");

    // Chip is always visible; click opens AgentSwitcherDropdown
    cy.get("button[aria-label*='Switch agent']").click();
    cy.contains("Daily UA Manager").click();

    // Chip now shows the picked specialist
    cy.contains("button[aria-label*='Switch agent']", "Daily UA Manager").should("be.visible");

    // Send a message — body should contain the new top-level fields
    cy.get("textarea").type("Tạo brief");
    cy.get("button[aria-label='Send']").click();
    cy.wait("@send").its("request").then((req) => {
      expect(req.url).to.include("agent=daily_ua_manager");
      const body = req.body as Record<string, unknown>;
      expect(body.workspace_code).to.eq(workspaceCode);
      expect(body.game_slug).to.eq("pusoy");
      expect(body.ad_account_id).to.eq("act_meta_brl_main");
    });
  });

  it("Case B — scope chips persist across reload, ✕ clears the field", () => {
    // Filled chips show name
    cy.contains("pusoy").should("be.visible");
    cy.contains("Meta BRL").should("be.visible"); // ad account chip displays account.name

    cy.reload();
    cy.contains("pusoy").should("be.visible");
    cy.contains("Meta BRL").should("be.visible");

    // Each filled chip has an inline ✕ aria-label="Clear Game" / "Clear Ad Account"
    cy.get("button[aria-label='Clear Game']").click();
    cy.contains("button[aria-label*='Add Game']", "Game").should("be.visible"); // empty state restored
    cy.contains("Meta BRL").should("be.visible"); // ad account preserved (no cascade)

    cy.get("button[aria-label='Clear Ad Account']").click();
    cy.contains("Meta BRL").should("not.exist");
  });

  it("Case C — Manage agents link routes to /agents and Schedule modal renders disabled", () => {
    cy.get("button[aria-label*='Switch agent']").click();
    cy.contains("Manage agents…").click();
    cy.url().should("include", "/agents");

    // Find the Daily UA Manager card and click its Schedule button
    cy.contains("article", "Daily UA Manager").contains("button", "Schedule").click();
    cy.contains("Lập lịch agent").should("be.visible");
    cy.contains("button", "Tạo lịch").should("be.disabled");
    cy.contains("button", "Huỷ").click();
    cy.contains("Lập lịch agent").should("not.exist");
  });
});
