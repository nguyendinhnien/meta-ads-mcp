"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { PhaseNumber } from "../budget-manage-types";

export function useBudgetPhase() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const phase = useMemo<PhaseNumber>(() => {
    const phaseParam = searchParams.get("phase");
    if (!phaseParam) return 1; // Default to phase 1

    const parsed = Number(phaseParam);
    // Validate: must be 1, 2, 3, or 4
    if ([1, 2, 3, 4].includes(parsed)) {
      return parsed as PhaseNumber;
    }
    return 1; // Fallback to default
  }, [searchParams]);

  const setPhase = useCallback(
    (newPhase: PhaseNumber) => {
      const params = new URLSearchParams(searchParams);
      params.set("phase", String(newPhase));

      const queryString = params.toString();
      const suffix = queryString ? `?${queryString}` : "";

      const base = pathname.endsWith("/") ? pathname : `${pathname}/`;
      router.push(`${base}${suffix}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  return { phase, setPhase };
}
