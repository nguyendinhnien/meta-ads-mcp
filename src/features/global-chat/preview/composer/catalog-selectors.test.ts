import { describe, expect, it } from "vitest";
import {
  needsComposerCatalogHydration,
  selectComposerApps,
  selectComposerPages,
  selectWorkspaceContextCatalog,
} from "./catalog-selectors";

const workspace = {
  workspaceCode: "ws_1",
  manageApps: ["app_allowed", "application_allowed"],
  managePages: ["page_allowed"],
  manageGames: ["game_1"],
  manageCountries: ["US"],
};

describe("composer catalog selectors", () => {
  it("filters apps by workspace manageApps and app workspace membership", () => {
    const apps = selectComposerApps({
      workspace,
      apps: [
        {
          appCode: "app_allowed",
          applicationId: "application_a",
          name: "Allowed by code",
          platform: "Android",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          haveEvent: 1,
        },
        {
          appCode: "app_b",
          applicationId: "application_allowed",
          name: "Allowed by application id",
          platform: "iOS",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          haveEvent: 0,
        },
        {
          appCode: "app_other",
          applicationId: "application_other",
          name: "Other workspace app",
          platform: "Android",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          haveEvent: 1,
        },
        {
          appCode: "app_wrong_workspace",
          applicationId: "application_allowed",
          name: "Wrong workspace app",
          platform: "Android",
          workspaceCode: "ws_2",
          manageWorkspaces: ["ws_2"],
          haveEvent: 1,
        },
      ],
    }, "ws_1");

    expect(apps.map((app) => app.code)).toEqual(["app_allowed", "app_b"]);
  });

  it("filters pages by workspace managePages and page workspace membership", () => {
    const pages = selectComposerPages({
      workspace,
      pages: [
        {
          pageCode: "page_code_a",
          pageId: "page_allowed",
          name: "Allowed page",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
        },
        {
          pageCode: "page_code_b",
          pageId: "page_other",
          name: "Other page",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
        },
        {
          pageCode: "page_code_c",
          pageId: "page_allowed",
          name: "Wrong workspace page",
          workspaceCode: "ws_2",
          manageWorkspaces: ["ws_2"],
        },
      ],
    }, "ws_1");

    expect(pages.map((page) => page.code)).toEqual(["page_code_a"]);
  });

  it("builds agent workspace context from the same workspace-filtered catalog", () => {
    const context = selectWorkspaceContextCatalog({
      workspace,
      games: [
        { appNameID: "game_1", appName: "Allowed game" },
        { appNameID: "game_2", appName: "Other game" },
      ],
      countries: [
        { code: "US", name: "United States" },
        { code: "BR", name: "Brazil" },
      ],
      apps: [
        {
          appCode: "app_allowed",
          applicationId: "application_a",
          name: "Allowed app",
          platform: "Android",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          haveEvent: 1,
        },
        {
          appCode: "app_other",
          applicationId: "application_other",
          name: "Other app",
          platform: "Android",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          haveEvent: 1,
        },
      ],
      pages: [
        {
          pageCode: "page_code_a",
          pageId: "page_allowed",
          name: "Allowed page",
          workspaceCode: "ws_1",
          manageWorkspaces: ["ws_1"],
          instagramUserId: "ig_1",
        },
      ],
    }, "ws_1");

    expect(context.games).toEqual([{ id: "game_1", name: "Allowed game" }]);
    expect(context.countries).toEqual([{ code: "US", name: "United States" }]);
    expect(context.apps.map((app) => app.code)).toEqual(["app_allowed"]);
    expect(context.pages.map((page) => page.code)).toEqual(["page_code_a"]);
  });

  it("hydrates when apps or pages are missing even if games and countries already exist", () => {
    expect(needsComposerCatalogHydration({
      games: [{ appNameID: "game_1", appName: "Allowed game" }],
      countries: [{ code: "US", name: "United States" }],
      apps: [],
      pages: [{ pageCode: "page_code_a", pageId: "page_allowed", name: "Allowed page" }],
    })).toBe(true);
  });
});
