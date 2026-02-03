"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { FilterState } from "../budget-manage-types";

export function useBudgetFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const budgetFilters = useMemo<FilterState>(() => {
    return {
      month: searchParams.get("month") || undefined,
      appName: searchParams.get("appName") || undefined,
      platform: searchParams.get("platform") || undefined,
      channel: searchParams.get("channel") || undefined,
    };
  }, [searchParams]);

  const setBudgetFilters = useCallback(
    (newFilters: Partial<FilterState>) => {
      const params = new URLSearchParams(searchParams);

      Object.entries(newFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          params.set(key, String(value));
        } else {
          params.delete(key);
        }
      });

      const queryString = params.toString();
      const suffix = queryString ? `?${queryString}` : "";

      const base = pathname.endsWith("/") ? pathname : `${pathname}/`;
      router.push(`${base}${suffix}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  return { budgetFilters, setBudgetFilters };
}
