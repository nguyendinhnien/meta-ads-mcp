"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApiMetric } from "@/lib/hooks/use-api-metric";
import { useKeys } from "@/providers/keys-provider";
import type { Metric } from "@/lib/types/metric";
import { MetricEditor } from "./MetricEditor";
import { VI_LABELS } from "./strings";

export function MetricEditorPage({
  mode,
  metricId,
}: {
  mode: "create" | "edit";
  metricId?: string;
}) {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const isAdmin = userInfo?.permission?.admin === 1;

  const { getMetric } = useApiMetric();
  const [metric, setMetric] = useState<Metric | undefined>(undefined);
  const [loaded, setLoaded] = useState(mode === "create");

  useEffect(() => {
    if (mode !== "edit" || !metricId) return;
    let cancelled = false;
    (async () => {
      const res = await getMetric(metricId);
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_load_error);
        setLoaded(true);
        return;
      }
      setMetric(res.metric);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metricId, mode]);

  if (!loaded) {
    return (
      <div className="p-6 text-muted-foreground">{VI_LABELS.btn_submitting}</div>
    );
  }

  if (mode === "edit" && !metric) {
    return (
      <div className="p-6 text-muted-foreground">{VI_LABELS.toast_load_error}</div>
    );
  }

  return (
    <div className="px-4 py-3">
      <h1 className="px-2 text-xl font-bold">
        {mode === "create"
          ? VI_LABELS.page_title_new
          : VI_LABELS.page_title_edit}
      </h1>
      <MetricEditor mode={mode} initial={metric} isAdmin={isAdmin} />
    </div>
  );
}
