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
    if (crossScope && selectedScope?.workspaceCode) {
      return deriveScopedGames(crossScope, selectedScope.workspaceCode);
    }
    return [];
  }, [crossScope, selectedScope?.workspaceCode]);

  const allGameOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: CrossWorkspaceGameScope[] = [];
    if (crossScope) {
      for (const game of crossScope.games) {
        const key = `${game.game_id}::${game.app_name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(game);
      }
    }

    // Fallback/merge path: some environments may return an incomplete
    // cross_workspace_scope.games list. Merge user-managed games from the
    // legacy general-data catalog so Smart Dashboard doesn't drop options.
    const legacyManagedGameIds = new Set(keys.userInfo?.manageGames ?? []);
    for (const game of keys.games ?? []) {
      if (!legacyManagedGameIds.has(game.appNameID)) continue;
      const key = `${game.appNameID}::${game.appName}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        game_id: game.appNameID,
        app_name: game.appName,
        scope: "cross_jwt",
      });
    }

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
