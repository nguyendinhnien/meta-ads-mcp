import { useState, useMemo } from 'react';
import KPICard from './KPICard';
import { kpiMetrics, overallChartData } from '@/lib/mockData';
import { getActionsForDate } from '@/lib/uaActions';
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

// Custom tooltip with UA action remarks
const CustomTooltipWithActions = ({ active, payload, label, formatter }: any) => {
  if (!active || !payload || !payload.length) return null;

  const actions = getActionsForDate(label);

  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg max-w-xs">
      <div className="text-sm font-medium mb-2">{label}</div>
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

const UAOverallSection = () => {
  const [conversionMetric, setConversionMetric] = useState<'cv' | 'arpd' | 'arppd'>('cv');

  // Filter KPIs to only show: Spending, CPD, ROAS0, ROAS1, ROAS3, ROAS7
  const filteredKpis = useMemo(() => {
    const allowedLabels = ['Spending', 'CPD', 'ROAS 0', 'ROAS 1', 'ROAS 3', 'ROAS 7'];
    return kpiMetrics.filter(m => allowedLabels.includes(m.label));
  }, []);

  // Enhanced chart data with all ROAS values and CPD
  const spendingCpdData = useMemo(() => {
    return overallChartData.map(d => ({
      date: d.date,
      spending: d.spending,
      cpd: 2.3 + Math.random() * 0.5, // Mock CPD data
    }));
  }, []);

  const roasData = useMemo(() => {
    return overallChartData.map(d => ({
      date: d.date,
      roas0: d.roas0,
      roas1: d.roas1,
      roas3: d.roas3,
      roas7: d.roas7,
      roas15: d.roas7 * 1.3 + Math.random() * 0.05,
      roas30: d.roas7 * 1.7 + Math.random() * 0.05,
    }));
  }, []);

  const conversionData = useMemo(() => {
    return overallChartData.map(d => {
      const baseValue = 1000 + Math.random() * 500;
      return {
        date: d.date,
        cv0: Math.floor(baseValue),
        cv1: Math.floor(baseValue * 0.75),
        cv3: Math.floor(baseValue * 0.55),
        cv7: Math.floor(baseValue * 0.4),
        arpd0: 0.8 + Math.random() * 0.2,
        arpd1: 1.2 + Math.random() * 0.3,
        arpd3: 1.8 + Math.random() * 0.4,
        arpd7: 2.5 + Math.random() * 0.5,
        arppd0: 0.05 + Math.random() * 0.02,
        arppd1: 0.08 + Math.random() * 0.03,
        arppd3: 0.12 + Math.random() * 0.04,
        arppd7: 0.18 + Math.random() * 0.05,
      };
    });
  }, []);

  const conversionMetricConfig = {
    cv: {
      label: 'Conversions (CV)',
      keys: ['cv0', 'cv1', 'cv3', 'cv7'],
      labels: ['CV0', 'CV1', 'CV3', 'CV7'],
      format: (v: number) => v.toLocaleString()
    },
    arpd: {
      label: 'ARPD',
      keys: ['arpd0', 'arpd1', 'arpd3', 'arpd7'],
      labels: ['ARPD0', 'ARPD1', 'ARPD3', 'ARPD7'],
      format: (v: number) => `$${v.toFixed(2)}`
    },
    arppd: {
      label: 'ARPPD',
      keys: ['arppd0', 'arppd1', 'arppd3', 'arppd7'],
      labels: ['ARPPD0', 'ARPPD1', 'ARPPD3', 'ARPPD7'],
      format: (v: number) => `$${v.toFixed(3)}`
    },
  };

  const currentConfig = conversionMetricConfig[conversionMetric];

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
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v.toFixed(2)}`}
                  />
                  <Tooltip
                    content={
                      <CustomTooltipWithActions
                        formatter={(value: number, name: string) => {
                          if (name === 'spending') return [`$${value.toLocaleString()}`, 'Spending'];
                          return [`$${value.toFixed(2)}`, 'CPD'];
                        }}
                      />
                    }
                  />
                  <Legend formatter={(v) => <span className="text-xs text-muted-foreground">{v}</span>} />
                  <Bar yAxisId="left" dataKey="spending" fill="var(--chart-4)" radius={[4, 4, 0, 0]} opacity={0.8} />
                  <Line yAxisId="right" type="monotone" dataKey="cpd" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: 'var(--chart-1)' }} />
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
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number, name: string) => [`${(value * 100).toFixed(1)}%`, name.toUpperCase()]}
                  />
                  <Legend formatter={(v) => <span className="text-xs text-muted-foreground">{v.toUpperCase()}</span>} />
                  <Line type="monotone" dataKey="roas0" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="roas1" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="roas3" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="roas7" stroke="var(--chart-4)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="roas15" stroke="var(--chart-5)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="roas30" stroke="var(--primary)" strokeWidth={2} dot={false} />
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
                <SelectTrigger className="w-[140px] h-8">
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
                  />
                  <YAxis
                    tick={{ fill: 'currentColor', fontSize: 10 }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={currentConfig.format}
                  />
                  <Tooltip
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
                  <Legend formatter={(v) => {
                    const idx = currentConfig.keys.indexOf(v);
                    return <span className="text-xs text-muted-foreground">{currentConfig.labels[idx] || v}</span>;
                  }} />
                  <Line type="monotone" dataKey={currentConfig.keys[0]} stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey={currentConfig.keys[1]} stroke="var(--chart-2)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey={currentConfig.keys[2]} stroke="var(--chart-3)" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey={currentConfig.keys[3]} stroke="var(--chart-4)" strokeWidth={2} dot={false} />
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
