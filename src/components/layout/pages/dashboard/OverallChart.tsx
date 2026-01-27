import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { overallChartData } from '@/lib/mockData';
import { ExternalLinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

const OverallChart = () => {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-foreground/90">Spending & ROAS Overview</h3>
          <p className="text-xs text-muted-foreground mt-1">Daily performance metrics</p>
        </div>
        <Button variant="ghost" size="sm" className="gap-2 text-xs">
          <ExternalLinkIcon className="w-3 h-3" />
          View Details
        </Button>
      </div>

      <div className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={overallChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.5} />
            <XAxis
              dataKey="date"
              tick={{ fill: 'currentColor', fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={{ stroke: 'currentColor' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fill: 'currentColor', fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: 'currentColor', fontSize: 11 }}
              className="text-muted-foreground"
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
              }}
              labelStyle={{ color: 'var(--foreground)' }}
              formatter={(value: number, name: string) => {
                if (name === 'spending') return [`$${value.toLocaleString()}`, 'Spending'];
                return [`${(value * 100).toFixed(1)}%`, name.toUpperCase()];
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: '12px' }}
              formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
            />
            <Bar
              yAxisId="left"
              dataKey="spending"
              fill="var(--chart-4)"
              radius={[4, 4, 0, 0]}
              opacity={0.8}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="roas0"
              stroke="var(--chart-1)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="roas1"
              stroke="var(--chart-2)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="roas3"
              stroke="var(--chart-3)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="roas7"
              stroke="var(--chart-4)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default OverallChart;
