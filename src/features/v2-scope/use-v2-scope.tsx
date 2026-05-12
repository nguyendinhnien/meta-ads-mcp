"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { deriveScopedGames, normalizeCrossWorkspaceScope, resolveCrossWorkspaceSelection } from "@/lib/cross-workspace-scope";
import type { CrossWorkspaceGameScope } from "@/lib/types";
import { useKeys } from "@/providers/keys-provider";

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
  gameOptions: CrossWorkspaceGameScope[];
  hasCrossWorkspaceScope: boolean;
  setScope: (workspaceCode: string, adAccountId?: string) => void;
};

const V2ScopeContext = createContext<V2ScopeContextValue>({
  selectedWorkspaceCode: "",
  selectedAdAccountId: "",
  workspaceOptions: [],
  adAccountOptionsByWorkspace: {},
  gameOptions: [],
  hasCrossWorkspaceScope: false,
  setScope: () => {},
});

export function V2ScopeProvider({ children }: { children: React.ReactNode }) {
  const { keys } = useKeys();
  const searchParams = useSearchParams();
  const [manualScope, setManualScope] = useState<{ workspaceCode: string; adAccountId: string } | null>(null);

  const crossScope = useMemo(
    () => normalizeCrossWorkspaceScope(keys.crossWorkspaceScope),
    [keys.crossWorkspaceScope],
  );

  const bootstrapScope = useMemo(
    () => ({
      workspaceCode: searchParams.get("workspaceCode") ?? "",
      adAccountId: searchParams.get("adAccountId") ?? "",
    }),
    [searchParams],
  );

  const resolvedSelection = useMemo(
    () => resolveCrossWorkspaceSelection(crossScope, bootstrapScope),
    [crossScope, bootstrapScope],
  );

  const workspaceOptions = useMemo<WorkspaceOption[]>(() => {
    if (!crossScope) {
      const fallbackWorkspaceCode = bootstrapScope.workspaceCode || keys.workspace?.workspaceCode || "";
      return fallbackWorkspaceCode
        ? [{ workspaceCode: fallbackWorkspaceCode, label: fallbackWorkspaceCode }]
        : [];
    }
    return Object.keys(crossScope.workspace_to_ad_accounts)
      .sort()
      .map((workspaceCode) => ({ workspaceCode, label: workspaceCode }));
  }, [crossScope, bootstrapScope.workspaceCode, keys.workspace?.workspaceCode]);

  const adAccountOptionsByWorkspace = useMemo<Record<string, AdAccountOption[]>>(() => {
    if (!crossScope) {
      const workspaceCode = bootstrapScope.workspaceCode || keys.workspace?.workspaceCode || "";
      const adAccountId = bootstrapScope.adAccountId || keys.workspace?.manageAdAccounts?.[0]?.id || "";
      if (!workspaceCode || !adAccountId) return {};
      return {
        [workspaceCode]: [{ adAccountId, label: adAccountId }],
      };
    }
    const out: Record<string, AdAccountOption[]> = {};
    for (const [workspaceCode, adAccounts] of Object.entries(crossScope.workspace_to_ad_accounts)) {
      out[workspaceCode] = adAccounts.map((adAccountId) => ({
        adAccountId,
        label: adAccountId,
      }));
    }
    return out;
  }, [crossScope, bootstrapScope.workspaceCode, bootstrapScope.adAccountId, keys.workspace]);

  const scopeFromLegacy = useMemo(() => {
    const workspaceCode = bootstrapScope.workspaceCode || keys.workspace?.workspaceCode || "";
    const adAccountId =
      bootstrapScope.adAccountId || keys.workspace?.manageAdAccounts?.[0]?.id || "";
    if (!workspaceCode || !adAccountId) return null;
    return { workspaceCode, adAccountId };
  }, [bootstrapScope.workspaceCode, bootstrapScope.adAccountId, keys.workspace]);

  const selectedScope = useMemo(() => {
    if (!crossScope) return manualScope ?? scopeFromLegacy;

    const active = manualScope ?? resolvedSelection;
    if (!active) return null;
    const adAccounts = crossScope.workspace_to_ad_accounts[active.workspaceCode] ?? [];
    if (adAccounts.includes(active.adAccountId)) return active;
    if (adAccounts.length === 0) return resolvedSelection;
    return { workspaceCode: active.workspaceCode, adAccountId: adAccounts[0] };
  }, [crossScope, manualScope, resolvedSelection, scopeFromLegacy]);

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

  const gameOptions = useMemo(() => {
    if (crossScope && selectedScope?.workspaceCode) {
      return deriveScopedGames(crossScope, selectedScope.workspaceCode);
    }
    return [];
  }, [crossScope, selectedScope?.workspaceCode]);

  // Keep URL query in sync for deep-link/back-compat only. The internal scope
  // state is still source-of-truth for /v2 features.
  useEffect(() => {
    if (!selectedScope?.workspaceCode || !selectedScope.adAccountId) return;
    const url = new URL(window.location.href);
    const beforeWorkspace = url.searchParams.get("workspaceCode") ?? "";
    const beforeAdAccount = url.searchParams.get("adAccountId") ?? "";
    if (
      beforeWorkspace === selectedScope.workspaceCode &&
      beforeAdAccount === selectedScope.adAccountId
    ) {
      return;
    }
    url.searchParams.set("workspaceCode", selectedScope.workspaceCode);
    url.searchParams.set("adAccountId", selectedScope.adAccountId);
    window.history.replaceState({}, "", url.toString());
  }, [selectedScope?.workspaceCode, selectedScope?.adAccountId]);

  const value = useMemo<V2ScopeContextValue>(
    () => ({
      selectedWorkspaceCode: selectedScope?.workspaceCode ?? "",
      selectedAdAccountId: selectedScope?.adAccountId ?? "",
      workspaceOptions,
      adAccountOptionsByWorkspace,
      gameOptions,
      hasCrossWorkspaceScope: Boolean(crossScope),
      setScope,
    }),
    [selectedScope, workspaceOptions, adAccountOptionsByWorkspace, gameOptions, crossScope, setScope],
  );

  return <V2ScopeContext.Provider value={value}>{children}</V2ScopeContext.Provider>;
}

export function useV2Scope() {
  return useContext(V2ScopeContext);
}

