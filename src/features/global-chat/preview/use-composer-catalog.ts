"use client";

import { useEffect, useState } from "react";
import { getFbSavedAudiencesApi, getListAssetsApi, getGeneralDataApi } from "@/lib/api";
import { formatApp, formatCountry, formatGame, formatLimit, formatPage } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";

export type ComposerAudience = { id: string; name: string };
export type ComposerCreative = { code: string; name: string };

export function useComposerCatalog(workspaceCode: string, adAccountId: string) {
  const { setKeys } = useKeys();
  const [audiences, setAudiences] = useState<ComposerAudience[]>([]);
  const [creatives, setCreatives] = useState<ComposerCreative[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!workspaceCode || !adAccountId) {
      setAudiences([]);
      setCreatives([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    // Refresh games/countries/apps into keys provider the same way tool-mode
    // campaign-creator does (use-api-campaign.ts getFbSavedAudiences). Without
    // this, landing on /chat without coming via the tool leaves keys.games
    // and keys.countries empty, so the composer selects render with nothing.
    const generalTask = getGeneralDataApi()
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

    const audiencesTask = getFbSavedAudiencesApi({ workspaceCode, adAccountId })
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
      });

    const creativesTask = getListAssetsApi({ workspaceCode, adAccountId, limit: 40, view: "shared" })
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
      });

    Promise.allSettled([generalTask, audiencesTask, creativesTask]).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [workspaceCode, adAccountId, setKeys]);

  return { audiences, creatives, loading };
}
