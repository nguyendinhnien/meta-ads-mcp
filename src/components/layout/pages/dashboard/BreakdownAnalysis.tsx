import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { getActionsForDate } from '@/lib/uaActions';
import { getUaBreakdownAnalysisApi, buildUaDashboardRequest } from '@/lib/api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import type { UaDashboardBreakdownAnalysisResponseDto } from '@/lib/type-dashboard';
import type { DateRange } from 'react-day-picker';
import type { DashboardFilters } from '@/lib/api-dashboard';
import { FlagIcon } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const chartColors = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];

type MetricType = 'spending' | 'cpd';

const CustomTooltip = ({ active, payload, label, metric }: any) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label);

  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg max-w-xs">
      <div className="text-sm font-medium mb-2">{label}</div>
      {payload.map((entry: any, index: number) => {
        const [segment] = entry.dataKey.split('_');
        const value = metric === 'spending'
          ? `$${entry.value.toLocaleString()}`
          : `$${entry.value.toFixed(2)}`;
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.stroke }}
            />
            <span className="text-muted-foreground">{segment}:</span>
            <span className="font-medium">{value}</span>
          </div>
        );
      })}
      {actions.length > 0 && (
        <div className="border-t border-border/50 pt-2 mt-2">
          <div className="flex items-center gap-1 text-xs font-medium text-primary mb-1">
            <FlagIcon className="w-3 h-3" />
            UA Actions
          </div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs text-muted-foreground">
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
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg max-w-xs">
      <div className="text-sm font-medium mb-2">{label}</div>
      {payload.map((entry: any, index: number) => {
        const [segment, metric] = entry.dataKey.split('_');
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.stroke }}
            />
            <span className="text-muted-foreground">{segment} {metric.toUpperCase()}:</span>
            <span className="font-medium">{(entry.value * 100).toFixed(1)}%</span>
          </div>
        );
      })}
      {actions.length > 0 && (
        <div className="border-t border-border/50 pt-2 mt-2">
          <div className="flex items-center gap-1 text-xs font-medium text-primary mb-1">
            <FlagIcon className="w-3 h-3" />
            UA Actions
          </div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs text-muted-foreground">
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
  const [geoMetric, setGeoMetric] = useState<MetricType>('spending');
  const [channelMetric, setChannelMetric] = useState<MetricType>('spending');
  const [data, setData] = useState<UaDashboardBreakdownAnalysisResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const request = useMemo(
    () =>
      buildUaDashboardRequest(
        filters,
        dateRange,
        keys.workspace?.workspaceCode ?? '',
        keys.adAccounts?.[0]?.adAccountId ?? ''
      ),
    [filters, dateRange, keys.workspace?.workspaceCode, keys.adAccounts]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUaBreakdownAnalysisApi(request)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load breakdown data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const timeSeriesBreakdownByGeo = data?.geo ?? {};
  const timeSeriesBreakdownByChannel = data?.channel ?? {};

  // Transform geo data
  const geoData = useMemo(() => {
    const firstGeo = Object.keys(timeSeriesBreakdownByGeo)[0];
    const series = firstGeo ? timeSeriesBreakdownByGeo[firstGeo] : [];
    const dates = series.map((d) => d.date);
    return dates.map((date, idx) => {
      const row: Record<string, unknown> = { date };
      Object.keys(timeSeriesBreakdownByGeo).forEach((geo) => {
        const dayData = timeSeriesBreakdownByGeo[geo][idx];
        if (dayData) {
          row[`${geo}_spending`] = dayData.spending;
          row[`${geo}_cpd`] = dayData.cpd;
          row[`${geo}_roas0`] = dayData.roas0;
          row[`${geo}_roas1`] = dayData.roas1;
          row[`${geo}_roas3`] = dayData.roas3;
          row[`${geo}_roas7`] = dayData.roas7;
          row[`${geo}_roas15`] = dayData.roas15;
          row[`${geo}_roas30`] = dayData.roas30;
        }
      });
      return row;
    });
  }, [timeSeriesBreakdownByGeo]);

  // Transform channel data
  const channelData = useMemo(() => {
    const firstChannel = Object.keys(timeSeriesBreakdownByChannel)[0];
    const series = firstChannel ? timeSeriesBreakdownByChannel[firstChannel] : [];
    const dates = series.map((d) => d.date);
    return dates.map((date, idx) => {
      const row: Record<string, unknown> = { date };
      Object.keys(timeSeriesBreakdownByChannel).forEach((channel) => {
        const dayData = timeSeriesBreakdownByChannel[channel][idx];
        if (dayData) {
          row[`${channel}_spending`] = dayData.spending;
          row[`${channel}_cpd`] = dayData.cpd;
          row[`${channel}_roas0`] = dayData.roas0;
          row[`${channel}_roas1`] = dayData.roas1;
          row[`${channel}_roas3`] = dayData.roas3;
          row[`${channel}_roas7`] = dayData.roas7;
          row[`${channel}_roas15`] = dayData.roas15;
          row[`${channel}_roas30`] = dayData.roas30;
        }
      });
      return row;
    });
  }, [timeSeriesBreakdownByChannel]);

  const geoKeys = Object.keys(timeSeriesBreakdownByGeo);
  const channelKeys = Object.keys(timeSeriesBreakdownByChannel);

  if (loading) {
    return (
      <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
        <h2 className="text-lg font-semibold mb-4 text-foreground/90">Breakdown Analysis</h2>
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <span>Loading breakdown data...</span>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
        <h2 className="text-lg font-semibold mb-4 text-foreground/90">Breakdown Analysis</h2>
        <div className="rounded-lg border border-border bg-card p-4 text-destructive">
          {error}
        </div>
      </section>
    );
  }

  return (
    <section id="breakdown-analysis" className="mb-8 scroll-mt-20">
      <h2 className="text-lg font-semibold mb-4 text-foreground/90">Breakdown Analysis</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Geo Spending/CPD */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                {geoMetric === 'spending' ? 'Spending' : 'CPD'} by Geo
              </CardTitle>
              <ToggleGroup type="single" value={geoMetric} onValueChange={(v: MetricType) => v && setGeoMetric(v)} size="sm">
                <ToggleGroupItem value="spending" className="text-xs h-7 px-2">Spending</ToggleGroupItem>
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
                    tickFormatter={(v) => geoMetric === 'spending' ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(2)}`}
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
        </Card>

        {/* Channel Spending/CPD */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">
                {channelMetric === 'spending' ? 'Spending' : 'CPD'} by Channel
              </CardTitle>
              <ToggleGroup type="single" value={channelMetric} onValueChange={(v: MetricType) => v && setChannelMetric(v)} size="sm">
                <ToggleGroupItem value="spending" className="text-xs h-7 px-2">Spending</ToggleGroupItem>
                <ToggleGroupItem value="cpd" className="text-xs h-7 px-2">CPD</ToggleGroupItem>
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
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => channelMetric === 'spending' ? `$${(v / 1000).toFixed(0)}K` : `$${v.toFixed(2)}`}
                  />
                  <Tooltip content={<CustomTooltip metric={channelMetric} />} />
                  <Legend formatter={(v) => {
                    const [channel] = v.split('_');
                    return <span className="text-xs text-muted-foreground">{channel}</span>;
                  }} />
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

        {/* Geo ROAS */}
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
        </Card>

        {/* Channel ROAS */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">ROAS by Channel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={channelData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                    const [channel] = v.split('_');
                    return <span className="text-xs text-muted-foreground">{channel}</span>;
                  }} />
                  {channelKeys.map((channel, i) => (
                    <Line
                      key={channel}
                      type="monotone"
                      dataKey={`${channel}_roas7`}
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
      </div>
    </section>
  );
};

export default BreakdownAnalysis;
