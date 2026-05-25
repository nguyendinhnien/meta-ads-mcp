"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { deriveScopedGames, normalizeCrossWorkspaceScope, resolveCrossWorkspaceSelection } from "@/lib/cross-workspace-scope";
import { resolveScope as resolveScopeCore, type ResolvedScope, type ScopeHint } from "@/lib/scope-resolver";
import type { CrossWorkspaceGameScope } from "@/lib/types";
import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";

type WorkspaceOption = {
  workspaceCode: string;
  label: string;
};

type AdAccountOption = {
  adAccountId: string;
  label: string;
};

type V2ScopeContextValue = {
  selectedWorkspaceCode: string;
  selectedAdAccountId: string;
  workspaceOptions: WorkspaceOption[];
  adAccountOptionsByWorkspace: Record<string, AdAccountOption[]>;
  workspaceNameByCode: Record<string, string>;
  adAccountNameById: Record<string, string>;
  gameOptions: CrossWorkspaceGameScope[];
  allGameOptions: CrossWorkspaceGameScope[];
  hasCrossWorkspaceScope: boolean;
  resolveWorkspaceLabel: (workspaceCode: string) => string;
  resolveAdAccountLabel: (adAccountId: string) => string;
  // Validate + complete a (workspace, ad_account, game) hint against the
  // user's cross-workspace scope. Returns the resolved triple plus
  // `fallback_fields` flagging which hint inputs we had to drop. Returns
  // null when the user has no workspace access. Use for deeplinks and BE
  // calls where the caller has partial context from a payload.
  resolveScope: (hint: ScopeHint) => ResolvedScope | null;
  setScope: (workspaceCode: string, adAccountId?: string) => void;
  // Drops the user's manual workspace override. selectedScope falls back to
  // the auto-resolved workspace (cross-scope resolution or legacy keys.workspace).
  // If neither exists, selectedWorkspaceCode becomes "" and downstream chips
  // empty out via the ScopeChips cascade effect.
  clearScope: () => void;
};

const V2ScopeContext = createContext<V2ScopeContextValue>({
  selectedWorkspaceCode: "",
  selectedAdAccountId: "",
  workspaceOptions: [],
  adAccountOptionsByWorkspace: {},
  workspaceNameByCode: {},
  adAccountNameById: {},
  gameOptions: [],
  allGameOptions: [],
  hasCrossWorkspaceScope: false,
  resolveWorkspaceLabel: (workspaceCode: string) => workspaceCode,
  resolveAdAccountLabel: (adAccountId: string) => adAccountId,
  resolveScope: () => null,
  setScope: () => {},
  clearScope: () => {},
});

export function V2ScopeProvider({ children }: { children: React.ReactNode }) {
  const { keys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();
  // null  → use auto-resolved (crossScope.resolvedSelection) or legacy fallback
  // {}    → user explicitly picked a workspace
  // "cleared" → user explicitly cleared; skip auto/legacy fallback so the
  //             WorkspaceChip can render its empty state instead of silently
  //             reverting to whatever the resolver would pick.
  const [manualScope, setManualScope] = useState<
    { workspaceCode: string; adAccountId: string } | null | "cleared"
  >(null);
  const [workspaceNameByCode, setWorkspaceNameByCode] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const fetchWorkspaceNames = async () => {
      const response = await getListWorkspaces({ position: "team", limit: 9999 });
      if (!active || !response?.workspaces || !Array.isArray(response.workspaces)) return;
      const mapping: Record<string, string> = {};
      for (const workspace of response.workspaces) {
        if (!workspace?.workspaceCode) continue;
        mapping[workspace.workspaceCode] = workspace.name || workspace.workspaceCode;
      }
      setWorkspaceNameByCode(mapping);
    };
    fetchWorkspaceNames();
    return () => {
      active = false;
    };
  }, []);

  const adAccountNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const account of keys.workspace?.manageAdAccounts ?? []) {
      if (!account?.id) continue;
      map[account.id] = account.name || account.id;
    }
    for (const account of keys.adAccounts ?? []) {
      if (!account?.adAccountId) continue;
      map[account.adAccountId] = account.adAccountName || account.adAccountId;
    }
    return map;
  }, [keys.adAccounts, keys.workspace?.manageAdAccounts]);

  const resolveWorkspaceLabel = useCallback(
    (workspaceCode: string) => workspaceNameByCode[workspaceCode] || workspaceCode,
    [workspaceNameByCode],
  );

  const resolveAdAccountLabel = useCallback(
    (adAccountId: string) => adAccountNameById[adAccountId] || adAccountId,
    [adAccountNameById],
  );

  const crossScope = useMemo(
    () => normalizeCrossWorkspaceScope(keys.crossWorkspaceScope),
    [keys.crossWorkspaceScope],
  );

  const resolvedSelection = useMemo(
    () => resolveCrossWorkspaceSelection(crossScope, { workspaceCode: "", adAccountId: "" }),
    [crossScope],
  );

  const workspaceOptions = useMemo<WorkspaceOption[]>(() => {
    if (!crossScope) {
      const fallbackWorkspaceCode = keys.workspace?.workspaceCode || "";
      return fallbackWorkspaceCode
        ? [{ workspaceCode: fallbackWorkspaceCode, label: resolveWorkspaceLabel(fallbackWorkspaceCode) }]
        : [];
    }
    return Object.keys(crossScope.workspace_to_ad_accounts)
      .sort()
      .map((workspaceCode) => ({ workspaceCode, label: resolveWorkspaceLabel(workspaceCode) }));
  }, [crossScope, keys.workspace?.workspaceCode, resolveWorkspaceLabel]);

  const adAccountOptionsByWorkspace = useMemo<Record<string, AdAccountOption[]>>(() => {
    if (!crossScope) {
      const workspaceCode = keys.workspace?.workspaceCode || "";
      const legacyAdAccounts = keys.workspace?.manageAdAccounts ?? [];
      if (!workspaceCode || legacyAdAccounts.length === 0) return {};
      return {
        [workspaceCode]: legacyAdAccounts.map((account) => ({
          adAccountId: account.id,
          label: resolveAdAccountLabel(account.id),
        })),
      };
    }
    const outByWorkspace = new Map<string, Map<string, AdAccountOption>>();

    const ensureWorkspaceBucket = (workspaceCode: string) => {
      if (!workspaceCode) return null;
      const existing = outByWorkspace.get(workspaceCode);
      if (existing) return existing;
      const created = new Map<string, AdAccountOption>();
      outByWorkspace.set(workspaceCode, created);
      return created;
    };

    const addOption = (workspaceCode: string, adAccountId: string) => {
      if (!workspaceCode || !adAccountId) return;
      const bucket = ensureWorkspaceBucket(workspaceCode);
      if (!bucket || bucket.has(adAccountId)) return;
      bucket.set(adAccountId, {
        adAccountId,
        label: resolveAdAccountLabel(adAccountId),
      });
    };

    for (const [workspaceCode, adAccounts] of Object.entries(crossScope.workspace_to_ad_accounts)) {
      for (const adAccountId of adAccounts) {
        addOption(workspaceCode, adAccountId);
      }
    }

    for (const [adAccountId, workspaces] of Object.entries(crossScope.ad_account_to_workspaces)) {
      for (const workspaceCode of workspaces) {
        addOption(workspaceCode, adAccountId);
      }
    }

    const legacyWorkspaceCode = keys.workspace?.workspaceCode || "";
    if (legacyWorkspaceCode) {
      for (const account of keys.workspace?.manageAdAccounts ?? []) {
        addOption(legacyWorkspaceCode, account.id);
      }
    }

    const out: Record<string, AdAccountOption[]> = {};
    for (const [workspaceCode, optionsMap] of outByWorkspace.entries()) {
      out[workspaceCode] = Array.from(optionsMap.values()).sort((a, b) => a.label.localeCompare(b.label));
    }
    return out;
  }, [crossScope, keys.workspace, resolveAdAccountLabel]);

  const scopeFromLegacy = useMemo(() => {
    const workspaceCode = keys.workspace?.workspaceCode || "";
    const adAccountId = keys.workspace?.manageAdAccounts?.[0]?.id || "";
    if (!workspaceCode || !adAccountId) return null;
    return { workspaceCode, adAccountId };
  }, [keys.workspace]);

  const selectedScope = useMemo(() => {
    if (manualScope === "cleared") return null;
    if (!crossScope) return manualScope ?? scopeFromLegacy;

    const active = manualScope ?? resolvedSelection;
    if (!active) return null;
    const adAccounts = crossScope.workspace_to_ad_accounts[active.workspaceCode] ?? [];
    if (adAccounts.includes(active.adAccountId)) return active;
    if (adAccounts.length === 0) return resolvedSelection;
    return { workspaceCode: active.workspaceCode, adAccountId: adAccounts[0] };
  }, [crossScope, manualScope, resolvedSelection, scopeFromLegacy]);

  const resolveScope = useCallback(
    (hint: ScopeHint) =>
      resolveScopeCore(crossScope, hint, {
        legacyGames: keys.games ?? [],
        preferredWorkspaceCode: selectedScope?.workspaceCode,
      }),
    [crossScope, keys.games, selectedScope?.workspaceCode],
  );

  const setScope = useCallback(
    (workspaceCode: string, adAccountId?: string) => {
      if (!workspaceCode) return;
      if (!crossScope) {
        if (!adAccountId) return;
        setManualScope({ workspaceCode, adAccountId });
        return;
      }
      const adAccounts = crossScope.workspace_to_ad_accounts[workspaceCode] ?? [];
      if (adAccounts.length === 0) return;
      const pickedAdAccount =
        adAccountId && adAccounts.includes(adAccountId) ? adAccountId : adAccounts[0];
      setManualScope({ workspaceCode, adAccountId: pickedAdAccount });
    },
    [crossScope],
  );

  const clearScope = useCallback(() => {
    setManualScope("cleared");
  }, []);

  const gameOptions = useMemo(() => {
    if (!crossScope || !selectedScope?.workspaceCode) return [];
    
    const rawScopedGames = deriveScopedGames(crossScope, selectedScope.workspaceCode);
    
    const legacyFriendlyNames = new Map<string, string>();
    for (const game of keys.games ?? []) {
      const id = String(game.appNameID).trim();
      const name = String(game.appName).trim();
      const isFallbackName = id === name || /^\d+$/.test(name);
      if (id && name && !isFallbackName) {
        legacyFriendlyNames.set(id, name);
      }
    }

    const isFallback = (name: string, id: string) => {
      const trimmedName = name.trim();
      const trimmedId = id.trim();
      return trimmedName === trimmedId || /^\d+$/.test(trimmedName);
    };

    return rawScopedGames.map((game) => {
      const friendlyName = legacyFriendlyNames.get(String(game.game_id));
      if (friendlyName && isFallback(game.app_name, game.game_id)) {
        return {
          ...game,
          app_name: friendlyName,
        };
      }
      return game;
    });
  }, [crossScope, selectedScope?.workspaceCode, keys.games]);

  const allGameOptions = useMemo(() => {
    const gamesMap = new Map<string, CrossWorkspaceGameScope>();

    // 1. Build friendly names map from legacy database catalog (with string normalization)
    const friendlyNames = new Map<string, string>();
    for (const game of keys.games ?? []) {
      const id = String(game.appNameID).trim();
      const name = String(game.appName).trim();
      const isFallbackName = id === name || /^\d+$/.test(name);
      if (id && name && !isFallbackName) {
        friendlyNames.set(id, name);
      }
    }

    const isFallback = (name: string, id: string) => {
      const trimmedName = name.trim();
      const trimmedId = id.trim();
      return trimmedName === trimmedId || /^\d+$/.test(trimmedName);
    };

    const getWorkspaceCodes = (game: CrossWorkspaceGameScope | undefined) => {
      if (!game) return [];
      const codes = new Set<string>();
      if (game.workspace_code) codes.add(game.workspace_code);
      for (const code of game.workspace_codes ?? []) {
        if (code) codes.add(code);
      }
      return Array.from(codes);
    };

    const mergeGame = (game: CrossWorkspaceGameScope) => {
      const gameIdStr = String(game.game_id).trim();
      if (!gameIdStr) return;

      const friendlyName = friendlyNames.get(gameIdStr);
      const normalizedGame =
        friendlyName && isFallback(game.app_name, game.game_id)
          ? { ...game, app_name: friendlyName }
          : game;
      const existing = gamesMap.get(gameIdStr);
      const workspaceCodes = Array.from(
        new Set([...getWorkspaceCodes(existing), ...getWorkspaceCodes(normalizedGame)]),
      );

      if (!existing) {
        gamesMap.set(gameIdStr, {
          ...normalizedGame,
          ...(workspaceCodes.length > 0 ? { workspace_codes: workspaceCodes } : {}),
        });
        return;
      }

      const shouldUpgradeName =
        isFallback(existing.app_name, existing.game_id) &&
        !isFallback(normalizedGame.app_name, normalizedGame.game_id);
      const base = shouldUpgradeName ? normalizedGame : existing;

      gamesMap.set(gameIdStr, {
        ...base,
        ...(workspaceCodes.length > 0 ? { workspace_codes: workspaceCodes } : {}),
      });
    };

    // 2. Populate from crossScope.games and upgrade fallback names if a friendly name exists
    if (crossScope) {
      for (const game of crossScope.games) {
        mergeGame(game);
      }
    }

    // 3. Fallback/merge path: add games from legacy catalog that are managed but missing
    const legacyManagedGameIds = new Set(
      (keys.userInfo?.manageGames ?? []).map((id) => String(id).trim())
    );
    for (const game of keys.games ?? []) {
      const gameIdStr = String(game.appNameID).trim();
      if (!legacyManagedGameIds.has(gameIdStr)) continue;
      
      const existing = gamesMap.get(gameIdStr);
      if (!existing) {
        gamesMap.set(gameIdStr, {
          game_id: gameIdStr,
          app_name: game.appName,
          scope: "cross_jwt",
        });
      }
    }

    const out = Array.from(gamesMap.values());
    out.sort((a, b) => a.app_name.localeCompare(b.app_name));
    return out;
  }, [crossScope, keys.userInfo?.manageGames, keys.games]);

  const value = useMemo<V2ScopeContextValue>(
    () => ({
      selectedWorkspaceCode: selectedScope?.workspaceCode ?? "",
      selectedAdAccountId: selectedScope?.adAccountId ?? "",
      workspaceOptions,
      adAccountOptionsByWorkspace,
      workspaceNameByCode,
      adAccountNameById,
      gameOptions,
      allGameOptions,
      hasCrossWorkspaceScope: Boolean(crossScope),
      resolveWorkspaceLabel,
      resolveAdAccountLabel,
      resolveScope,
      setScope,
      clearScope,
    }),
    [
      selectedScope,
      workspaceOptions,
      adAccountOptionsByWorkspace,
      workspaceNameByCode,
      adAccountNameById,
      gameOptions,
      allGameOptions,
      crossScope,
      resolveWorkspaceLabel,
      resolveAdAccountLabel,
      resolveScope,
      setScope,
      clearScope,
    ],
  );

  return <V2ScopeContext.Provider value={value}>{children}</V2ScopeContext.Provider>;
}

export function useV2Scope() {
  return useContext(V2ScopeContext);
}
