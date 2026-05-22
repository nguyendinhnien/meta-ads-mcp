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
export type ComposerGame = { id: string; name: string };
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
        const parsed = list
          .map((item): ComposerAudience | null => {
            const a = item as { id?: unknown; name?: unknown; active?: boolean; targeting?: unknown };
            const id = String(a?.id ?? "").trim();
            const name = String(a?.name ?? "").trim();
            return id && name
              ? { id, name, active: a.active, targeting: a.targeting }
              : null;
          })
          .filter((a): a is ComposerAudience => a !== null);
        setAudiences(parsed);
        // Also persist into keys so clarification widgets with
        // `options_source: "audiences"` can resolve + validate against
        // country filters — the {id,name} projection alone isn't enough.
        // Content-equality guard avoids a needless localStorage write.
        setKeys((prev) => {
          const prevSerialized = JSON.stringify(prev.audiences ?? []);
          const nextSerialized = JSON.stringify(parsed);
          if (prevSerialized === nextSerialized) return prev;
          return { ...prev, audiences: parsed };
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
    // setKeys is intentionally excluded — it's a stable setter (useCallback
    // in useLocalStorage) and the fetch must only re-run on scope changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceCode, adAccountId]);

  const apps = useMemo<ComposerApp[]>(() => {
    return selectComposerApps(keys, workspaceCode)
      .map((app) => ({
        ...app,
        code: String(app.code ?? "").trim(),
        name: String(app.name ?? "").trim(),
      }))
      .filter((app) => Boolean(app.code) && Boolean(app.name));
  }, [keys, workspaceCode]);

  const pages = useMemo<ComposerPage[]>(() => {
    return selectComposerPages(keys, workspaceCode)
      .map((page) => ({
        ...page,
        code: String(page.code ?? "").trim(),
        name: String(page.name ?? "").trim(),
      }))
      .filter((page) => Boolean(page.code) && Boolean(page.name));
  }, [keys, workspaceCode]);

  // Surface team workspaces (composer Step 1 picker) and the active
  // workspace's FB ad accounts (audiences scope) so ComposerForm can drive
  // its cross-workspace flow without re-deriving from the keys provider.
  const workspaces = useMemo<ComposerTeamWorkspace[]>(() => {
    return teamWorkspaces
      .map((w) => ({
        workspaceCode: String(w.workspaceCode ?? "").trim(),
        name: String(w.name ?? "").trim(),
      }))
      .filter((w) => Boolean(w.workspaceCode) && Boolean(w.name));
  }, [teamWorkspaces]);

  const adAccounts = useMemo<ComposerAdAccount[]>(() => {
    const targetWs = teamWorkspaces.find((w) => String(w.workspaceCode) === String(workspaceCode))
      ?? keys.workspace;
    const list = targetWs?.manageAdAccounts ?? [];
    return list
      .filter((a) => Boolean(a?.id) && (!("type" in a) || a.type === "facebook"))
      .map((a) => {
        const id = String(a.id ?? "").trim();
        const name = String(a.name ?? id).trim();
        return id ? { id, name } : null;
      })
      .filter((a): a is ComposerAdAccount => a !== null);
  }, [keys.workspace, teamWorkspaces, workspaceCode]);

  const games = useMemo<ComposerGame[]>(() => {
    const targetWs = teamWorkspaces.find((w) => String(w.workspaceCode) === String(workspaceCode))
      ?? keys.workspace;
    const managedIds = Array.isArray(targetWs?.manageGames)
      ? new Set(targetWs.manageGames.map((id) => String(id)))
      : null;
    const source = managedIds && managedIds.size > 0
      ? (keys.games ?? []).filter((game) => managedIds.has(String(game.appNameID)))
      : (keys.games ?? []);
    return source
      .map((game) => {
        const id = String(game.appNameID ?? "").trim();
        const name = String(game.appName ?? "").trim();
        return id && name ? { id, name } : null;
      })
      .filter((game): game is ComposerGame => game !== null);
  }, [keys.games, keys.workspace, teamWorkspaces, workspaceCode]);

  return { audiences, apps, pages, games, audiencesLoading, adAccounts, workspaces };
}
