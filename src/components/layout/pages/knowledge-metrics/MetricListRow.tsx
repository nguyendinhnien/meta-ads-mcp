"use client";
import { Badge } from "@/components/ui/badge";
import {
  EntityListRow,
  type EntityColumn,
} from "@/components/layout/pages/knowledge/EntityListRow";
import type { Metric } from "@/lib/types/metric";
import { VI_LABELS } from "./strings";

const DEFINITION_TRUNCATE = 80;

function truncate(s: string | null, n: number): string {
  if (!s) return "—";
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

export function buildMetricColumns(): EntityColumn<Metric>[] {
  return [
    {
      header: VI_LABELS.field_metric_key,
      className: "font-mono font-medium",
      render: (m) => m.metric_key,
    },
    {
      header: VI_LABELS.field_definition,
      render: (m) => truncate(m.definition, DEFINITION_TRUNCATE),
    },
    {
      header: VI_LABELS.field_unit,
      className: "w-24",
      render: (m) => <Badge variant="outline">{m.unit}</Badge>,
    },
    {
      header: VI_LABELS.field_attribution_source,
      className: "w-40 font-mono text-xs",
      render: (m) => m.attribution_source,
    },
  ];
}

export function MetricListRow({
  metric,
  onClick,
}: {
  metric: Metric;
  onClick: () => void;
}) {
  return (
    <EntityListRow
      item={metric}
      columns={buildMetricColumns()}
      onClick={onClick}
      testId={`metric-row-${metric.id}`}
      ariaLabel={`Metric: ${metric.metric_key}`}
    />
  );
}
