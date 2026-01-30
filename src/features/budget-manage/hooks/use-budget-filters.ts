"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FilterState } from "../budget-manage-types";
import { useCallback, useMemo } from "react";

export function useBudgetFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const budgetFilters = useMemo<FilterState>(
    () => ({
      month: searchParams.get("month") || undefined,
      appName: searchParams.get("appName") || undefined,
      platform: searchParams.get("platform") || undefined,
      channel: searchParams.get("channel") || undefined,
    }),
    [searchParams],
  );

  const setBudgetFilters = useCallback(
    (newFilters: Partial<FilterState>) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(newFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          params.set(key, String(value));
        } else {
          params.delete(key);
        }
      });

      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  return { budgetFilters, setBudgetFilters };
}
