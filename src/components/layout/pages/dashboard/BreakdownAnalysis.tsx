import { useEffect, useMemo, useState } from "react";

import { FlagIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { type DashboardFilters, buildUaDashboardRequest, useDashboardApi } from "@/lib/hooks/use-api-dashboard";
import type { UaDashboardBreakdownAnalysisResponseDto } from "@/lib/type-dashboard";

import { useKeys } from "@/providers/keys-provider";

import { getActionsForDate } from "./utils/action-utils";
import { fillMissingDatesInChart } from "./utils/date-fill-utils";
import { formatChartDateLabel, formatPageNumber } from "./utils/format-utils";

const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

type MetricType = "spend" | "cpd";

const CustomTooltip = ({ active, payload, label, metric }: any) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label);
  const formattedLabel = formatChartDateLabel(label);

  return (
    <div className="bg-card border-border max-w-xs rounded-lg border p-3 shadow-lg">
      <div className="mb-2 text-sm font-medium">{formattedLabel}</div>
      {payload.map((entry: any, index: number) => {
        const [segment] = entry.dataKey.split("_");
        const value = metric === "spend" ? `$${entry.value.toLocaleString()}` : `$${entry.value.toFixed(2)}`;
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: entry.stroke }} />
            <span className="text-muted-foreground">{segment}:</span>
            <span className="font-medium">{value}</span>
          </div>
        );
      })}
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

const RoasTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label);

  return (
    <div className="bg-card border-border max-w-xs rounded-lg border p-3 shadow-lg">
      <div className="mb-2 text-sm font-medium">{label}</div>
      {payload.map((entry: any, index: number) => {
        const [segment, metric] = entry.dataKey.split("_");
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: entry.stroke }} />
            <span className="text-muted-foreground">
              {segment} {metric.toUpperCase()}:
            </span>
            <span className="font-medium">{formatPageNumber(entry.value * 100)}%</span>
          </div>
        );
      })}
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

interface BreakdownAnalysisProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const BreakdownAnalysis = ({ filters, dateRange }: BreakdownAnalysisProps) => {
  const { keys } = useKeys();
  const [geoMetric, setGeoMetric] = useState<MetricType>("spend");
  const { getUaBreakdownAnalysisApi } = useDashboardApi();

  const [channelMetric, setChannelMetric] = useState<MetricType>("spend");
  const [data, setData] = useState<UaDashboardBreakdownAnalysisResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [channelRoasWindow, setChannelRoasWindow] = useState<
    "roas_0" | "roas_1" | "roas_3" | "roas_7" | "roas_15" | "roas_30"
  >("roas_7");
  const channelRoasOptions = [
    { value: "roas_0", label: "ROAS 0" },
    { value: "roas_1", label: "ROAS 1" },
    { value: "roas_3", label: "ROAS 3" },
    { value: "roas_7", label: "ROAS 7" },
    { value: "roas_15", label: "ROAS 15" },
    { value: "roas_30", label: "ROAS 30" },
  ] as const;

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

  const timeSeriesBreakdownByGeo = useMemo(() => data?.geo ?? {}, [data?.geo]);
  const timeSeriesBreakdownByChannel = useMemo(() => data?.channel ?? {}, [data?.channel]);

  // Transform geo data
  const geoData = useMemo(() => {
    const geoKeys = Object.keys(timeSeriesBreakdownByGeo);
    if (geoKeys.length === 0) return [];

    // Fill missing dates for each geo
    const filledData: Record<string, any[]> = {};
    geoKeys.forEach((geo) => {
      filledData[geo] = fillMissingDatesInChart(timeSeriesBreakdownByGeo[geo]);
    });

    // Get complete date range
    const firstGeo = geoKeys[0];
    const dates = filledData[firstGeo]?.map((d) => d.date) || [];

    // Transform to chart format
    return dates.map((date, idx) => {
      const row: Record<string, unknown> = { date };
      geoKeys.forEach((geo) => {
        const dayData = filledData[geo][idx];
        if (dayData) {
          row[`${geo}_spend`] = dayData.spend;
          row[`${geo}_cpd`] = dayData.cpd;
          row[`${geo}_roas_0`] = dayData.roas_0;
          row[`${geo}_roas_1`] = dayData.roas_1;
          row[`${geo}_roas_3`] = dayData.roas_3;
          row[`${geo}_roas_7`] = dayData.roas_7;
          row[`${geo}_roas_15`] = dayData.roas_15;
          row[`${geo}_roas_30`] = dayData.roas_30;
        }
      });
      return row;
    });
  }, [timeSeriesBreakdownByGeo]);

  // Transform channel data
  const channelData = useMemo(() => {
    const channelKeys = Object.keys(timeSeriesBreakdownByChannel);
    if (channelKeys.length === 0) return [];

    // Fill missing dates for each channel
    const filledData: Record<string, any[]> = {};
    channelKeys.forEach((channel) => {
      filledData[channel] = fillMissingDatesInChart(timeSeriesBreakdownByChannel[channel]);
    });

    // Get complete date range
    const firstChannel = channelKeys[0];
    const dates = filledData[firstChannel]?.map((d) => d.date) || [];

    // Transform to chart format
    return dates.map((date, idx) => {
      const row: Record<string, unknown> = { date };
      channelKeys.forEach((channel) => {
        const dayData = filledData[channel][idx];
        if (dayData) {
          row[`${channel}_spend`] = dayData.spend;
          row[`${channel}_cpd`] = dayData.cpd;
          row[`${channel}_roas_0`] = dayData.roas_0;
          row[`${channel}_roas_1`] = dayData.roas_1;
          row[`${channel}_roas_3`] = dayData.roas_3;
          row[`${channel}_roas_7`] = dayData.roas_7;
          row[`${channel}_roas_15`] = dayData.roas_15;
          row[`${channel}_roas_30`] = dayData.roas_30;
        }
      });
      return row;
    });
  }, [timeSeriesBreakdownByChannel]);

  const geoKeys = Object.keys(timeSeriesBreakdownByGeo);
  const channelKeys = Object.keys(timeSeriesBreakdownByChannel);

  const formatCurrencyAxis = (value: number) => {
    if (value >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
    }

    if (value >= 1_000) {
      return `$${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
    }

    return `$${value}`;
  };

  if (loading) {
    return (
      <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
        <h2 className="text-foreground/90 mb-4 text-lg font-semibold">Breakdown Analysis</h2>
        <div className="text-muted-foreground flex items-center justify-center py-12">
          <span>Loading breakdown data...</span>
        </div>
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
        {/* Geo Spend/CPD */}
        {/* <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                {geoMetric === 'spend' ? 'Spend' : 'CPD'} by Geo
              </CardTitle>
              <ToggleGroup type="single" value={geoMetric} onValueChange={(v: MetricType) => v && setGeoMetric(v)} size="sm">
                <ToggleGroupItem value="spend" className="text-xs h-7 px-2">Spend</ToggleGroupItem>
                <ToggleGroupItem value="cpd" className="text-xs h-7 px-2">CPD</ToggleGroupItem>
              </ToggleGroup>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={geoData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => geoMetric === 'spend' ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(2)}`}
                  />
                  <Tooltip content={<CustomTooltip metric={geoMetric} />} />
                  <Legend formatter={(v) => {
                    const [geo] = v.split('_');
                    return <span className="text-xs text-muted-foreground">{geo}</span>;
                  }} />
                  {geoKeys.map((geo, i) => (
                    <Line
                      key={geo}
                      type="monotone"
                      dataKey={`${geo}_${geoMetric}`}
                      stroke={chartColors[i % chartColors.length]}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card> */}

        {/* Channel Spend/CPD */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                {channelMetric === "spend" ? "Spend" : "CPD"} by Channel
              </CardTitle>
              <ToggleGroup
                type="single"
                value={channelMetric}
                onValueChange={(v: MetricType) => v && setChannelMetric(v)}
                size="sm"
              >
                <ToggleGroupItem value="spend" className="h-7 px-2 text-xs">
                  Spend
                </ToggleGroupItem>
                <ToggleGroupItem value="cpd" className="h-7 px-2 text-xs">
                  CPD
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={channelData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                    tickFormatter={formatCurrencyAxis}
                  />
                  <Tooltip labelFormatter={formatChartDateLabel} content={<CustomTooltip metric={channelMetric} />} />
                  <Legend
                    formatter={(v) => {
                      const [channel] = v.split("_");
                      return <span className="text-muted-foreground text-xs">{channel}</span>;
                    }}
                  />
                  {channelKeys.map((channel, i) => (
                    <Line
                      key={channel}
                      type="monotone"
                      dataKey={`${channel}_${channelMetric}`}
                      stroke={chartColors[i % chartColors.length]}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Geo ROAS
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">ROAS by Geo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={geoData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  />
                  <Tooltip content={<RoasTooltip />} />
                  <Legend formatter={(v) => {
                    const [geo] = v.split('_');
                    return <span className="text-xs text-muted-foreground">{geo}</span>;
                  }} />
                  {geoKeys.map((geo, i) => (
                    <Line
                      key={geo}
                      type="monotone"
                      dataKey={`${geo}_roas7`}
                      stroke={chartColors[i % chartColors.length]}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card> */}

        {/* Channel ROAS */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">ROAS by Channel ({channelRoasWindow.toUpperCase()})</CardTitle>

              <Select
                value={channelRoasWindow}
                onValueChange={(v) => setChannelRoasWindow(v as typeof channelRoasWindow)}
              >
                <SelectTrigger className="h-8 w-[120px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {channelRoasOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={channelData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                    tickFormatter={(v) => `${formatPageNumber(v * 100)}%`}
                  />
                  <Tooltip
                    labelFormatter={formatChartDateLabel}
                    labelStyle={{ fontSize: "0.875rem", fontWeight: 500, marginBottom: "0.5rem" }}
                    formatter={(value: number, name: string) => {
                      const [channel] = name.split("_");
                      return [`${formatPageNumber(value * 100)}%`, channel];
                    }}
                  />
                  <Legend
                    formatter={(v) => {
                      const [channel] = v.split("_");
                      return <span className="text-muted-foreground text-xs">{channel}</span>;
                    }}
                  />
                  {channelKeys.map((channel, i) => (
                    <Line
                      key={`${channel}_${channelRoasWindow}`}
                      type="monotone"
                      dataKey={`${channel}_${channelRoasWindow}`}
                      stroke={chartColors[i % chartColors.length]}
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={true}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default BreakdownAnalysis;
