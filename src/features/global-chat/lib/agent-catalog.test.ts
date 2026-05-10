import { describe, it, expect } from "vitest";
import { AGENT_CATALOG, getAgentById, getSchedulableAgents } from "./agent-catalog";

describe("AGENT_CATALOG", () => {
  it("contains exactly 4 agents", () => {
    expect(AGENT_CATALOG).toHaveLength(4);
  });

  it("each agent has all required fields", () => {
    for (const a of AGENT_CATALOG) {
      expect(a.id).toBeTruthy();
      expect(a.displayName).toBeTruthy();
      expect(a.purpose).toBeTruthy();
      expect(a.boundary).toBeTruthy();
      expect(a.primaryCta).toBeTruthy();
      expect(a.category).toBeTruthy();
      expect(typeof a.schedulable).toBe("boolean");
      expect(Array.isArray(a.goodFor)).toBe(true);
      expect(Array.isArray(a.needs)).toBe(true);
    }
  });

  it("agent ids match the AgentId union", () => {
    const expected = ["daily_ua_manager", "budget_autopilot", "creative_testing", "generalist"];
    expect(AGENT_CATALOG.map((a) => a.id).sort()).toEqual(expected.sort());
  });
});

describe("getAgentById", () => {
  it("returns the descriptor for a known id", () => {
    expect(getAgentById("daily_ua_manager")?.displayName).toBe("Daily UA Manager");
  });

  it("returns undefined for an unknown id", () => {
    expect(getAgentById("not_an_agent")).toBeUndefined();
  });
});

describe("getSchedulableAgents", () => {
  it("returns daily_ua_manager and budget_autopilot only (PRD-04 V1)", () => {
    const ids = getSchedulableAgents().map((a) => a.id).sort();
    expect(ids).toEqual(["budget_autopilot", "daily_ua_manager"]);
  });
});
