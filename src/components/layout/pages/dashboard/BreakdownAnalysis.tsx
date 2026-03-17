import { useEffect, useMemo, useState } from "react";

import { FlagIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { type DashboardFilters, buildUaDashboardRequest, useDashboardApi } from "@/lib/hooks/use-api-dashboard";
import type { UaDashboardBreakdownAnalysis, UaDashboardBreakdownAnalysisResponseDto } from "@/lib/type-dashboard";

import { getActionsForDate } from "./utils/action-utils";
import { generateDateRange } from "./utils/date-fill-utils";
import { formatChartDateLabel, formatPageCurrency, formatPagePercentage } from "./utils/format-utils";

import ChartEmptyState from "./ChartEmptyState";

// ─── Constants & Types ────────────────────────────────────────────────────────

// Visually distinct colors that work well on both light and dark backgrounds
const CHART_COLORS = [
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#06b6d4", // cyan
  "#f97316", // orange
  "#84cc16", // lime
  "#ec4899", // pink
  "#14b8a6", // teal
];

const ROAS_OPTIONS = [
  { value: "roas_0", label: "ROAS 0" },
  { value: "roas_1", label: "ROAS 1" },
  { value: "roas_3", label: "ROAS 3" },
  { value: "roas_7", label: "ROAS 7" },
  { value: "roas_15", label: "ROAS 15" },
  { value: "roas_30", label: "ROAS 30" },
] as const;

type MetricType = "spend" | "cpd";
type RoasWindow = (typeof ROAS_OPTIONS)[number]["value"];

// ─── Data Transform ───────────────────────────────────────────────────────────

function buildChartData(
  breakdown: Record<string, UaDashboardBreakdownAnalysis[]>,
  startDate: string,
  endDate: string,
): Record<string, unknown>[] {
  const keys = Object.keys(breakdown);
  if (keys.length === 0) return [];

  const dataMap: Record<string, Map<string, UaDashboardBreakdownAnalysis>> = {};
  keys.forEach((k) => {
    dataMap[k] = new Map(breakdown[k].map((d) => [d.date, d]));
  });

  const dates = generateDateRange(startDate, endDate);

  return dates.map((date) => {
    const row: Record<string, unknown> = { date };
    keys.forEach((k) => {
      const d = dataMap[k].get(date);
      row[`${k}_spend`] = d?.spend ?? 0;
      row[`${k}_cpd`] = d?.cpd ?? 0;
      row[`${k}_roas_0`] = d?.roas_0 ?? 0;
      row[`${k}_roas_1`] = d?.roas_1 ?? 0;
      row[`${k}_roas_3`] = d?.roas_3 ?? 0;
      row[`${k}_roas_7`] = d?.roas_7 ?? 0;
      row[`${k}_roas_15`] = d?.roas_15 ?? 0;
      row[`${k}_roas_30`] = d?.roas_30 ?? 0;
    });
    return row;
  });
}

// ─── File-scoped Helpers ──────────────────────────────────────────────────────

const BreakdownTooltip = ({
  active,
  payload,
  label,
  formatValue,
}: {
  active?: boolean;
  payload?: any[];
  label?: string;
  formatValue: (value: number) => string;
}) => {
  if (!active || !payload?.length) return null;
  const actions = getActionsForDate(label ?? "");
  return (
    <div className="bg-card border-border max-w-xs rounded-lg border p-3 shadow-lg">
      <div className="mb-2 text-sm font-medium">{formatChartDateLabel(label ?? "")}</div>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <div className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: entry.stroke }} />
          <span className="text-muted-foreground">{entry.dataKey.split("_")[0]}:</span>
          <span className="font-medium">{formatValue(entry.value)}</span>
        </div>
      ))}
      {actions.length > 0 && (
        <div className="border-border/50 mt-2 border-t pt-2">
          <div className="text-primary mb-1 flex items-center gap-1 text-xs font-medium">
            <FlagIcon className="h-3 w-3" />
            UA Actions
          </div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-muted-foreground text-xs">
              • {action.action}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const MetricToggle = ({ value, onChange }: { value: MetricType; onChange: (v: MetricType) => void }) => (
  <ToggleGroup type="single" value={value} onValueChange={(v: MetricType) => v && onChange(v)} size="sm">
    <ToggleGroupItem value="spend" className="h-7 px-2 text-xs">
      Spend
    </ToggleGroupItem>
    <ToggleGroupItem value="cpd" className="h-7 px-2 text-xs">
      CPD
    </ToggleGroupItem>
  </ToggleGroup>
);

const RoasSelect = ({ value, onChange }: { value: RoasWindow; onChange: (v: RoasWindow) => void }) => (
  <Select value={value} onValueChange={(v) => onChange(v as RoasWindow)}>
    <SelectTrigger className="h-8 w-30 text-xs">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {ROAS_OPTIONS.map((opt) => (
        <SelectItem key={opt.value} value={opt.value}>
          {opt.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

// Returns up to n segment keys sorted by total spend (descending)
function getTopNKeys(breakdown: Record<string, UaDashboardBreakdownAnalysis[]>, n: number): string[] {
  return Object.entries(breakdown)
    .map(([k, items]) => ({ k, total: items.reduce((s, d) => s + (d.spend ?? 0), 0) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, n)
    .map(({ k }) => k);
}

interface BreakdownCardProps {
  title: string;
  control: React.ReactNode;
  data: Record<string, unknown>[];
  segmentKeys: string[];
  activeDataKey: (segment: string) => string;
  yAxisFormatter: (v: number) => string;
  tooltipFormatValue: (v: number) => string;
}

const BreakdownCard = ({
  title,
  control,
  data,
  segmentKeys,
  activeDataKey,
  yAxisFormatter,
  tooltipFormatValue,
}: BreakdownCardProps) => {
  const [hiddenLines, setHiddenLines] = useState<Set<string>>(new Set());

  // Reset hidden lines when segment set changes
  const segmentKeyStr = segmentKeys.join(",");
  useEffect(() => {
    setHiddenLines(new Set());
  }, [segmentKeyStr]);

  const handleLegendClick = (entry: any) => {
    const segment = segmentKeys.find((k) => activeDataKey(k) === entry.dataKey);
    if (!segment) return;
    setHiddenLines((prev) => {
      const next = new Set(prev);
      if (next.has(segment)) next.delete(segment);
      else next.add(segment);
      return next;
    });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          {control}
        </div>
      </CardHeader>
      <CardContent>
        <div className={data.length === 0 || segmentKeys.length === 0 ? "h-30" : "h-70"}>
          {data.length === 0 || segmentKeys.length === 0 ? (
            <ChartEmptyState />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "currentColor", fontSize: 10 }}
                  className="text-muted-foreground"
                  tickLine={false}
                  tickFormatter={formatChartDateLabel}
                />
                <YAxis
                  tick={{ fill: "currentColor", fontSize: 10 }}
                  className="text-muted-foreground"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={yAxisFormatter}
                />
                <Tooltip content={<BreakdownTooltip formatValue={tooltipFormatValue} />} />
                <Legend
                  onClick={handleLegendClick}
                  formatter={(v) => {
                    const segment = segmentKeys.find((k) => activeDataKey(k) === v) ?? v.split("_")[0];
                    const isHidden = hiddenLines.has(segment);
                    return (
                      <span
                        className={`cursor-pointer text-xs transition-opacity ${
                          isHidden ? "text-muted-foreground line-through opacity-40" : "text-muted-foreground"
                        }`}
                      >
                        {v.split("_")[0]}
                      </span>
                    );
                  }}
                />
                {segmentKeys.map((k, i) => (
                  <Line
                    key={activeDataKey(k)}
                    type="monotone"
                    dataKey={activeDataKey(k)}
                    stroke={CHART_COLORS[i % CHART_COLORS.length]}
                    strokeWidth={2}
                    dot={false}
                    hide={hiddenLines.has(k)}
                    isAnimationActive={true}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// ─── Formatters ───────────────────────────────────────────────────────────────
const formatCurrency = (v: number) => formatPageCurrency(v);
const formatRoas = (v: number) => formatPagePercentage(v);

// ─── Main Component ───────────────────────────────────────────────────────────

interface BreakdownAnalysisProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const BreakdownAnalysis = ({ filters, dateRange }: BreakdownAnalysisProps) => {
  const { getUaBreakdownAnalysisApi } = useDashboardApi();

  const [channelMetric, setChannelMetric] = useState<MetricType>("spend");
  const [geoMetric, setGeoMetric] = useState<MetricType>("spend");
  const [channelRoasWindow, setChannelRoasWindow] = useState<RoasWindow>("roas_7");
  const [geoRoasWindow, setGeoRoasWindow] = useState<RoasWindow>("roas_7");

  const [data, setData] = useState<UaDashboardBreakdownAnalysisResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const request = useMemo(() => buildUaDashboardRequest(filters, dateRange), [filters, dateRange]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUaBreakdownAnalysisApi(request)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? "Failed to load breakdown data");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const toLocalDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const startDate = dateRange?.from ? toLocalDate(dateRange.from) : "";
  const endDate = dateRange?.to ? toLocalDate(dateRange.to) : "";

  const channelData = useMemo(
    () => buildChartData(data?.channel ?? {}, startDate, endDate),
    [data?.channel, startDate, endDate],
  );
  const geoData = useMemo(() => buildChartData(data?.geo ?? {}, startDate, endDate), [data?.geo, startDate, endDate]);

  const channelKeys = useMemo(() => getTopNKeys(data?.channel ?? {}, 10), [data?.channel]);
  const geoKeys = useMemo(() => getTopNKeys(data?.geo ?? {}, 10), [data?.geo]);

  if (loading) {
    return (
      <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
        <h2 className="text-foreground/90 mb-4 text-lg font-semibold">Breakdown Analysis</h2>
        <div className="text-muted-foreground flex items-center justify-center py-12">Loading breakdown data...</div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
        <h2 className="text-foreground/90 mb-4 text-lg font-semibold">Breakdown Analysis</h2>
        <div className="border-border bg-card text-destructive rounded-lg border p-4">{error}</div>
      </section>
    );
  }

  return (
    <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
      <h2 className="text-foreground/90 mb-4 text-lg font-semibold">Breakdown Analysis</h2>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <BreakdownCard
          title={`${channelMetric === "spend" ? "Spend" : "CPD"} by Channel`}
          control={<MetricToggle value={channelMetric} onChange={setChannelMetric} />}
          data={channelData}
          segmentKeys={channelKeys}
          activeDataKey={(k) => `${k}_${channelMetric}`}
          yAxisFormatter={formatCurrency}
          tooltipFormatValue={formatCurrency}
        />

        <BreakdownCard
          title={`${geoMetric === "spend" ? "Spend" : "CPD"} by Geo`}
          control={<MetricToggle value={geoMetric} onChange={setGeoMetric} />}
          data={geoData}
          segmentKeys={geoKeys}
          activeDataKey={(k) => `${k}_${geoMetric}`}
          yAxisFormatter={formatCurrency}
          tooltipFormatValue={formatCurrency}
        />

        <BreakdownCard
          title={`ROAS by Channel (${channelRoasWindow.toUpperCase()})`}
          control={<RoasSelect value={channelRoasWindow} onChange={setChannelRoasWindow} />}
          data={channelData}
          segmentKeys={channelKeys}
          activeDataKey={(k) => `${k}_${channelRoasWindow}`}
          yAxisFormatter={formatRoas}
          tooltipFormatValue={formatRoas}
        />

        <BreakdownCard
          title={`ROAS by Geo (${geoRoasWindow.toUpperCase()})`}
          control={<RoasSelect value={geoRoasWindow} onChange={setGeoRoasWindow} />}
          data={geoData}
          segmentKeys={geoKeys}
          activeDataKey={(k) => `${k}_${geoRoasWindow}`}
          yAxisFormatter={formatRoas}
          tooltipFormatValue={formatRoas}
        />
      </div>
    </section>
  );
};

export default BreakdownAnalysis;
