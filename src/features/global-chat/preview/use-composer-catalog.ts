"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getFbSavedAudiencesApi,
  getGeneralDataApi,
  getListWorkspacesApi,
} from "@/lib/api";
import { formatApp, formatCountry, formatGame, formatLimit, formatPage, formatWorkspace } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type { WorkspaceConfig } from "@/lib/types";
import {
  needsComposerCatalogHydration,
  selectComposerApps,
  selectComposerPages,
  type ComposerCatalogApp,
  type ComposerCatalogPage,
} from "./composer/catalog-selectors";

export type ComposerAudience = {
  id: string;
  name: string;
  // Preserved so ComposerForm can filter by selected market via the shared
  // validSavedAudiences helper (matches ChoiceWidgetBody's audience flow).
  active?: boolean;
  targeting?: unknown;
};
export type ComposerApp = ComposerCatalogApp;
export type ComposerPage = ComposerCatalogPage;
// FB-only ad accounts surfaced to the composer's Step 1 picker. Type is
// elided here because composer never offers Google ad accounts.
export type ComposerAdAccount = { id: string; name: string };
export type ComposerTeamWorkspace = { workspaceCode: string; name: string };

export function useComposerCatalog(workspaceCode: string, adAccountId: string) {
  const { keys, setKeys } = useKeys();
  const [audiences, setAudiences] = useState<ComposerAudience[]>([]);
  const [audiencesLoading, setAudiencesLoading] = useState(false);
  const [teamWorkspaces, setTeamWorkspaces] = useState<WorkspaceConfig[]>([]);

  // Team workspaces fetch runs independent of audiences fetch so the
  // composer's Step 1 Workspace picker can render even before the user
  // has a workspace + ad account selected (e.g. fresh mount, agent
  // redirect not yet processed). Once the list arrives we also seed
  // keys.workspace if the requested workspaceCode is present.
  useEffect(() => {
    if (teamWorkspaces.length > 0 && keys.workspace?.workspaceCode === workspaceCode) {
      return;
    }
    let cancelled = false;
    getListWorkspacesApi({ position: "team", limit: 9999 })
      .then((res) => {
        if (cancelled) return;
        // BE response shape: { result, data: { records: [...] } } with
        // snake_case fields. formatWorkspace normalizes each record into
        // the camelCase WorkspaceConfig the rest of the app expects.
        const records = Array.isArray(res?.data?.records) ? res.data.records : [];
        const list: WorkspaceConfig[] = records.map(formatWorkspace);
        setTeamWorkspaces(list);
        if (workspaceCode) {
          const active = list.find((w) => w.workspaceCode === workspaceCode);
          if (active) {
            setKeys((prev) => ({ ...prev, workspace: active }));
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceCode]);

  useEffect(() => {
    if (!workspaceCode || !adAccountId) {
      setAudiences([]);
      setAudiencesLoading(false);
      return;
    }
    let cancelled = false;

    if (needsComposerCatalogHydration(keys)) {
      getGeneralDataApi()
        .then((res) => {
          if (cancelled || res?.result !== "success") return;
          setKeys((prev) => ({
            ...prev,
            apps: res.apps?.map(formatApp) ?? prev.apps,
            pages: res.pages?.map(formatPage) ?? prev.pages,
            countries: res.countries?.map(formatCountry) ?? prev.countries,
            games: res.games?.map(formatGame) ?? prev.games,
            limits: res.limits?.map(formatLimit) ?? prev.limits,
          }));
        })
        .catch(() => {});
    }

    setAudiencesLoading(true);
    getFbSavedAudiencesApi({ workspaceCode, adAccountId })
      .then((res) => {
        if (cancelled) return;
        if (res?.result !== "success") {
          setAudiences([]);
          setKeys((prev) => (prev.audiences && prev.audiences.length === 0 ? prev : { ...prev, audiences: [] }));
          return;
        }
        const list: unknown[] = Array.isArray(res.saved_audiences) ? res.saved_audiences : [];
        setAudiences(
          list
            .map((item): ComposerAudience | null => {
              const a = item as { id?: string; name?: string; active?: boolean; targeting?: unknown };
              return a?.id && a?.name
                ? { id: a.id, name: a.name, active: a.active, targeting: a.targeting }
                : null;
            })
            .filter((a): a is ComposerAudience => a !== null),
        );
        // Also persist the raw catalog (with targeting) into keys so
        // clarification widgets with `options_source: "audiences"` can
        // resolve the list + validate against country filters — the
        // composer-scoped {id, name} projection isn't enough for that.
        //
        // IMPORTANT: useLocalStorage re-creates setKeys on every render,
        // which invalidates this effect's deps. Guard by content-equality
        // so the update is a no-op when the catalog didn't change —
        // otherwise we loop (setKeys → new setKeys ref → effect fires →
        // fetch → setKeys → …) and the composer form stays stuck.
        const nextAudiences = list
          .map((item) => {
            const a = item as {
              id?: string;
              name?: string;
              active?: boolean;
              targeting?: unknown;
            };
            if (!a?.id || !a?.name) return null;
            return { id: a.id, name: a.name, active: a.active, targeting: a.targeting };
          })
          .filter((a): a is NonNullable<typeof a> => a !== null);
        setKeys((prev) => {
          const prevSerialized = JSON.stringify(prev.audiences ?? []);
          const nextSerialized = JSON.stringify(nextAudiences);
          if (prevSerialized === nextSerialized) return prev;
          return { ...prev, audiences: nextAudiences };
        });
      })
      .catch(() => {
        if (!cancelled) setAudiences([]);
      })
      .finally(() => {
        if (!cancelled) setAudiencesLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceCode, adAccountId, setKeys]);

  const apps = useMemo<ComposerApp[]>(() => {
    return selectComposerApps(keys, workspaceCode);
  }, [keys, workspaceCode]);

  const pages = useMemo<ComposerPage[]>(() => {
    return selectComposerPages(keys, workspaceCode);
  }, [keys, workspaceCode]);

  // Surface team workspaces (composer Step 1 picker) and the active
  // workspace's FB ad accounts (audiences scope) so ComposerForm can drive
  // its cross-workspace flow without re-deriving from the keys provider.
  const workspaces = useMemo<ComposerTeamWorkspace[]>(() => {
    return teamWorkspaces.map((w) => ({ workspaceCode: w.workspaceCode, name: w.name }));
  }, [teamWorkspaces]);

  const adAccounts = useMemo<ComposerAdAccount[]>(() => {
    const targetWs = teamWorkspaces.find((w) => w.workspaceCode === workspaceCode)
      ?? keys.workspace;
    const list = targetWs?.manageAdAccounts ?? [];
    return list
      .filter((a) => Boolean(a?.id) && (!("type" in a) || a.type === "facebook"))
      .map((a) => ({ id: a.id, name: a.name }));
  }, [keys.workspace, teamWorkspaces, workspaceCode]);

  return { audiences, apps, pages, audiencesLoading, adAccounts, workspaces };
}
