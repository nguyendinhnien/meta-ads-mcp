import { useMemo } from "react";

import { ExternalLinkIcon, GripVerticalIcon, XIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";

import { availableMetrics } from "@/constants/dashboard-constants";

import { Widget } from "./CustomDashboard";

interface CustomWidgetProps {
  widget: Widget;
  onRemove: () => void;
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const CustomWidget = ({ widget, onRemove }: CustomWidgetProps) => {
  const getTimeSeriesData = () => {
    switch (widget.breakdown) {
      default:
        return {};
    }
  };

  const chartData = useMemo(() => {
    const timeSeriesData: Record<string, Array<{ date: string }>> = {};
    const segments = Object.keys(timeSeriesData);

    const dates = timeSeriesData[segments[0]]?.map((d: { date: string }) => d.date) || [];
    return dates.map((date: string, idx: number) => {
      const point: Record<string, any> = { date };
      segments.forEach((segment) => {
        const dayData = timeSeriesData[segment]?.[idx];
        if (dayData) {
          widget.metrics.forEach((metric) => {
            point[`${segment}_${metric}`] = (dayData as any)[metric] || 0;
          });
        }
      });
      return point;
    });
  }, [widget.metrics]);

  const segments = Object.keys(getTimeSeriesData());

  const formatValue = (value: number, metricId: string) => {
    const metric = availableMetrics.find((m) => m.id === metricId);
    if (!metric) return value;

    switch (metric.format) {
      case "currency":
        return `$${value.toLocaleString()}`;
      case "percentage":
        return `${(value * 100).toFixed(1)}%`;
      default:
        return value.toLocaleString();
    }
  };

  const renderLineChart = () => {
    if (!chartData || chartData.length === 0) {
      return (
        <div className="text-muted-foreground flex h-[180px] items-center justify-center text-sm">
          No data available
        </div>
      );
    }

    return (
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
          <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "10px" }} />
          {segments.length > 0 &&
            widget.metrics.length > 0 &&
            segments.map((segment, idx) =>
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
              }),
            )}
        </LineChart>
      </ResponsiveContainer>
    );
  };

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
          }}
        />
        <Legend wrapperStyle={{ fontSize: "10px" }} />
        {segments.map((segment, idx) =>
          widget.metrics.map((metric, mIdx) => (
            <Bar
              key={`${segment}_${metric}`}
              dataKey={`${segment}_${metric}`}
              name={`${segment} ${metric}`}
              fill={COLORS[(idx * widget.metrics.length + mIdx) % COLORS.length]}
              radius={[2, 2, 0, 0]}
            />
          )),
        )}
      </BarChart>
    </ResponsiveContainer>
  );

  const renderAreaChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
          }}
        />
        <Legend wrapperStyle={{ fontSize: "10px" }} />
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
          )),
        )}
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderComboChart = () => (
    <ResponsiveContainer width="100%" height={180}>
      <ComposedChart data={chartData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
        <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
          }}
        />
        <Legend wrapperStyle={{ fontSize: "10px" }} />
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
          }),
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );

  const renderChart = () => {
    switch (widget.type) {
      case "line":
        return renderLineChart();
      case "bar":
      case "column":
      case "stacked-bar":
        return renderBarChart();
      case "area":
        return renderAreaChart();
      case "combo":
        return renderComboChart();
      default:
        return renderLineChart();
    }
  };

  return (
    <div className="border-border bg-card rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GripVerticalIcon className="text-muted-foreground/50 h-4 w-4 cursor-grab" />
          <h4 className="text-foreground/90 text-sm font-medium">{widget.title}</h4>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <ExternalLinkIcon className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive h-7 w-7"
            onClick={onRemove}
          >
            <XIcon className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {renderChart()}
    </div>
  );
};

export default CustomWidget;
