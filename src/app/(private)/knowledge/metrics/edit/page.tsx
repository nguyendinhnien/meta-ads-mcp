"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MetricEditorPage } from "@/components/layout/pages/knowledge-metrics/MetricEditorPage";

function Inner() {
  const id = useSearchParams().get("id") ?? "";
  return <MetricEditorPage mode="edit" metricId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
