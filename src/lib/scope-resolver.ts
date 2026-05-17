import type { CrossWorkspaceGameScope, CrossWorkspaceScope, GameConfig } from "@/lib/types";

export type ScopeHint = {
  workspace_code?: string;
  ad_account_id?: string;
  game_id?: string;
  game_slug?: string;
};

export type FallbackField = "workspace" | "ad_account" | "game";

export type ResolvedScope = {
  workspace_code: string;
  ad_account_id: string;
  game_id?: string;
  game_slug?: string;
  fallback_used: boolean;
  fallback_fields: FallbackField[];
};

export type ScopeResolveOptions = {
  legacyGames?: GameConfig[];
  preferredWorkspaceCode?: string;
};

type GameRecord = { game_id: string; game_slug: string; workspace_code?: string };

function findCrossGame(
  games: CrossWorkspaceGameScope[],
  hint: Pick<ScopeHint, "game_id" | "game_slug">,
): CrossWorkspaceGameScope | undefined {
  if (hint.game_id) {
    const byId = games.find((g) => g.game_id === hint.game_id);
    if (byId) return byId;
  }
  if (hint.game_slug) {
    return games.find((g) => g.app_name === hint.game_slug);
  }
  return undefined;
}

function findLegacyGame(
  games: GameConfig[],
  hint: Pick<ScopeHint, "game_id" | "game_slug">,
): GameConfig | undefined {
  if (hint.game_id) {
    const byId = games.find((g) => g.appNameID === hint.game_id);
    if (byId) return byId;
  }
  if (hint.game_slug) {
    return games.find((g) => g.appName === hint.game_slug);
  }
  return undefined;
}

// Resolves a (workspace, ad_account, game) triple from a partial hint against
// the user's cross-workspace scope. Defense-in-depth for deeplinks and BE
// calls: an invalid pair is reinterpreted to the nearest valid one, with
// `fallback_fields` flagging which inputs were dropped so callers can warn /
// telemeter. Returns null only when the user has zero workspace access.
//
// Fallback semantics — a field appears in `fallback_fields` when the resolver
// could NOT honor a hint the caller provided (or implied):
//   - "workspace": hint workspace_code wasn't in workspace_to_ad_accounts
//   - "game":      game hint couldn't be found, or its workspace_code
//                  conflicted with the chosen workspace (workspace wins)
//   - "ad_account": ad hint not in chosen workspace OR caller constrained
//                  workspace (via hint.workspace_code or scoped game) but
//                  didn't supply ad_account OR workspace itself fell back
export function resolveScope(
  crossScope: CrossWorkspaceScope | undefined,
  hint: ScopeHint,
  options: ScopeResolveOptions = {},
): ResolvedScope | null {
  if (!crossScope) return null;

  const workspaceMap = crossScope.workspace_to_ad_accounts;
  const workspaceKeys = Object.keys(workspaceMap).sort();
  if (workspaceKeys.length === 0) return null;

  const ownersForAdAccount = (adAccountId: string): string[] => {
    const fromScope = crossScope.ad_account_to_workspaces[adAccountId] ?? [];
    const validFromScope = fromScope.filter((workspaceCode) =>
      workspaceMap[workspaceCode]?.includes(adAccountId),
    );
    if (validFromScope.length > 0) return validFromScope;
    return workspaceKeys.filter((workspaceCode) =>
      workspaceMap[workspaceCode]?.includes(adAccountId),
    );
  };

  const fallbackFields: FallbackField[] = [];
  const pushFallback = (f: FallbackField) => {
    if (!fallbackFields.includes(f)) fallbackFields.push(f);
  };

  let resolvedGame: GameRecord | undefined;
  const hasGameHint = Boolean(hint.game_id || hint.game_slug);
  if (hasGameHint) {
    const crossMatch = findCrossGame(crossScope.games, hint);
    if (crossMatch) {
      resolvedGame = {
        game_id: crossMatch.game_id,
        game_slug: crossMatch.app_name,
        workspace_code: crossMatch.workspace_code,
      };
    } else if (options.legacyGames) {
      const legacyMatch = findLegacyGame(options.legacyGames, hint);
      if (legacyMatch) {
        resolvedGame = {
          game_id: legacyMatch.appNameID,
          game_slug: legacyMatch.appName,
        };
      }
    }
    if (!resolvedGame) pushFallback("game");
  }

  const pickActiveOrFirst = (): string => {
    const activeWs = crossScope.active.workspace_code;
    if (activeWs && workspaceMap[activeWs]) return activeWs;
    return workspaceKeys[0];
  };

  let workspace_code: string;
  let workspaceConstrainedByHint = false;
  if (hint.workspace_code) {
    if (workspaceMap[hint.workspace_code]) {
      workspace_code = hint.workspace_code;
      workspaceConstrainedByHint = true;
    } else {
      pushFallback("workspace");
      workspace_code = pickActiveOrFirst();
    }
  } else if (hint.ad_account_id) {
    const owners = ownersForAdAccount(hint.ad_account_id);
    if (owners.length > 0) {
      workspace_code =
        owners.length > 1 && options.preferredWorkspaceCode && owners.includes(options.preferredWorkspaceCode)
          ? options.preferredWorkspaceCode
          : owners[0];
      workspaceConstrainedByHint = true;
    } else if (resolvedGame?.workspace_code && workspaceMap[resolvedGame.workspace_code]) {
      workspace_code = resolvedGame.workspace_code;
      workspaceConstrainedByHint = true;
    } else {
      workspace_code = pickActiveOrFirst();
    }
  } else if (resolvedGame?.workspace_code && workspaceMap[resolvedGame.workspace_code]) {
    workspace_code = resolvedGame.workspace_code;
    workspaceConstrainedByHint = true;
  } else {
    workspace_code = pickActiveOrFirst();
  }

  if (resolvedGame?.workspace_code && resolvedGame.workspace_code !== workspace_code) {
    resolvedGame = undefined;
    pushFallback("game");
  }

  const wsAccounts = workspaceMap[workspace_code] ?? [];
  let ad_account_id: string;
  if (hint.ad_account_id) {
    const adInChosenWs = wsAccounts.includes(hint.ad_account_id);
    ad_account_id = adInChosenWs ? hint.ad_account_id : (wsAccounts[0] ?? "");
    if (!adInChosenWs || fallbackFields.includes("workspace")) {
      pushFallback("ad_account");
    }
  } else {
    ad_account_id = wsAccounts[0] ?? "";
    if (workspaceConstrainedByHint || fallbackFields.includes("workspace")) {
      pushFallback("ad_account");
    }
  }

  if (!ad_account_id) return null;

  const result: ResolvedScope = {
    workspace_code,
    ad_account_id,
    fallback_used: fallbackFields.length > 0,
    fallback_fields: fallbackFields,
  };
  if (resolvedGame) {
    result.game_id = resolvedGame.game_id;
    result.game_slug = resolvedGame.game_slug;
  }
  return result;
}
