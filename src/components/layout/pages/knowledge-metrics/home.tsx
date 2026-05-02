"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useApiMetric } from "@/lib/hooks/use-api-metric";
import { useKeys } from "@/providers/keys-provider";
import type { Metric } from "@/lib/types/metric";
import { MetricsHeader } from "./header";
import { MetricsList } from "./list";
import { VI_LABELS } from "./strings";

export const MetricsAdminSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const isAdmin = userInfo?.permission?.admin === 1;

  const { isLoading, isError, listMetrics } = useApiMetric();

  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!userInfo) return;
    let cancelled = false;
    (async () => {
      const res = await listMetrics();
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_error_generic);
        setMetrics([]);
        return;
      }
      setMetrics(res.metrics ?? []);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo?.userCode]);

  const filteredMetrics = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return metrics;
    return metrics.filter((m) => m.metric_key.toLowerCase().includes(q));
  }, [metrics, search]);

  return (
    <>
      <MetricsHeader
        search={search}
        canCreate={isAdmin}
        onSearchChange={setSearch}
      />
      <MetricsList
        metrics={filteredMetrics}
        isLoading={isLoading}
        isError={isError}
        hasFilter={search.trim().length > 0}
      />
    </>
  );
}
