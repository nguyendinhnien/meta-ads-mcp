"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getFbSavedAudiencesApi,
  getGeneralDataApi,
  getListWorkspacesApi,
} from "@/lib/api";
import { formatApp, formatCountry, formatGame, formatLimit, formatPage } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type { WorkspaceConfig } from "@/lib/types";

export type ComposerAudience = {
  id: string;
  name: string;
  // Preserved so ComposerForm can filter by selected market via the shared
  // validSavedAudiences helper (matches ChoiceWidgetBody's audience flow).
  active?: boolean;
  targeting?: unknown;
};
export type ComposerApp = {
  code: string;
  name: string;
  platform?: string;
  // 1 = app has FB event tracking wired (required for non-MAI goals like AEO/VEO);
  // 0 = install tracking only, goal must be APP_INSTALLS. Mirrors legacy
  // campaign-creator/update-campaign.tsx which disables apps by this rule.
  haveEvent?: number;
};
export type ComposerPage = { code: string; name: string };

export function useComposerCatalog(workspaceCode: string, adAccountId: string) {
  const { keys, setKeys } = useKeys();
  const [audiences, setAudiences] = useState<ComposerAudience[]>([]);
  const [audiencesLoading, setAudiencesLoading] = useState(false);

  useEffect(() => {
    if (!workspaceCode || !adAccountId) {
      setAudiences([]);
      setAudiencesLoading(false);
      return;
    }
    let cancelled = false;

    if (!keys.games?.length || !keys.countries?.length) {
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

    if (keys.workspace?.workspaceCode !== workspaceCode) {
      getListWorkspacesApi({ position: "team", limit: 9999 })
        .then((res) => {
          if (cancelled) return;
          const list: WorkspaceConfig[] = Array.isArray(res?.workspaces) ? res.workspaces : [];
          const active = list.find((w) => w.workspaceCode === workspaceCode);
          if (active) {
            setKeys((prev) => ({ ...prev, workspace: active }));
          }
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

  // Apps + pages come from the keys provider that getGeneralDataApi populates
  // above. Workspace filter: BE already scopes /v1/apps and /v1/pages by
  // workspaceCode, so when the records don't carry workspaceCode locally we
  // fall back to the full list (matches tool-mode campaign-creator).
  const apps = useMemo<ComposerApp[]>(() => {
    const source = keys.apps ?? [];
    return source
      .filter((a) => {
        const wc = (a as { workspaceCode?: string }).workspaceCode;
        return !wc || wc === workspaceCode;
      })
      .map((a) => ({
        code: a.appCode,
        name: a.name,
        platform: a.platform,
        haveEvent: a.haveEvent,
      }));
  }, [keys.apps, workspaceCode]);

  const pages = useMemo<ComposerPage[]>(() => {
    const source = keys.pages ?? [];
    return source
      .filter((p) => {
        const wc = (p as { workspaceCode?: string }).workspaceCode;
        return !wc || wc === workspaceCode;
      })
      .map((p) => ({
        code: p.pageCode,
        name: p.name,
      }));
  }, [keys.pages, workspaceCode]);

  return { audiences, apps, pages, audiencesLoading };
}
