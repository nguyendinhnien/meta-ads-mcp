import { Fragment, useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { getUaPerformanceDetailApi, buildUaDashboardRequest, buildUaPerformanceRequest } from '@/lib/api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import type { UaDashboardPerformanceDetailResponseDto } from '@/lib/type-dashboard';
import type { DateRange } from 'react-day-picker';
import type { DashboardFilters } from '@/lib/api-dashboard';
import { ChevronDownIcon, ChevronUpIcon, FlagIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type ViewType = 'campaign' | 'adset' | 'ad';
type MetricPreset = 'cpi' | 'roas';

interface DayByDayData {
  date: string;
  spending: number;
  cpi?: number;
  cpm?: number;
  ctr?: number;
  cti?: number;
  cpd?: number;
  roas0?: number;
  roas1?: number;
  roas3?: number;
  roas7?: number;
  cpp0?: number;
  cpp7?: number;
  cppu0?: number;
  cppu7?: number;
  cv0?: number;
  cv1?: number;
  cv3?: number;
  cv7?: number;
}

const generateDayByDayData = (): DayByDayData[] => {
  const dates = ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5', 'Jan 6', 'Jan 7'];
  return dates.map(date => ({
    date,
    spending: 5000 + Math.random() * 3000,
    cpi: 1.5 + Math.random() * 1,
    cpm: 8 + Math.random() * 4,
    ctr: 2 + Math.random() * 2,
    cti: 0.5 + Math.random() * 0.5,
    cpd: 2 + Math.random() * 1,
    roas0: 0.1 + Math.random() * 0.05,
    roas1: 0.25 + Math.random() * 0.08,
    roas3: 0.4 + Math.random() * 0.1,
    roas7: 0.6 + Math.random() * 0.15,
    cpp0: 15 + Math.random() * 5,
    cpp7: 25 + Math.random() * 10,
    cppu0: 35 + Math.random() * 15,
    cppu7: 55 + Math.random() * 20,
    cv0: 300 + Math.floor(Math.random() * 100),
    cv1: 220 + Math.floor(Math.random() * 80),
    cv3: 160 + Math.floor(Math.random() * 60),
    cv7: 120 + Math.floor(Math.random() * 40),
  }));
};

const DateCellWithAction = ({ date }: { date: string }) => {
  const hasActions = hasActionsForDate(date);
  const actions = getActionsForDate(date);

  if (!hasActions) {
    return <span>{date}</span>;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex items-center gap-1 cursor-help">
            {date}
            <FlagIcon className="w-3 h-3 text-primary" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          <div className="text-xs font-medium text-primary mb-1">UA Actions</div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs">• {action.action}</div>
          ))}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

interface PerformanceDetailsProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const PerformanceDetails = ({ filters, dateRange }: PerformanceDetailsProps) => {
  const { keys } = useKeys();
  const [viewType, setViewType] = useState<ViewType>('campaign');
  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const baseRequest = useMemo(
    () => buildUaDashboardRequest(filters, dateRange),
    [filters, dateRange]
  )

  const request = useMemo(
    () =>
      buildUaPerformanceRequest(
        baseRequest,
        'ad', // targetType
        {
          page: 1,
          page_size: 50,
          search_name: undefined,
        }
      ),
    [baseRequest]
  )

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUaPerformanceDetailApi(request)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Failed to load performance detail');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [request]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Active</Badge>;
      case 'paused':
        return <Badge variant="secondary">Paused</Badge>;
      case 'ended':
        return <Badge variant="outline">Ended</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (num: number) => `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPercent = (num: number) => `${(num * 100).toFixed(1)}%`;
  const formatNumber = (num: number) => num.toLocaleString();

  const getData = () => {
    if (!data) return [];

    switch (viewType) {
      case 'campaign':
        return data.campaigns ?? [];
      case 'adset':
        return data.adSets ?? [];
      case 'ad':
        return data.ads ?? [];
      default:
        return [];
    }
  };

  const renderDayByDayTable = (dayData: DayByDayData[]) => {
    if (metricPreset === 'cpi') {
      return (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs">Date</TableHead>
              <TableHead className="text-xs text-right">Spending</TableHead>
              <TableHead className="text-xs text-right">CPI</TableHead>
              <TableHead className="text-xs text-right">CPM</TableHead>
              <TableHead className="text-xs text-right">CTR</TableHead>
              <TableHead className="text-xs text-right">CTI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dayData.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell className="text-xs"><DateCellWithAction date={day.date} /></TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.spending)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpi!)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpm!)}</TableCell>
                <TableCell className="text-xs text-right">{day.ctr!.toFixed(2)}%</TableCell>
                <TableCell className="text-xs text-right">{day.cti!.toFixed(2)}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      );
    }

    // ROAS preset with horizontal scroll for expanded metrics
    return (
      <ScrollArea className="w-full whitespace-nowrap">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs sticky left-0 bg-card z-10">Date</TableHead>
              <TableHead className="text-xs text-right">Spending</TableHead>
              <TableHead className="text-xs text-right">CPD</TableHead>
              <TableHead className="text-xs text-right">ROAS0</TableHead>
              <TableHead className="text-xs text-right">ROAS1</TableHead>
              <TableHead className="text-xs text-right">ROAS3</TableHead>
              <TableHead className="text-xs text-right">ROAS7</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPP0</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPP7</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU0</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU7</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV0</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV1</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV3</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV7</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dayData.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell className="text-xs sticky left-0 bg-card z-10"><DateCellWithAction date={day.date} /></TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.spending)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpd!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas0!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas1!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas3!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv1!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv3!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv7!)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    );
  };

  if (loading) {
    return (
      <section id="performance-details" className="mb-8 scroll-mt-20">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Performance Details</CardTitle>
            <CardDescription>Detailed analytics with expandable day-by-day breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              Loading performance detail...
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (error) {
    return (
      <section id="performance-details" className="mb-8 scroll-mt-20">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Performance Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-border p-4 text-destructive">{error}</div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section id="performance-details" className="mb-8 scroll-mt-20">
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Performance Details</CardTitle>
              <CardDescription>Detailed analytics with expandable day-by-day breakdown</CardDescription>
            </div>
            <div className="flex gap-2">
              <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="campaign">Campaign</SelectItem>
                  <SelectItem value="adset">Ad Set</SelectItem>
                  <SelectItem value="ad">Ad</SelectItem>
                </SelectContent>
              </Select>
              <Select value={metricPreset} onValueChange={(v: MetricPreset) => setMetricPreset(v)}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cpi">CPI-optimized</SelectItem>
                  <SelectItem value="roas">ROAS-optimized</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full whitespace-nowrap">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 sticky left-0 bg-card z-10"></TableHead>
                  <TableHead className="min-w-[200px] sticky left-10 bg-card z-10">Name</TableHead>
                  <TableHead>Status</TableHead>
                  {metricPreset === 'cpi' ? (
                    <>
                      <TableHead className="text-right">Spending</TableHead>
                      <TableHead className="text-right">CPI</TableHead>
                      <TableHead className="text-right">CPM</TableHead>
                      <TableHead className="text-right">CTR</TableHead>
                      <TableHead className="text-right">CTI</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead className="text-right">Spending</TableHead>
                      <TableHead className="text-right">CPD</TableHead>
                      <TableHead className="text-right">ROAS0</TableHead>
                      <TableHead className="text-right">ROAS1</TableHead>
                      <TableHead className="text-right">ROAS3</TableHead>
                      <TableHead className="text-right">ROAS7</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPP0</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPP7</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPPU0</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPPU7</TableHead>
                      <TableHead className="text-right text-muted-foreground">CV0</TableHead>
                      <TableHead className="text-right text-muted-foreground">CV1</TableHead>
                      <TableHead className="text-right text-muted-foreground">CV3</TableHead>
                      <TableHead className="text-right text-muted-foreground">CV7</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {getData().map((item: any) => {
                  const isRowExpanded = expandedRows.has(item.id);
                  const dayData = generateDayByDayData();

                  return (
                    <Fragment key={item.id}>
                      <TableRow className="hover:bg-muted/30">
                        <TableCell className="sticky left-0 bg-card z-10">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => toggleRow(item.id)}
                          >
                            {isRowExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium sticky left-10 bg-card z-10">{item.name}</TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                        {metricPreset === 'cpi' ? (
                          <>
                            <TableCell className="text-right">{formatCurrency(item.spending)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.spending / item.installs)}</TableCell>
                            <TableCell className="text-right">{formatCurrency((item.spending / item.impressions) * 1000)}</TableCell>
                            <TableCell className="text-right">{((item.clicks / item.impressions) * 100).toFixed(2)}%</TableCell>
                            <TableCell className="text-right">{((item.installs / item.clicks) * 100).toFixed(2)}%</TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className="text-right">{formatCurrency(item.spending)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.cpd)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas0 || 0.12)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas1 || 0.28)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas3 || 0.45)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas7)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(item.spending / (item.cv0 || 1000)).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(item.spending / (item.cv7 || 500)).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(item.spending / ((item.cv0 || 1000) * 0.3)).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(item.spending / ((item.cv7 || 500) * 0.3)).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv0 || 1000)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(Math.floor((item.cv0 || 1000) * 0.75))}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(Math.floor((item.cv7 || 500) * 1.2))}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv7 || 500)}</TableCell>
                          </>
                        )}
                      </TableRow>

                      {/* Day by day breakdown */}
                      {isRowExpanded && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={metricPreset === 'cpi' ? 8 : 17} className="p-0">
                            <div className="p-4 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Day by Day Performance</p>
                              <div className="rounded-lg border border-border bg-card overflow-hidden">
                                {renderDayByDayTable(dayData)}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>
    </section>
  );
};

export default PerformanceDetails;
