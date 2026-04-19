"use client";

import { useEffect, useState } from "react";
import {
  getFbSavedAudiencesApi,
  getListAssetsApi,
  getGeneralDataApi,
  getListWorkspacesApi,
} from "@/lib/api";
import { formatApp, formatCountry, formatGame, formatLimit, formatPage } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import type { WorkspaceConfig } from "@/lib/types";

export type ComposerAudience = { id: string; name: string };
export type ComposerCreative = { code: string; name: string };

export function useComposerCatalog(workspaceCode: string, adAccountId: string) {
  const { keys, setKeys } = useKeys();
  const [audiences, setAudiences] = useState<ComposerAudience[]>([]);
  const [creatives, setCreatives] = useState<ComposerCreative[]>([]);
  const [audiencesLoading, setAudiencesLoading] = useState(false);
  const [creativesLoading, setCreativesLoading] = useState(false);

  useEffect(() => {
    if (!workspaceCode || !adAccountId) {
      setAudiences([]);
      setCreatives([]);
      setAudiencesLoading(false);
      setCreativesLoading(false);
      return;
    }
    let cancelled = false;

    // Background refresh for games/countries — only if keys is empty (cold /chat
    // entry without the sidebar team-switcher). Don't block any form UI on this.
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

    // Background workspace hydrate — same non-blocking principle.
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
          return;
        }
        const list: unknown[] = Array.isArray(res.saved_audiences) ? res.saved_audiences : [];
        setAudiences(
          list
            .map((item): ComposerAudience | null => {
              const a = item as { id?: string; name?: string };
              return a?.id && a?.name ? { id: a.id, name: a.name } : null;
            })
            .filter((a): a is ComposerAudience => a !== null),
        );
      })
      .catch(() => {
        if (!cancelled) setAudiences([]);
      })
      .finally(() => {
        if (!cancelled) setAudiencesLoading(false);
      });

    setCreativesLoading(true);
    getListAssetsApi({ workspaceCode, adAccountId, limit: 40, view: "shared" })
      .then((res) => {
        if (cancelled) return;
        const items =
          res?.data?.records ??
          res?.data?.items ??
          res?.items ??
          [];
        setCreatives(
          (items as unknown[])
            .map((raw): ComposerCreative | null => {
              const a = raw as { asset_code?: string; assetCode?: string; asset_name?: string; assetName?: string };
              const code = a.asset_code ?? a.assetCode ?? "";
              const name = a.asset_name ?? a.assetName ?? "";
              return code ? { code, name: name || code } : null;
            })
            .filter((c): c is ComposerCreative => c !== null),
        );
      })
      .catch(() => {
        if (!cancelled) setCreatives([]);
      })
      .finally(() => {
        if (!cancelled) setCreativesLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // keys.games/countries/workspace read above are freshness hints — skipping
    // them from deps avoids re-fetch right after setKeys writes them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceCode, adAccountId, setKeys]);

  return { audiences, creatives, audiencesLoading, creativesLoading };
}
