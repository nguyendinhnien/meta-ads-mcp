import type { CrossWorkspaceGameScope, CrossWorkspaceScope } from "@/lib/types";

export type CrossWorkspaceBootstrap = {
  workspaceCode?: string;
  adAccountId?: string;
};

export type CrossWorkspaceSelection = {
  workspaceCode: string;
  adAccountId: string;
  fallbackUsed: boolean;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim() !== "");
}

function normalizeWorkspaceToAdAccounts(
  rawWorkspaceToAdAccounts: Record<string, unknown> | null,
): Record<string, string[]> {
  if (!rawWorkspaceToAdAccounts) return {};
  const out: Record<string, string[]> = {};
  for (const [workspace, adAccounts] of Object.entries(rawWorkspaceToAdAccounts)) {
    if (!workspace) continue;
    const ids = toStringArray(adAccounts);
    if (ids.length === 0) continue;
    out[workspace] = Array.from(new Set(ids));
  }
  return out;
}

function normalizeAdAccountToWorkspaces(
  rawAdToWorkspaces: Record<string, unknown> | null,
): Record<string, string[]> {
  if (!rawAdToWorkspaces) return {};
  const out: Record<string, string[]> = {};
  for (const [adAccountId, owners] of Object.entries(rawAdToWorkspaces)) {
    if (!adAccountId) continue;
    const workspaces = toStringArray(owners);
    if (workspaces.length === 0) continue;
    out[adAccountId] = Array.from(new Set(workspaces));
  }
  return out;
}

function deriveWorkspaceToAdAccountsFromOwners(
  adAccountToWorkspaces: Record<string, string[]>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [adAccountId, owners] of Object.entries(adAccountToWorkspaces)) {
    for (const workspaceCode of owners) {
      if (!out[workspaceCode]) out[workspaceCode] = [];
      if (!out[workspaceCode].includes(adAccountId)) {
        out[workspaceCode].push(adAccountId);
      }
    }
  }
  return out;
}

function deriveAdAccountToWorkspacesFromWorkspaceMap(
  workspaceToAdAccounts: Record<string, string[]>,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [workspaceCode, adAccounts] of Object.entries(workspaceToAdAccounts)) {
    for (const adAccountId of adAccounts) {
      if (!out[adAccountId]) out[adAccountId] = [];
      if (!out[adAccountId].includes(workspaceCode)) {
        out[adAccountId].push(workspaceCode);
      }
    }
  }
  return out;
}

function normalizeGames(rawGames: unknown): CrossWorkspaceGameScope[] {
  if (!Array.isArray(rawGames)) return [];
  const out: CrossWorkspaceGameScope[] = [];
  for (const item of rawGames) {
    const game = asRecord(item);
    if (!game) continue;
    const gameId = asNonEmptyString(game.game_id) ?? asNonEmptyString(game.id);
    const appName = asNonEmptyString(game.app_name) ?? asNonEmptyString(game.code);
    const scope = game.scope === "active" || game.scope === "cross_jwt" ? game.scope : null;
    if (!gameId || !appName || !scope) continue;
    const workspaceCode = asNonEmptyString(game.workspace_code) ?? undefined;
    out.push({
      game_id: gameId,
      app_name: appName,
      scope,
      ...(workspaceCode ? { workspace_code: workspaceCode } : {}),
    });
  }
  return out;
}

export function normalizeCrossWorkspaceScope(raw: unknown): CrossWorkspaceScope | undefined {
  const scope = asRecord(raw);
  if (!scope) return undefined;

  const active = asRecord(scope.active);
  let activeWorkspaceCode = asNonEmptyString(active?.workspace_code);
  let activeAdAccountId = asNonEmptyString(active?.ad_account_id);
  if (!activeWorkspaceCode || !activeAdAccountId) return undefined;

  let adAccountToWorkspaces = normalizeAdAccountToWorkspaces(asRecord(scope.ad_account_to_workspaces));
  let workspaceToAdAccounts = normalizeWorkspaceToAdAccounts(asRecord(scope.workspace_to_ad_accounts));
  if (Object.keys(workspaceToAdAccounts).length === 0 && Object.keys(adAccountToWorkspaces).length > 0) {
    workspaceToAdAccounts = deriveWorkspaceToAdAccountsFromOwners(adAccountToWorkspaces);
  }
  if (Object.keys(adAccountToWorkspaces).length === 0 && Object.keys(workspaceToAdAccounts).length > 0) {
    adAccountToWorkspaces = deriveAdAccountToWorkspacesFromWorkspaceMap(workspaceToAdAccounts);
  }

  if (Object.keys(workspaceToAdAccounts).length === 0) return undefined;

  const scopeVersion = asNonEmptyString(scope.scope_version) ?? "v2";
  const generatedAt = asNonEmptyString(scope.generated_at) ?? new Date(0).toISOString();
  let fallbackUsed = Boolean(scope.fallback_used);

  const workspaceKeys = Object.keys(workspaceToAdAccounts).sort();
  const isActiveValid =
    Boolean(activeWorkspaceCode) &&
    Boolean(activeAdAccountId) &&
    Boolean(workspaceToAdAccounts[activeWorkspaceCode]?.includes(activeAdAccountId));
  if (!isActiveValid) {
    for (const workspaceCode of workspaceKeys) {
      const adAccounts = workspaceToAdAccounts[workspaceCode] ?? [];
      if (adAccounts.length === 0) continue;
      activeWorkspaceCode = workspaceCode;
      activeAdAccountId = adAccounts[0];
      fallbackUsed = true;
      break;
    }
  }
  if (!activeWorkspaceCode || !activeAdAccountId) return undefined;

  return {
    scope_version: scopeVersion,
    active: {
      workspace_code: activeWorkspaceCode,
      ad_account_id: activeAdAccountId,
    },
    ad_account_to_workspaces: adAccountToWorkspaces,
    workspace_to_ad_accounts: workspaceToAdAccounts,
    jwt_workspaces: toStringArray(scope.jwt_workspaces),
    jwt_ad_accounts: toStringArray(scope.jwt_ad_accounts),
    games: normalizeGames(scope.games),
    fallback_used: fallbackUsed,
    generated_at: generatedAt,
  };
}

export function resolveCrossWorkspaceSelection(
  scope: CrossWorkspaceScope | undefined,
  bootstrap: CrossWorkspaceBootstrap = {},
): CrossWorkspaceSelection | null {
  if (!scope) return null;

  const workspaceToAdAccounts = scope.workspace_to_ad_accounts;
  const workspaceKeys = Object.keys(workspaceToAdAccounts).sort();
  if (workspaceKeys.length === 0) return null;

  const isValidPair = (workspaceCode: string, adAccountId: string): boolean =>
    Boolean(workspaceToAdAccounts[workspaceCode]?.includes(adAccountId));

  const bootstrapWorkspace = bootstrap.workspaceCode ?? "";
  const bootstrapAdAccount = bootstrap.adAccountId ?? "";
  if (bootstrapWorkspace && bootstrapAdAccount && isValidPair(bootstrapWorkspace, bootstrapAdAccount)) {
    return {
      workspaceCode: bootstrapWorkspace,
      adAccountId: bootstrapAdAccount,
      fallbackUsed: scope.fallback_used,
    };
  }

  const activeWorkspace = scope.active.workspace_code;
  const activeAdAccount = scope.active.ad_account_id;
  if (isValidPair(activeWorkspace, activeAdAccount)) {
    return {
      workspaceCode: activeWorkspace,
      adAccountId: activeAdAccount,
      fallbackUsed: scope.fallback_used,
    };
  }

  for (const workspaceCode of workspaceKeys) {
    const adAccounts = workspaceToAdAccounts[workspaceCode] ?? [];
    if (adAccounts.length === 0) continue;
    return {
      workspaceCode,
      adAccountId: adAccounts[0],
      fallbackUsed: true,
    };
  }

  return null;
}

export function deriveScopedGames(
  scope: CrossWorkspaceScope | undefined,
  workspaceCode: string,
): CrossWorkspaceGameScope[] {
  if (!scope) return [];
  const gamesMap = new Map<string, CrossWorkspaceGameScope>();

  const isFallback = (name: string, id: string) => {
    const trimmedName = name.trim();
    const trimmedId = id.trim();
    return trimmedName === trimmedId || /^\d+$/.test(trimmedName);
  };

  for (const game of scope.games) {
    if (game.workspace_code && game.workspace_code !== workspaceCode) continue;
    const existing = gamesMap.get(game.game_id);
    if (!existing) {
      gamesMap.set(game.game_id, game);
    } else {
      if (isFallback(existing.app_name, existing.game_id) && !isFallback(game.app_name, game.game_id)) {
        gamesMap.set(game.game_id, game);
      }
    }
  }
  return Array.from(gamesMap.values());
}
