import { useState, useMemo, useEffect } from 'react';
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
import { getFallbacks, fetchDefaultBreakdown } from '@/lib/dashboard-adapter';

const {
  timeSeriesBreakdownByGeo: fallbackTimeSeriesByGeo,
  timeSeriesBreakdownByChannel: fallbackTimeSeriesByChannel,
  timeSeriesBreakdownByPlatform: fallbackTimeSeriesByPlatform,
  geoOptions: fallbackBreakdownByGeo,
  channelOptions: fallbackBreakdownByChannel,
  platformOptions: fallbackBreakdownByPlatform,
} = getFallbacks();

type BreakdownType = 'geo' | 'platform' | 'channel';
type RoasMetric = 'roas0' | 'roas1' | 'roas3' | 'roas7' | 'roas15' | 'roas30';
type MetricType = 'spending' | 'cpd' | 'roas';

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];

const BreakdownCharts = () => {
  const [breakdownType, setBreakdownType] = useState<BreakdownType>('geo');
  const [selectedRoas, setSelectedRoas] = useState<RoasMetric>('roas7');
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('spending');

  const [timeSeriesData, setTimeSeriesData] = useState<any>(fallbackTimeSeriesByGeo)
  const [summaryData, setSummaryData] = useState<any>(fallbackBreakdownByGeo)

  useEffect(() => {
    let mounted = true
    fetchDefaultBreakdown()
      .then((data) => {
        if (!mounted) return
        switch (breakdownType) {
          case 'geo':
            setTimeSeriesData(data.timeSeriesByGeo || fallbackTimeSeriesByGeo)
            setSummaryData(data.summaryByGeo || fallbackBreakdownByGeo)
            break
          case 'platform':
            setTimeSeriesData(data.timeSeriesByPlatform || fallbackTimeSeriesByPlatform)
            setSummaryData(data.summaryByPlatform || fallbackBreakdownByPlatform)
            break
          case 'channel':
            setTimeSeriesData(data.timeSeriesByChannel || fallbackTimeSeriesByChannel)
            setSummaryData(data.summaryByChannel || fallbackBreakdownByChannel)
            break
        }
      })
      .catch(() => {
        // keep fallback data on error
      })

    return () => {
      mounted = false
    }
  }, [breakdownType])

  const segments = Object.keys(timeSeriesData);

  // Transform time series data for multi-line charts
  const transformedSpendingData = useMemo(() => {
    const dates =
      timeSeriesData[segments[0]]?.map((d: { date: string }) => d.date) || [];
    return dates.map((date: string, idx: number) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.spending || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments]);

  const transformedCpdData = useMemo(() => {
    const dates =
      timeSeriesData[segments[0]]?.map((d: { date: string }) => d.date) || [];
    return dates.map((date: string, idx: number) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.cpd || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments]);

  const transformedRoasData = useMemo(() => {
    const dates =
      timeSeriesData[segments[0]]?.map((d: { date: string }) => d.date) || [];
    return dates.map((date: string, idx: number) => {
      const point: Record<string, any> = { date };
      segments.forEach(segment => {
        point[segment] = timeSeriesData[segment]?.[idx]?.[selectedRoas] || 0;
      });
      return point;
    });
  }, [timeSeriesData, segments, selectedRoas]);

  return (
    <div className="rounded-lg border border-border bg-card p-5">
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
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} horizontal={false} />
                <XAxis type="number" tick={{ fill: 'currentColor', fontSize: 10 }} className="text-muted-foreground" tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <YAxis type="category" dataKey="name" tick={{ fill: 'currentColor', fontSize: 11 }} className="text-muted-foreground" width={50} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }}
                  formatter={(value: number) => [`${(value * 100).toFixed(1)}%`]}
                />
                <Bar dataKey="roas0" fill="var(--chart-1)" radius={2} barSize={6} name="D0" />
                <Bar dataKey="roas1" fill="var(--chart-2)" radius={2} barSize={6} name="D1" />
                <Bar dataKey="roas3" fill="var(--chart-3)" radius={2} barSize={6} name="D3" />
                <Bar dataKey="roas7" fill="var(--chart-4)" radius={2} barSize={6} name="D7" />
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
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }}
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
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} tickFormatter={(v) => `$${v.toFixed(2)}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }}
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
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="date" tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} />
                <YAxis tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px' }}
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
