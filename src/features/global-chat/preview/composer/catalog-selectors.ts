import type { AppConfig, CountryConfig, GameConfig, LimitConfig, PageConfig, WorkspaceConfig } from "@/lib/types";

type WorkspaceCatalog = Partial<Pick<
  WorkspaceConfig,
  "workspaceCode" | "manageApps" | "managePages" | "manageGames" | "manageCountries"
>>;

type CatalogInput = {
  workspace?: WorkspaceCatalog;
  games?: Array<Pick<GameConfig, "appNameID" | "appName">>;
  countries?: Array<Pick<CountryConfig, "code" | "name">>;
  apps?: Array<Partial<AppConfig> & Pick<AppConfig, "appCode" | "name">>;
  pages?: Array<Partial<PageConfig> & Pick<PageConfig, "pageCode" | "name">>;
  limits?: LimitConfig[];
};

export type ComposerCatalogApp = {
  code: string;
  name: string;
  platform?: string;
  haveEvent?: number;
};

export type ComposerCatalogPage = {
  code: string;
  name: string;
};

export function needsComposerCatalogHydration(keys: CatalogInput): boolean {
  return !keys.games?.length ||
    !keys.countries?.length ||
    !keys.apps?.length ||
    !keys.pages?.length ||
    !keys.limits?.length;
}

export function selectComposerGames(keys: CatalogInput): Array<{ id: string; name: string }> {
  const allGames = keys.games ?? [];
  const manage = keys.workspace?.manageGames;
  const source = Array.isArray(manage)
    ? allGames.filter((game) => manage.includes(game.appNameID))
    : allGames;
  return source.map((game) => ({ id: game.appNameID, name: game.appName }));
}

export function selectComposerCountries(keys: CatalogInput): Array<{ code: string; name: string }> {
  const allCountries = keys.countries ?? [];
  const manage = keys.workspace?.manageCountries;
  const source = Array.isArray(manage)
    ? allCountries.filter((country) => manage.includes(country.code))
    : allCountries;
  return source.map((country) => ({ code: country.code, name: country.name }));
}

export function selectComposerApps(keys: CatalogInput, workspaceCode: string): ComposerCatalogApp[] {
  const manage = keys.workspace?.manageApps;
  return (keys.apps ?? [])
    .filter((app) => {
      const allowedByManage = Array.isArray(manage)
        ? manage.includes(app.appCode) || (app.applicationId ? manage.includes(app.applicationId) : false)
        : true;
      return allowedByManage && belongsToWorkspace(app, workspaceCode);
    })
    .map((app) => ({
      code: app.appCode,
      name: app.name,
      platform: app.platform,
      haveEvent: app.haveEvent,
    }));
}

export function selectComposerPages(keys: CatalogInput, workspaceCode: string): ComposerCatalogPage[] {
  const manage = keys.workspace?.managePages;
  return (keys.pages ?? [])
    .filter((page) => {
      const allowedByManage = Array.isArray(manage)
        ? Boolean(page.pageId && manage.includes(page.pageId))
        : true;
      return allowedByManage && belongsToWorkspace(page, workspaceCode);
    })
    .map((page) => ({
      code: page.pageCode,
      name: page.name,
    }));
}

export function selectWorkspaceContextCatalog(keys: CatalogInput, workspaceCode: string) {
  return {
    games: selectComposerGames(keys),
    apps: selectComposerApps(keys, workspaceCode).map((app) => {
      const raw = (keys.apps ?? []).find((item) => item.appCode === app.code);
      return {
        code: app.code,
        name: app.name,
        platform: app.platform,
        application_id: raw?.applicationId,
        have_event: app.haveEvent,
      };
    }),
    pages: selectComposerPages(keys, workspaceCode).map((page) => {
      const raw = (keys.pages ?? []).find((item) => item.pageCode === page.code);
      return {
        code: page.code,
        name: page.name,
        page_id: raw?.pageId,
        instagram_user_id: raw?.instagramUserId,
      };
    }),
    countries: selectComposerCountries(keys),
  };
}

function belongsToWorkspace(item: { workspaceCode?: string; manageWorkspaces?: string[] }, workspaceCode: string): boolean {
  if (!workspaceCode) return true;
  if (Array.isArray(item.manageWorkspaces) && item.manageWorkspaces.length > 0) {
    return item.manageWorkspaces.includes(workspaceCode);
  }
  return !item.workspaceCode || item.workspaceCode === workspaceCode;
}
