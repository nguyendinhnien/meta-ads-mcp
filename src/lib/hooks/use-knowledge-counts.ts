"use client";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { useApiAppV2 } from "@/lib/hooks/use-api-app-v2";
import { useApiMetric } from "@/lib/hooks/use-api-metric";
import {
  useKnowledgeList,
  type FetcherResult,
} from "@/lib/hooks/knowledge-cache";
import type { Principle } from "@/lib/types/principle";
import type { App } from "@/lib/types/app";
import type { Metric } from "@/lib/types/metric";
import { computeScopedAppNames } from "@/lib/utils/scoped-app-names";

export type KnowledgeCounts = {
  principlesActive: number;
  principlesPending: number;
  appsActive: number;
  metricsTotal: number;
  isApprover: boolean;
  scopedAppNamesSize: number;
  isLoading: boolean;
  isError: boolean;
};

export function useKnowledgeCounts(): KnowledgeCounts {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const userCode = userInfo?.userCode;

  const params = useSearchParams();
  const workspaceCode = params?.get("workspaceCode") ?? "";
  const role =
    userInfo?.workspaces?.find((w) => w.workspaceCode == workspaceCode)?.role ??
    "";
  const isApprover = role === "approverL1" || role === "approverL2";

  const { getPrinciples } = useApiPrinciple();
  const { listApps } = useApiAppV2();
  const { listMetrics } = useApiMetric();

  const principles = useKnowledgeList<Principle>(
    "principles",
    async (): Promise<FetcherResult<Principle>> => {
      const r = await getPrinciples({});
      if ("error" in r && r.error) return { error: r.error };
      return { data: ("principles" in r ? r.principles : []) ?? [] };
    },
    userCode,
  );

  const apps = useKnowledgeList<App>(
    "apps",
    async (): Promise<FetcherResult<App>> => {
      const r = await listApps();
      if ("error" in r && r.error) return { error: r.error };
      return { data: ("apps" in r ? r.apps : []) ?? [] };
    },
    userCode,
  );

  const metrics = useKnowledgeList<Metric>(
    "metrics",
    async (): Promise<FetcherResult<Metric>> => {
      const r = await listMetrics();
      if ("error" in r && r.error) return { error: r.error };
      return { data: ("metrics" in r ? r.metrics : []) ?? [] };
    },
    userCode,
  );

  const scopedAppNames = useMemo(
    () => computeScopedAppNames(keys),
    [
      keys?.games,
      keys?.workspace?.manageGames,
      keys?.userInfo?.manageGames,
      keys?.userInfo?.permission?.admin,
      keys?.userInfo?.governanceRole,
    ],
  );

  const principlesActive = useMemo(
    () => (principles.data ?? []).filter((p) => p.status === "active").length,
    [principles.data],
  );
  const principlesPending = useMemo(
    () =>
      (principles.data ?? []).filter(
        (p) => p.approval_status === "pending_approval",
      ).length,
    [principles.data],
  );
  const appsActive = useMemo(
    () => (apps.data ?? []).filter((a) => a.active).length,
    [apps.data],
  );
  const scopedActiveAppsSize = useMemo(
    () =>
      (apps.data ?? []).filter(
        (a) => a.active && scopedAppNames.has(a.appName),
      ).length,
    [apps.data, scopedAppNames],
  );
  const metricsTotal = (metrics.data ?? []).length;

  // No toast on sidebar error — surfaces when user navigates to home pages.
  return {
    principlesActive,
    principlesPending,
    appsActive,
    metricsTotal,
    isApprover,
    scopedAppNamesSize: scopedActiveAppsSize,
    isLoading: principles.isLoading || apps.isLoading || metrics.isLoading,
    isError: principles.isError || apps.isError || metrics.isError,
  };
}
