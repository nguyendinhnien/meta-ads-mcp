"use client";

import { useEffect, useState } from "react";
import { getAssetApi } from "@/lib/api";
import type { AssetConfig } from "@/lib/types";
import { formatAsset } from "@/lib/utils";

export type AssetDetailState = {
  asset: AssetConfig | null;
  loading: boolean;
  error: string | null;
};

// Module-scoped cache shares in-flight promises + resolved configs across all
// `useAssetDetail` consumers in the same browser session. Three adset rows
// referencing the same asset_code fan into ONE network call. Cleared on full
// page reload — assets don't change mid-session, so this is safe.
const cache = new Map<string, Promise<AssetConfig>>();

// Exposed for tests so each `it` block starts from a clean cache.
export function __resetAssetDetailCache(): void {
  cache.clear();
}

function fetchAndFormat(assetCode: string): Promise<AssetConfig> {
  const existing = cache.get(assetCode);
  if (existing) return existing;
  const promise = getAssetApi({ asset_code: assetCode }).then((response) => {
    if (!response || response.result !== "success") {
      throw new Error(response?.errorMessage ?? "asset fetch failed");
    }
    return formatAsset(response.data) as AssetConfig;
  });
  // Drop the cached entry on rejection so a transient error doesn't poison
  // future lookups for the same code.
  promise.catch(() => cache.delete(assetCode));
  cache.set(assetCode, promise);
  return promise;
}

export function useAssetDetail(assetCode: string | null | undefined): AssetDetailState {
  const [state, setState] = useState<AssetDetailState>({
    asset: null,
    loading: Boolean(assetCode),
    error: null,
  });

  useEffect(() => {
    if (!assetCode) {
      setState({ asset: null, loading: false, error: null });
      return;
    }
    let cancelled = false;
    setState({ asset: null, loading: true, error: null });
    fetchAndFormat(assetCode)
      .then((asset) => {
        if (cancelled) return;
        setState({ asset, loading: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          asset: null,
          loading: false,
          error: err instanceof Error ? err.message : String(err),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [assetCode]);

  return state;
}
