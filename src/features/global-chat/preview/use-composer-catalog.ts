"use client";

import { useEffect, useMemo, useState } from "react";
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
export type ComposerApp = { code: string; name: string; platform?: string };
export type ComposerPage = { code: string; name: string };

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

  return { audiences, creatives, apps, pages, audiencesLoading, creativesLoading };
}
