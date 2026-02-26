import { useMemo } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart
} from 'recharts';
import { Button } from '@/components/ui/button';
import { XIcon, GripVerticalIcon, ExternalLinkIcon } from 'lucide-react';
import { Widget } from './CustomDashboard';
import { getFallbacks } from '@/lib/dashboard-adapter';

const {
  timeSeriesBreakdownByGeo,
  timeSeriesBreakdownByChannel,
  timeSeriesBreakdownByPlatform,
  kpiMetrics,
  campaignTableData,
  availableMetrics,
} = getFallbacks();

interface CustomWidgetProps {
  widget: Widget;
  onRemove: () => void;
}

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

const CustomWidget = ({ widget, onRemove }: CustomWidgetProps) => {
  const getTimeSeriesData = () => {
    switch (widget.breakdown) {
      case 'geo': return timeSeriesBreakdownByGeo;
      case 'platform': return timeSeriesBreakdownByPlatform;
      case 'channel': return timeSeriesBreakdownByChannel;
      default: return timeSeriesBreakdownByGeo;
    }
  };

  const chartData = useMemo(() => {
    const timeSeriesData = getTimeSeriesData();
    const segments = Object.keys(timeSeriesData);

    const dates =
      timeSeriesData[segments[0]]?.map((d: { date: string }) => d.date) || [];
    return dates.map((date: string, idx: number) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        const dayData = timeSeriesData[segment]?.[idx];
        if (dayData) {
          widget.metrics.forEach(metric => {
            point[`${segment}_${metric}`] = (dayData as any)[metric] || 0;
          });
        }
      });
      return point;
    });
  }, [widget.breakdown, widget.metrics]);

  const segments = Object.keys(getTimeSeriesData());

  const formatValue = (value: number, metricId: string) => {
    const metric = availableMetrics.find(m => m.id === metricId);
    if (!metric) return value;

    switch (metric.format) {
      case 'currency': return `$${value.toLocaleString()}`;
      case 'percentage': return `${(value * 100).toFixed(1)}%`;
      default: return value.toLocaleString();
    }
  };

  const renderKPIWidget = () => {
    const relevantKPIs = kpiMetrics.filter(k =>
      widget.metrics.some(m => k.label.toLowerCase().replace(/\s+/g, '') === m.toLowerCase())
    );

    return (
      <div className="grid grid-cols-3 gap-3">
        {widget.metrics.map((metricId, idx) => {
          const kpi = kpiMetrics.find(k =>
            k.label.toLowerCase().replace(/\s+/g, '') === metricId.toLowerCase() ||
            k.label.toLowerCase() === metricId.replace(/(\d+)/, ' $1').toLowerCase()
          );

          if (!kpi) return null;

          const change = ((kpi.value - kpi.previousValue) / kpi.previousValue * 100);
          const isPositive = change >= 0;

          return (
            <div key={metricId} className="text-center p-3 rounded-lg border border-border bg-card">
              <p className="text-xs text-muted-foreground mb-1">{kpi.label}</p>
              <p className="text-lg font-semibold">
                {kpi.format === 'currency' && '$'}
                {kpi.format === 'percentage'
                  ? `${(kpi.value * 100).toFixed(0)}%`
                  : kpi.value.toLocaleString()}
              </p>
              <p className={`text-xs ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                {isPositive ? '+' : ''}{change.toFixed(1)}%
              </p>
            </div>
          );
        })}
      </div>
    );
  };

  const renderTableWidget = () => {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/50">
              <th className="text-left py-2 px-2 text-muted-foreground font-medium">Campaign</th>
              {widget.metrics.map(m => (
                <th key={m} className="text-right py-2 px-2 text-muted-foreground font-medium">
                  {availableMetrics.find(am => am.id === m)?.label || m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {campaignTableData.slice(0, 5).map(campaign => (
              <tr key={campaign.id} className="border-b border-border/30">
                <td className="py-2 px-2">{campaign.name}</td>
                {widget.metrics.map(m => (
                  <td key={m} className="text-right py-2 px-2 mono text-xs">
                    {formatValue((campaign as any)[m] || 0, m)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderLineChart = () => {
    if (!chartData || chartData.length === 0) {
      return (
        <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">
          No data available
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
          <XAxis
            dataKey="date"
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
          />
          <YAxis
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: '8px'
            }}
          />
          <Legend wrapperStyle={{ fontSize: '10px' }} />
          {segments.length > 0 && widget.metrics.length > 0 && segments.map((segment, idx) =>
            widget.metrics.map((metric, mIdx) => {
              const dataKey = `${segment}_${metric}`;
              return (
                <Line
                  key={dataKey}
                  type="monotone"
                  dataKey={dataKey}
                  name={`${segment} ${metric}`}
                  stroke={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  isAnimationActive={false}
                />
              );
            })
          )}
        </LineChart>
      </ResponsiveContainer>
    );
  };

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis
          dataKey="date"
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <YAxis
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '8px'
          }}
        />
        <Legend wrapperStyle={{ fontSize: '10px' }} />
        {segments.map((segment, idx) =>
          widget.metrics.map((metric, mIdx) => (
            <Bar
              key={`${segment}_${metric}`}
              dataKey={`${segment}_${metric}`}
              name={`${segment} ${metric}`}
              fill={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
              radius={[2, 2, 0, 0]}
            />
          ))
        )}
      </BarChart>
    </ResponsiveContainer>
  );

  const renderAreaChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis
          dataKey="date"
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <YAxis
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '8px'
          }}
        />
        <Legend wrapperStyle={{ fontSize: '10px' }} />
        {segments.map((segment, idx) =>
          widget.metrics.map((metric, mIdx) => (
            <Area
              key={`${segment}_${metric}`}
              type="monotone"
              dataKey={`${segment}_${metric}`}
              name={`${segment} ${metric}`}
              stroke={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
              fill={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
              fillOpacity={0.2}
            />
          ))
        )}
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderComboChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <ComposedChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis
          dataKey="date"
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <YAxis
          tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '8px'
          }}
        />
        <Legend wrapperStyle={{ fontSize: '10px' }} />
        {segments.map((segment, idx) =>
          widget.metrics.map((metric, mIdx) => {
            const isFirst = mIdx === 0;
            if (isFirst) {
              return (
                <Bar
                  key={`${segment}_${metric}`}
                  dataKey={`${segment}_${metric}`}
                  name={`${segment} ${metric}`}
                  fill={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
                  radius={[2, 2, 0, 0]}
                />
              );
            }
            return (
              <Line
                key={`${segment}_${metric}`}
                type="monotone"
                dataKey={`${segment}_${metric}`}
                name={`${segment} ${metric}`}
                stroke={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
                strokeWidth={2}
                dot={{ r: 2 }}
              />
            );
          })
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );

  const renderChart = () => {
    switch (widget.type) {
      case 'kpi': return renderKPIWidget();
      case 'table': return renderTableWidget();
      case 'line': return renderLineChart();
      case 'bar':
      case 'column':
      case 'stacked-bar': return renderBarChart();
      case 'area': return renderAreaChart();
      case 'combo': return renderComboChart();
      default: return renderLineChart();
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <GripVerticalIcon className="w-4 h-4 text-muted-foreground/50 cursor-grab" />
          <h4 className="text-sm font-medium text-foreground/90">{widget.title}</h4>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <ExternalLinkIcon className="w-3 h-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={onRemove}>
            <XIcon className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {renderChart()}
    </div>
  );
};

export default CustomWidget;
