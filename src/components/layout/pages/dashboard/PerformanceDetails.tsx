import PaginationComponent from '@/components/custom/campaign-rules/PaginationComponent';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { buildUaDashboardRequest, buildUaPerformanceRequest, getUaPerformanceDailyApi, getUaPerformanceDetailApi } from '@/lib/api-dashboard';
import type { UaDashboardPerformanceDailyResponseDto, UaDashboardPerformanceDetailResponseDto, UaPerformanceEntityDto } from '@/lib/type-dashboard';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { useKeys } from '@/providers/keys-provider';
import type { DateRange } from 'react-day-picker';
import type { DashboardFilters } from '@/lib/api-dashboard';
import { ChevronDownIcon, ChevronUpIcon, FlagIcon } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';

type ViewType = 'campaign' | 'adset' | 'ad';
type MetricPreset = 'cpi' | 'roas';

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);

  const [loadingDaily, setLoadingDaily] = useState(true);
  const [errorDaily, setErrorDaily] = useState<string | null>(null);
  const [dataDaily, setDataDaily] = useState<UaDashboardPerformanceDailyResponseDto | null>(null);

  const [searchName, setSearchName] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  const baseRequest = useMemo(
    () => buildUaDashboardRequest(filters, dateRange),
    [filters, dateRange]
  )

  const request = useMemo(
    () =>
      buildUaPerformanceRequest(
        baseRequest,
        viewType,
        {
          page: currentPage,
          page_size: 10,
          search_name: undefined,
        }
      ),
    [baseRequest, currentPage, viewType]
  )

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUaPerformanceDetailApi(request)
      .then((res) => {
        if (!cancelled) {
          setData(res);
        }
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

  useEffect(() => {
    let cancelled = false;
    setLoadingDaily(true);
    setErrorDaily(null);
    getUaPerformanceDailyApi(request)
      .then((res) => {
        if (!cancelled) setDataDaily(res);
      })
      .catch((err) => {
        if (!cancelled) setErrorDaily(err?.message ?? 'Failed to load performance daily');
      })
      .finally(() => {
        if (!cancelled) setLoadingDaily(false);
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
    if (!status || status == null || status == undefined) {
      return <Badge variant="outline">{status}</Badge>;
    }
    switch (status.toLowerCase()) {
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

  const formatCurrency = (num: number | null | undefined) => {
    if (num == undefined && num == null) return '-';
    return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };
  const formatPercent = (num: number | null | undefined) => {
    if (num == undefined && num == null) return '-';
    return `${(num * 100).toFixed(1)}%`;
  };
  const formatNumber = (num: number | null | undefined) => {
    if (num == undefined && num == null) return '-';
    return num.toLocaleString();
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchName, viewType]);

  const filteredItems = useMemo(() => {
    if (!data?.items) return [];

    if (!searchName.trim()) return data.items;

    const keyword = searchName.toLowerCase();

    return data.items.filter(item =>
      item.name?.toLowerCase().includes(keyword)
    );
  }, [data, searchName]);

  const renderDayByDayTable = (targetId: string) => {
    if (loadingDaily || !dataDaily)
      return <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading...
      </div>

    const targetData = dataDaily.items.find(item => item.id === targetId);

    if (!targetData) return <div className="flex items-center justify-center py-12 text-muted-foreground">
      No data found
    </div>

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
            {targetData.daily_metrics.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell className="text-xs"><DateCellWithAction date={day.date} /></TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.spend)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpi!)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpm!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.ctr!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.cti!)}</TableCell>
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
              <TableHead className="text-xs text-right text-muted-foreground">CPP1</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPP3</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPP7</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU0</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU1</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU3</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CPPU7</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV0</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV1</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV3</TableHead>
              <TableHead className="text-xs text-right text-muted-foreground">CV7</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {targetData.daily_metrics.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell className="text-xs sticky left-0 bg-card z-10"><DateCellWithAction date={day.date} /></TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.spend)}</TableCell>
                <TableCell className="text-xs text-right">{formatCurrency(day.cpd!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas_0!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas_1!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas_3!)}</TableCell>
                <TableCell className="text-xs text-right">{formatPercent(day.roas_7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp_0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp_1!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp_3!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cpp_7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu_0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu_1!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu_3!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatCurrency(day.cppu_7!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv_0!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv_1!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv_3!)}</TableCell>
                <TableCell className="text-xs text-right text-muted-foreground">{formatNumber(day.cv_7!)}</TableCell>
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
            <div className="flex gap-2 flex-wrap">
              <input
                type="text"
                placeholder={`Search ${viewType} name...`}
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                className="
                  h-9 w-[220px] rounded-md border border-border bg-background
                  px-3 text-sm placeholder:text-muted-foreground
                  focus:outline-none focus:ring-2 focus:ring-primary/40
                "
              />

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
                      <TableHead className="text-right text-muted-foreground">CPP1</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPP3</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPP7</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPPU0</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPPU1</TableHead>
                      <TableHead className="text-right text-muted-foreground">CPPU3</TableHead>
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
                {filteredItems.map((item: UaPerformanceEntityDto) => {
                  const isRowExpanded = expandedRows.has(item.id);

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
                            <TableCell className="text-right">{formatCurrency(item.spend)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.cpi)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.cpm)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.ctr)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.cti)}</TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className="text-right">{formatCurrency(item.spend)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.cpd)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas_0)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas_1)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas_3)}</TableCell>
                            <TableCell className="text-right">{formatPercent(item.roas_7)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cpp_0)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cpp_1)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cpp_3)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cpp_7)}</TableCell>

                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cppu_0)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cppu_1)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cppu_3)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatCurrency(item.cppu_7)}</TableCell>

                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv_0)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv_1)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv_3)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(item.cv_7)}</TableCell>
                          </>
                        )}
                      </TableRow>

                      {/* Day by day breakdown */}
                      {isRowExpanded && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={metricPreset === 'cpi' ? 8 : 21} className="p-0">
                            <div className="p-4 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Day by Day Performance</p>
                              <div className="rounded-lg border border-border bg-card overflow-hidden">
                                {renderDayByDayTable(item.id)}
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

        <CardFooter className="flex flex-col items-center w-fit mx-auto">
          <PaginationComponent
            currentPage={currentPage}
            totalPages={data?.metadata?.total_pages || 1}
            totalItems={data?.metadata?.total || 0}
            onPageChange={setCurrentPage}
          />
        </CardFooter>
      </Card>
    </section>
  );
};

export default PerformanceDetails;
