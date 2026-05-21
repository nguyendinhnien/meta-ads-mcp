import { describe, expect, it } from "vitest";
import {
  canManageKnowledgeApps,
  computeScopedAppNames,
  type ScopedAppNamesInput,
} from "./scoped-app-names";

function keysFor(
  governanceRole: string | null,
  permissionAdmin = 0,
): ScopedAppNamesInput {
  return {
    games: [
      { appNameID: "g1", appName: "tonk_us" },
      { appNameID: "g2", appName: "cacheta_br" },
      { appNameID: "g3", appName: "mahjong_jp" },
    ],
    workspace: { manageGames: ["g1", "g2"] },
    userInfo: {
      permission: { admin: permissionAdmin },
      governanceRole,
      manageGames: ["g1"],
    },
  } as unknown as ScopedAppNamesInput;
}

describe("canManageKnowledgeApps", () => {
  it("matches the Principles governance allowlist with legacy admin fallback", () => {
    expect(canManageKnowledgeApps(keysFor("admin").userInfo)).toBe(true);
    expect(canManageKnowledgeApps(keysFor("approverL1").userInfo)).toBe(true);
    expect(canManageKnowledgeApps(keysFor("approverL2").userInfo)).toBe(true);
    expect(canManageKnowledgeApps(keysFor("operator").userInfo)).toBe(false);
    expect(canManageKnowledgeApps(keysFor("member").userInfo)).toBe(false);
    expect(canManageKnowledgeApps(keysFor(null, 1).userInfo)).toBe(true);
  });
});

describe("computeScopedAppNames", () => {
  it("lets managers see the full workspace app pool", () => {
    expect([...computeScopedAppNames(keysFor("approverL1"))]).toEqual([
      "tonk_us",
      "cacheta_br",
    ]);
  });

  it("keeps non-managers limited to workspace and personal scope", () => {
    expect([...computeScopedAppNames(keysFor("operator"))]).toEqual([
      "tonk_us",
    ]);
  });
});
