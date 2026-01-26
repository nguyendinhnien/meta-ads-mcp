import { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ExternalLinkIcon } from 'lucide-react';
import {
  timeSeriesBreakdownByGeo,
  timeSeriesBreakdownByChannel,
  timeSeriesBreakdownByPlatform,
  breakdownByGeo,
  breakdownByChannel,
  breakdownByPlatform
} from '@/lib/mockData';

type BreakdownType = 'geo' | 'platform' | 'channel';
type RoasMetric = 'roas0' | 'roas1' | 'roas3' | 'roas7' | 'roas15' | 'roas30';
type MetricType = 'spending' | 'cpd' | 'roas';

const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--chart-6))',
];

const BreakdownCharts = () => {
  const [breakdownType, setBreakdownType] = useState<BreakdownType>('geo');
  const [selectedRoas, setSelectedRoas] = useState<RoasMetric>('roas7');
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('spending');

  const getTimeSeriesData = () => {
    switch (breakdownType) {
      case 'geo': return timeSeriesBreakdownByGeo;
      case 'platform': return timeSeriesBreakdownByPlatform;
      case 'channel': return timeSeriesBreakdownByChannel;
      default: return timeSeriesBreakdownByGeo;
    }
  };

  const getSummaryData = () => {
    switch (breakdownType) {
      case 'geo': return breakdownByGeo;
      case 'platform': return breakdownByPlatform;
      case 'channel': return breakdownByChannel;
      default: return breakdownByGeo;
    }
  };

  const timeSeriesData = getTimeSeriesData();
  const summaryData = getSummaryData();
  const segments = Object.keys(timeSeriesData);

  // Transform time series data for multi-line charts
  const transformedSpendingData = useMemo(() => {
    const dates = timeSeriesData[segments[0]]?.map(d => d.date) || [];
    return dates.map((date, idx) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.spending || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments]);

  const transformedCpdData = useMemo(() => {
    const dates = timeSeriesData[segments[0]]?.map(d => d.date) || [];
    return dates.map((date, idx) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.cpd || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments]);

  const transformedRoasData = useMemo(() => {
    const dates = timeSeriesData[segments[0]]?.map(d => d.date) || [];
    return dates.map((date, idx) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.[selectedRoas] || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments, selectedRoas]);

  return (
    <div className="glass-card rounded-lg p-5 animate-slide-up" style={{ animationDelay: '250ms' }}>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h3 className="font-semibold text-foreground/90">Breakdown Analysis</h3>
          <p className="text-xs text-muted-foreground mt-1">Time series performance by segment</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={breakdownType} onValueChange={(v) => setBreakdownType(v as BreakdownType)}>
            <SelectTrigger className="w-[110px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="geo">By Geo</SelectItem>
              <SelectItem value="platform">By Platform</SelectItem>
              <SelectItem value="channel">By Channel</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" className="gap-2 text-xs">
            <ExternalLinkIcon className="w-3 h-3" />
            View Details
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ROAS Comparison Bar Chart */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-3">ROAS Comparison (Summary)</h4>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryData} layout="vertical" margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} horizontal={false} />
                <XAxis type="number" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <YAxis type="category" dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} width={50} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`]}
                />
                <Bar dataKey="roas0" fill="hsl(var(--roas-0))" radius={2} barSize={6} name="D0" />
                <Bar dataKey="roas1" fill="hsl(var(--roas-1))" radius={2} barSize={6} name="D1" />
                <Bar dataKey="roas3" fill="hsl(var(--roas-3))" radius={2} barSize={6} name="D3" />
                <Bar dataKey="roas7" fill="hsl(var(--roas-7))" radius={2} barSize={6} name="D7" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending Trend - Multi-line */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-3">Spending Trend by {breakdownType.charAt(0).toUpperCase() + breakdownType.slice(1)}</h4>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={transformedSpendingData} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`]}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {segments.map((segment, idx) => (
                  <Line
                    key={segment}
                    type="monotone"
                    dataKey={segment}
                    stroke={COLORS[idx % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CPD Trend - Multi-line */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-3">CPD Trend by {breakdownType.charAt(0).toUpperCase() + breakdownType.slice(1)}</h4>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={transformedCpdData} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `$${v.toFixed(2)}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  formatter={(value: number) => [`$${value.toFixed(2)}`, 'CPD']}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {segments.map((segment, idx) => (
                  <Line
                    key={segment}
                    type="monotone"
                    dataKey={segment}
                    stroke={COLORS[idx % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ROAS Trend - Multi-line with selector */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-muted-foreground">ROAS Trend by {breakdownType.charAt(0).toUpperCase() + breakdownType.slice(1)}</h4>
            <Select value={selectedRoas} onValueChange={(v) => setSelectedRoas(v as RoasMetric)}>
              <SelectTrigger className="w-[90px] h-7 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="roas0">ROAS 0</SelectItem>
                <SelectItem value="roas1">ROAS 1</SelectItem>
                <SelectItem value="roas3">ROAS 3</SelectItem>
                <SelectItem value="roas7">ROAS 7</SelectItem>
                <SelectItem value="roas15">ROAS 15</SelectItem>
                <SelectItem value="roas30">ROAS 30</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={transformedRoasData} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`, selectedRoas.toUpperCase()]}
                />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
                {segments.map((segment, idx) => (
                  <Line
                    key={segment}
                    type="monotone"
                    dataKey={segment}
                    stroke={COLORS[idx % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakdownCharts;
