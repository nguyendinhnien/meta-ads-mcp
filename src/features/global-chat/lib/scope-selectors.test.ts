import { describe, it, expect } from "vitest";
import { selectScopeGames, selectScopeAdAccounts } from "./scope-selectors";

describe("selectScopeGames", () => {
  const games = [
    { appNameID: "1", appName: "cotuong" },
    { appNameID: "448", appName: "cacheta_br" },
    { appNameID: "479", appName: "tongits_ph" },
    { appNameID: "999", appName: "not_in_workspace" },
  ];

  it("filters games by workspace.manageGames matching appNameID", () => {
    const result = selectScopeGames({
      games,
      workspace: { manageGames: ["448", "479"], manageAdAccounts: [] },
    });
    expect(result).toEqual([
      { slug: "cacheta_br", name: "cacheta_br" },
      { slug: "tongits_ph", name: "tongits_ph" },
    ]);
  });

  it("returns full catalog when manageGames is missing", () => {
    const result = selectScopeGames({ games });
    expect(result).toHaveLength(games.length);
  });

  it("returns empty array when games catalog is missing", () => {
    expect(selectScopeGames({ workspace: { manageGames: ["448"], manageAdAccounts: [] } })).toEqual([]);
  });
});

describe("selectScopeAdAccounts", () => {
  it("maps workspace.manageAdAccounts to ScopeAdAccount shape", () => {
    const result = selectScopeAdAccounts({
      workspace: {
        manageGames: [],
        manageAdAccounts: [
          { id: "301031781327416", name: "ZPI - BD FRESHER", type: "facebook" },
          { id: "3083022490", name: "ZPI - GG", type: "google" },
        ],
      },
    });
    expect(result).toEqual([
      { id: "301031781327416", name: "ZPI - BD FRESHER", type: "facebook" },
      { id: "3083022490", name: "ZPI - GG", type: "google" },
    ]);
  });

  it("defaults missing type to empty string", () => {
    // Runtime BE sometimes returns type:"" even though the type def is strict.
    const result = selectScopeAdAccounts({
      workspace: {
        manageGames: [],
        manageAdAccounts: [{ id: "1", name: "Legacy", type: undefined as unknown as "facebook" }],
      },
    });
    expect(result[0].type).toBe("");
  });

  it("returns empty array when workspace is missing", () => {
    expect(selectScopeAdAccounts({})).toEqual([]);
  });
});
