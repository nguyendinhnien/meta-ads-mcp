// PRD-12 §5.5 admin-v2 metrics catalog — types verified against BE
// (src/foundation/schemas.py:152-194 + admin_v2/metrics.py).
// Natural key `metric_key` is immutable per BE; delete is hard (204 no-content).

export const METRIC_KEY_RE = /^[a-z][a-z0-9_]{0,63}$/;

export const METRIC_KEY_MAX = 64;
export const ATTRIBUTION_SOURCE_MAX = 64;
export const UNIT_MAX = 32;
export const MCP_BINDING_MAX = 128;

export type Metric = {
  id: string;
  metric_key: string;
  definition: string;
  caveats: string | null;
  attribution_source: string;
  unit: string;
  mcp_binding: string | null;
  updated_at: string | null;
};

export type MetricCreatePayload = {
  metric_key: string;
  definition: string;
  caveats?: string | null;
  attribution_source: string;
  unit: string;
  mcp_binding?: string | null;
};

export type MetricUpdatePayload = {
  definition: string;
  caveats?: string | null;
  attribution_source: string;
  unit: string;
  mcp_binding?: string | null;
};

export type MetricHistoryEntry = {
  id: string;
  metric_id: string;
  version_number: number;
  snapshot: Record<string, unknown>;
  changed_by: string;
  changed_at: string;
  change_reason: string | null;
};

export type MetricListFilters = {
  q?: string;
};
