import type { GameConfig, WorkspaceConfig } from "@/lib/types";

export type ScopeGame = { slug: string; name: string };
export type ScopeAdAccount = { id: string; name: string; type: string };

type ScopeKeysInput = {
  games?: Pick<GameConfig, "appNameID" | "appName">[];
  workspace?: Pick<WorkspaceConfig, "manageGames" | "manageAdAccounts">;
};

/**
 * Workspace `manageGames` is a list of `GameConfig.appNameID` (numeric
 * internal game ids — e.g. "448"), NOT FB application_ids and NOT app slugs.
 * Resolve through `keys.games` to get the human-readable `appName`, which
 * IS the slug the BE accepts on the wire as `game_name` (e.g. "cacheta_br").
 */
export function selectScopeGames(keys: ScopeKeysInput): ScopeGame[] {
  const allGames = keys.games ?? [];
  const manage = keys.workspace?.manageGames;
  const source = Array.isArray(manage)
    ? allGames.filter((g) => manage.includes(g.appNameID))
    : allGames;
  return source.map((g) => ({ slug: g.appName, name: g.appName }));
}

export function selectScopeAdAccounts(keys: ScopeKeysInput): ScopeAdAccount[] {
  return (keys.workspace?.manageAdAccounts ?? []).map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type ?? "",
  }));
}
