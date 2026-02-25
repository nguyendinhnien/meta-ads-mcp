import { useState, useMemo, useEffect } from 'react';
import KPICard from './KPICard';
import { getActionsForDate } from '@/lib/uaActions';
import { useDashboardApi, buildUaDashboardRequest, type DashboardFilters } from '@/lib/hooks/use-api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import type { UaDashboardResponseDto, UaDashboardChartData } from '@/lib/type-dashboard';
import type { DateRange } from 'react-day-picker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FlagIcon } from 'lucide-react';
import {
  LineChart,
  Line,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { formatChartDateLabel, formatPageCurrency, formatPageNumber, formatPagePercentage } from './utils/format-utils';
import { fillMissingDatesInChart } from './utils/date-fill-utils';

// Custom tooltip with UA action remarks
const CustomTooltipWithActions = ({ active, payload, label, formatter }: any) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label);
  const formattedLabel = formatChartDateLabel(label);

  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg max-w-xs">
      <div className="text-sm font-medium mb-2">{formattedLabel}</div>
      {payload.map((entry: any, index: number) => {
        const [formattedValue, formattedName] = formatter(entry.value, entry.dataKey);
        return (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: entry.stroke || entry.fill }}
            />
            <span className="text-muted-foreground">{formattedName}:</span>
            <span className="font-medium">{formattedValue}</span>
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

interface UAOverallSectionProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const UAOverallSection = ({ filters, dateRange }: UAOverallSectionProps) => {
  const { keys } = useKeys();
  const { getUaOverallApi } = useDashboardApi();
  const [conversionMetric, setConversionMetric] = useState<'cv' | 'arpd' | 'arppd'>('cv');
  const [data, setData] = useState<UaDashboardResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [spendingVisible, setSpendingVisible] = useState({
    spend: true,
    cpd: true,
  });
  const [roasVisible, setRoasVisible] = useState({
    roas0: true,
    roas1: true,
    roas3: true,
    roas7: true,
    roas15: true,
    roas30: true,
  });
  const [conversionVisible, setConversionVisible] = useState<Record<string, boolean>>({
    cv0: true,
    cv1: true,
    cv3: true,
    cv7: true,
    arpd0: true,
    arpd1: true,
    arpd3: true,
    arpd7: true,
    arppd0: true,
    arppd1: true,
    arppd3: true,
    arppd7: true,
  });

  const request = useMemo(
    () =>
      buildUaDashboardRequest(
        filters,
        dateRange,
      ),
    [filters, dateRange]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUaOverallApi(request)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load UA overall data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const chartData = useMemo(() => data?.chartData ?? [], [data?.chartData]);

  // Filter KPIs to only show: Spending, CPD, ROAS0, ROAS1, ROAS3, ROAS7
  const filteredKpis = useMemo(() => {
    const allowedLabels = ['Spend', 'CPD', 'ROAS 0', 'ROAS 1', 'ROAS 3', 'ROAS 7'];
    return (data?.kpiMetrics ?? []).filter((m) => allowedLabels.includes(m.label));
  }, [data?.kpiMetrics]);

  // Enhanced chart data with all ROAS values and CPD (handle partial API data)
  const spendingCpdData = useMemo(() => {
    const mapped = chartData.map((d: UaDashboardChartData & { roas7?: number }) => ({
      date: d.date,
      spend: d.spend,
      cpd: d.cpd,
    }));
    return fillMissingDatesInChart(mapped);
  }, [chartData]);

  const roasData = useMemo(() => {
    const mapped = chartData.map((d: UaDashboardChartData & { roas7?: number }) => ({
      date: d.date,
      roas0: d.roas0,
      roas1: d.roas1,
      roas3: d.roas3,
      roas7: d.roas7,
      roas15: d.roas15,
      roas30: d.roas30,
    }));
    return fillMissingDatesInChart(mapped);
  }, [chartData]);

  const conversionData = useMemo(() => {
    const mapped = chartData.map((d: UaDashboardChartData) => {
      return {
        date: d.date,
        cv0: d.cv0,
        cv1: d.cv1,
        cv3: d.cv3,
        cv7: d.cv7,
        arpd0: d.arpd0,
        arpd1: d.arpd1,
        arpd3: d.arpd3,
        arpd7: d.arpd7,
        arppd0: d.arppd0,
        arppd1: d.arppd1,
        arppd3: d.arppd3,
        arppd7: d.arppd7,
      };
    });
    return fillMissingDatesInChart(mapped);
  }, [chartData]);

  const conversionMetricConfig = {
    cv: {
      label: 'Conversions (CV)',
      keys: ['cv0', 'cv1', 'cv3', 'cv7'],
      labels: ['CV0', 'CV1', 'CV3', 'CV7'],
      format: (v: number) => formatPagePercentage(v)
    },
    arpd: {
      label: 'ARPD',
      keys: ['arpd0', 'arpd1', 'arpd3', 'arpd7'],
      labels: ['ARPD0', 'ARPD1', 'ARPD3', 'ARPD7'],
      format: (v: number) => formatPageCurrency(v)
    },
    arppd: {
      label: 'ARPPD',
      keys: ['arppd0', 'arppd1', 'arppd3', 'arppd7'],
      labels: ['ARPPD0', 'ARPPD1', 'ARPPD3', 'ARPPD7'],
      format: (v: number) => formatPageCurrency(v)
    },
  };

  const currentConfig = conversionMetricConfig[conversionMetric];

  const formatCurrencyAxis = (value: number) => {
    return formatPageCurrency(value);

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
      <section id="ua-overall" className="mb-8 scroll-mt-20">
        <h2 className="text-lg font-semibold mb-4 text-foreground/90">UA Overall</h2>
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <span>Loading UA overall data...</span>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="ua-overall" className="mb-8 scroll-mt-20">
        <h2 className="text-lg font-semibold mb-4 text-foreground/90">UA Overall</h2>
        <div className="rounded-lg border border-border bg-card p-4 text-destructive">
          {error}
        </div>
      </section>
    );
  }

  return (
    <section id="ua-overall" className="mb-8 scroll-mt-20">
      <h2 className="text-lg font-semibold mb-4 text-foreground/90">UA Overall</h2>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {filteredKpis.map((metric, index) => (
          <KPICard
            key={metric.label}
            {...metric}
            delay={index * 50}
          />
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending & CPD Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Spending & CPD by Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={spendingCpdData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={{ stroke: 'currentColor' }}
                    tickLine={false}
                    tickFormatter={formatChartDateLabel}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatPageCurrency}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatPageCurrency}
                  />
                  <Tooltip
                    labelFormatter={formatChartDateLabel}
                    content={
                      <CustomTooltipWithActions
                        formatter={(value: number, name: string) => {
                          if (name === 'spend') return [`$${value.toLocaleString()}`, 'Spending'];
                          return [`$${value.toFixed(2)}`, 'CPD'];
                        }}
                      />
                    }
                  />
                  <Legend
                    onClick={(e) => {
                      const key = e.dataKey as 'spend' | 'cpd';
                      setSpendingVisible(prev => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                    }}
                  />

                  <Bar
                    yAxisId="left"
                    dataKey="spend"
                    fill="var(--chart-4)"
                    hide={!spendingVisible.spend}
                  />

                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cpd"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={false}
                    hide={!spendingVisible.cpd}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* ROAS Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">ROAS by Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={roasData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={{ stroke: 'currentColor' }}
                    tickLine={false}
                    tickFormatter={formatChartDateLabel}
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatPagePercentage}
                  />
                  <Tooltip
                    labelFormatter={formatChartDateLabel}
                    labelStyle={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string) => [`${(value * 100).toFixed(1)}%`, name.toUpperCase()]}
                  />
                  <Legend
                    onClick={(e) => {
                      const key = e.dataKey as keyof typeof roasVisible;
                      setRoasVisible(prev => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                    }}
                    formatter={(value) => {
                      const active = roasVisible[value as keyof typeof roasVisible];
                      return (
                        <span
                          className={`text-xs cursor-pointer ${active ? 'text-muted-foreground' : 'opacity-40 line-through'
                            }`}
                        >
                          {value.toUpperCase()}
                        </span>
                      );
                    }}
                  />
                  {(['roas0', 'roas1', 'roas3', 'roas7', 'roas15', 'roas30'] as const).map((key, i) => (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={`var(--chart-${i + 1})`}
                      strokeWidth={2}
                      dot={false}
                      hide={!roasVisible[key]}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Conversion Metrics Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">{currentConfig.label} by Date</CardTitle>
              <Select value={conversionMetric} onValueChange={(v: 'cv' | 'arpd' | 'arppd') => setConversionMetric(v)}>
                <SelectTrigger className="w-[160px] h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cv">Conversions (CV)</SelectItem>
                  <SelectItem value="arpd">ARPD</SelectItem>
                  <SelectItem value="arppd">ARPPD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={conversionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={{ stroke: 'currentColor' }}
                    tickLine={false}
                    tickFormatter={formatChartDateLabel}
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={currentConfig.format}
                  />
                  <Tooltip
                    labelFormatter={formatChartDateLabel}
                    labelStyle={{ fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string) => {
                      const idx = currentConfig.keys.indexOf(name);
                      return [currentConfig.format(value), currentConfig.labels[idx] || name];
                    }}
                  />
                  <Legend
                    onClick={(e) => {
                      const key = e.dataKey as string;
                      setConversionVisible(prev => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                    }}
                    formatter={(value) => {
                      const active = conversionVisible[value];
                      const idx = currentConfig.keys.indexOf(value);
                      return (
                        <span
                          className={`text-xs cursor-pointer ${active ? 'text-muted-foreground' : 'opacity-40 line-through'
                            }`}
                        >
                          {currentConfig.labels[idx] || value}
                        </span>
                      );
                    }}
                  />
                  {currentConfig.keys.map((key, idx) => (
                    <Line
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={`var(--chart-${idx + 1})`}
                      strokeWidth={2}
                      dot={false}
                      hide={!conversionVisible[key]}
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

export default UAOverallSection;
