import { Fragment, useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { getFallbacks, fetchPerformanceDetail } from '@/lib/dashboard-adapter';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { buildUaDashboardRequest, buildUaPerformanceRequest, UaDashboardPerformanceItem } from '@/lib/api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import type { DateRange } from 'react-day-picker';
import type { DashboardFilters } from '@/lib/api-dashboard';
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon, TrendingUpIcon, TrendingDownIcon, MinusIcon, UsersIcon, SparklesIcon, AlertTriangleIcon, LightbulbIcon, Loader2Icon, CheckCircle2Icon, FlagIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type MetricPreset = 'cpi' | 'roas';
// type GroupBy = 'audience_name' | 'adset_name' | 'campaign_name';
type GroupBy = 'adset_name' | 'campaign_name';


// Group creative by similar name pattern
const groupCreatives = (data: UaDashboardPerformanceItem[], groupBy: GroupBy): UaDashboardPerformanceItem[] => {
  const grouped = new Map<string, UaDashboardPerformanceItem[]>();

  data.forEach(creative => {
    let baseName = creative.name;
    if (groupBy === 'campaign_name') {
      baseName = creative.name;
    } else if (groupBy === 'adset_name') {
      // Extract base pattern like "Lookalike X%" or "Engaged Users"
      const match = creative.name.match(/^([A-Za-z\s]+)(\d|$)/);
      baseName = match ? match[1].trim() : creative.name;
    }

    if (!grouped.has(baseName)) {
      grouped.set(baseName, []);
    }
    grouped.get(baseName)!.push(creative);
  });

  return Array.from(grouped.entries()).map(([baseName, creatives]) => {
    if (creatives.length === 1) return creatives[0];

    const totalSpending = creatives.reduce((sum, a) => sum + a.spending, 0);
    const totalImpressions = creatives.reduce((sum, a) => sum + a.impressions, 0);
    const totalClicks = creatives.reduce((sum, a) => sum + a.clicks, 0);
    const avgCpd = creatives.reduce((sum, a) => sum + a.cpd, 0) / creatives.length;
    const avgRoas7 = creatives.reduce((sum, a) => sum + a.roas_7, 0) / creatives.length;
    const avgCv7 = Math.floor(creatives.reduce((sum, a) => sum + a.cv_7, 0) / creatives.length);

    return {
      ...creatives[0],
      id: `grouped_${baseName}`,
      name: `${baseName} (${creatives.length} variants)`,
      spending: totalSpending,
      impressions: totalImpressions,
      clicks: totalClicks,
      ctr: (totalClicks / totalImpressions) * 100,
      cpd: avgCpd,
      roas_0: creatives.reduce((sum, a) => sum + a.roas_0, 0) / creatives.length,
      roas_1: creatives.reduce((sum, a) => sum + a.roas_1, 0) / creatives.length,
      roas_3: creatives.reduce((sum, a) => sum + a.roas_3, 0) / creatives.length,
      roas_7: avgRoas7,
      cv_7: avgCv7,
    };
  });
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

interface TargetAudienceAnalysisProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

type Metadata = {
  total: number
  page: number
  page_size: number
  total_pages: number
}

const TargetAudienceAnalysis = ({ filters, dateRange }: TargetAudienceAnalysisProps) => {
  const { keys } = useKeys();
  const { geoOptions, channelOptions, campaignOptions } = getFallbacks();
  const [geoFilter, setGeoFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [campaignFilter, setCampaignFilter] = useState('All');
  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [groupBy, setGroupBy] = useState<GroupBy>('adset_name');
  const [selectedAudience, setSelectedAudience] = useState<UaDashboardPerformanceItem | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [expandedCard, setExpandedCard] = useState<'working' | 'churning' | 'direction' | null>(null);
  const [audiences, setAudiences] = useState<UaDashboardPerformanceItem[]>([]);
  const [metadata, setMetadata] = useState<Metadata | null>(null)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overallAiSummary, setOverallAiSummary] = useState<{
    working: string;
    churning: string;
    direction: string;
    workingActions?: string[];
    churningActions?: string[];
    directionActions?: string[];
  } | null>(null);
  const [overallAiLoading, setOverallAiLoading] = useState(false);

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
  );

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)

    fetchPerformanceDetail(request)
      .then((res) => {
        if (!mounted) return

        setAudiences(res.items ?? [])
        setMetadata(res.metadata ?? null)
      })
      .catch((err) => {
        if (!mounted) return
        setError(err?.message ?? 'Failed to load data')
        setAudiences([])
        setMetadata(null)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [request]);

  useEffect(() => {
    if (audiences.length > 0 || !loading) {
      generateOverallAiSummary();
    }
  }, [audiences, loading]);

  const generateOverallAiSummary = async () => {
    setOverallAiLoading(true);
    setOverallAiSummary({
      working: 'Custom audiences (High Value Purchasers, Cart Abandoners) are delivering 25% higher ROAS than lookalikes. Lookalike 1% audiences in US/JP markets show strong performance.',
      churning: 'Broad lookalikes (3-5%) have declining efficiency with CPD increasing 15% WoW. Inactive user retargeting campaigns showing diminishing returns.',
      direction: 'Focus on tighter lookalikes (1-2%) based on revenue signals. Expand custom audience sources with in-app event data. Test new seed audiences from recent high-LTV users.',
      workingActions: [
        'Scale High Value Purchasers audience spend by 30%',
        'Create new 1% lookalike from Cart Abandoners seed',
        'Expand winning audiences to DE and UK geos',
        'Test frequency capping to maintain engagement',
      ],
      churningActions: [
        'Reduce 5% lookalike budgets by 40%',
        'Refresh Inactive Users audience with 30D window',
        'Pause underperforming broad audiences',
        'Archive lookalikes older than 90 days',
      ],
      directionActions: [
        'Build new seed from D7 paying users',
        'Test value-based lookalike optimization',
        'Implement audience overlap exclusions',
        'Create sequential retargeting funnels',
      ],
    });
    setOverallAiLoading(false);
  };

  const toggleCard = (card: 'working' | 'churning' | 'direction') => {
    setExpandedCard(expandedCard === card ? null : card);
  };

  const filteredData = useMemo(() => {
    let data = audiences.filter(audience => {
      return false;
      // if (geoFilter !== 'All' && audience.geo !== geoFilter) return false;
      // if (channelFilter !== 'All' && audience.channel !== channelFilter) return false;
      // if (campaignFilter !== 'All' && audience.campaign !== campaignFilter) return false;
      // return true;
    });

    return groupCreatives(data, groupBy);
  }, [audiences, geoFilter, channelFilter, campaignFilter, groupBy]);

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
      case 'top_performer':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"><TrendingUpIcon className="w-3 h-3 mr-1" /> Top</Badge>;
      case 'average':
        return <Badge variant="secondary"><MinusIcon className="w-3 h-3 mr-1" /> Avg</Badge>;
      case 'underperformer':
        return <Badge variant="destructive"><TrendingDownIcon className="w-3 h-3 mr-1" /> Low</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatCurrency = (num: number) => `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPercent = (num: number) => `${(num * 100).toFixed(1)}%`;
  const formatNumber = (num: number) => num.toLocaleString();

  const generateDayByDayData = () => {
    const dates = ['Jan 1', 'Jan 2', 'Jan 3', 'Jan 4', 'Jan 5', 'Jan 6', 'Jan 7'];
    return dates.map(date => ({
      date,
      spending: 3000 + Math.random() * 2000,
      cpd: 2 + Math.random() * 1,
      roas0: 0.1 + Math.random() * 0.05,
      roas1: 0.25 + Math.random() * 0.08,
      roas3: 0.4 + Math.random() * 0.1,
      roas7: 0.6 + Math.random() * 0.15,
    }));
  };

  if (loading) {
    return (
      <section id="target-audience" className="mb-8 scroll-mt-20">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Target Audience Analysis</CardTitle>
            <CardDescription>Performance breakdown by custom audiences and lookalikes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              Loading target audience...
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (error) {
    return (
      <section id="target-audience" className="mb-8 scroll-mt-20">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Target Audience Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-border p-4 text-destructive">{error}</div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section id="target-audience" className="mb-8 scroll-mt-20">
      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Target Audience Analysis</CardTitle>
              <CardDescription>Performance breakdown by custom audiences and lookalikes</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={groupBy} onValueChange={(v: GroupBy) => setGroupBy(v)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="audience_name">By Audience</SelectItem>
                  <SelectItem value="adset_name">By Ad Set</SelectItem>
                  <SelectItem value="campaign_name">By Campaign</SelectItem>
                </SelectContent>
              </Select>
              <Select value={geoFilter} onValueChange={setGeoFilter}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {geoOptions.map(option => (
                    <SelectItem key={option} value={option}>{option}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={channelFilter} onValueChange={setChannelFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {channelOptions.map(option => (
                    <SelectItem key={option} value={option}>{option}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={metricPreset} onValueChange={(v: MetricPreset) => setMetricPreset(v)}>
                <SelectTrigger className="w-[150px]">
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
        <CardContent className="space-y-6">
          {/* AI Summary Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* What's Working */}
            <Card className="border-emerald-500/30 bg-emerald-500/5">
              <Collapsible open={expandedCard === 'working'} onOpenChange={() => toggleCard('working')}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-emerald-400">
                    <SparklesIcon className="w-4 h-4" />
                    What's Working
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2Icon className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">{overallAiSummary?.working}</p>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full justify-between text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 p-2 h-auto">
                          <span className="text-xs font-medium">View optimization actions</span>
                          {expandedCard === 'working' ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-emerald-500/20 pt-3 space-y-2">
                          {overallAiSummary?.workingActions?.map((action, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group">
                              <CheckCircle2Icon className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                              <span className="group-hover:underline">{action}</span>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </>
                  )}
                </CardContent>
              </Collapsible>
            </Card>

            {/* What's Churning */}
            <Card className="border-destructive/30 bg-destructive/5">
              <Collapsible open={expandedCard === 'churning'} onOpenChange={() => toggleCard('churning')}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                    <AlertTriangleIcon className="w-4 h-4" />
                    What's Churning
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2Icon className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">{overallAiSummary?.churning}</p>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full justify-between text-destructive hover:text-destructive/80 hover:bg-destructive/10 p-2 h-auto">
                          <span className="text-xs font-medium">View optimization actions</span>
                          {expandedCard === 'churning' ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-destructive/20 pt-3 space-y-2">
                          {overallAiSummary?.churningActions?.map((action, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group">
                              <CheckCircle2Icon className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                              <span className="group-hover:underline">{action}</span>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </>
                  )}
                </CardContent>
              </Collapsible>
            </Card>

            {/* Direction */}
            <Card className="border-primary/30 bg-primary/5">
              <Collapsible open={expandedCard === 'direction'} onOpenChange={() => toggleCard('direction')}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-primary">
                    <LightbulbIcon className="w-4 h-4" />
                    Audience Direction
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2Icon className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">{overallAiSummary?.direction}</p>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full justify-between text-primary hover:text-primary/80 hover:bg-primary/10 p-2 h-auto">
                          <span className="text-xs font-medium">View optimization actions</span>
                          {expandedCard === 'direction' ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
                        </Button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-primary/20 pt-3 space-y-2">
                          {overallAiSummary?.directionActions?.map((action, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group">
                              <CheckCircle2Icon className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                              <span className="group-hover:underline">{action}</span>
                            </div>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </>
                  )}
                </CardContent>
              </Collapsible>
            </Card>
          </div>

          {/* Data Table */}
          <ScrollArea className="w-full whitespace-nowrap">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 sticky left-0 bg-card z-10"></TableHead>
                  <TableHead className="min-w-[200px] sticky left-10 bg-card z-10">Audience</TableHead>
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
                      <TableHead className="text-right text-muted-foreground">CV0</TableHead>
                      <TableHead className="text-right text-muted-foreground">CV7</TableHead>
                    </>
                  )}
                  <TableHead className="w-16">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((audience) => {
                  const isRowExpanded = expandedRows.has(audience.id);
                  const dayData = generateDayByDayData();

                  return (
                    <Fragment key={audience.id}>
                      <TableRow className="hover:bg-muted/30">
                        <TableCell className="sticky left-0 bg-card z-10">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => toggleRow(audience.id)}
                          >
                            {isRowExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium sticky left-10 bg-card z-10">{audience.name}</TableCell>
                        <TableCell>{getStatusBadge(audience.status)}</TableCell>
                        {metricPreset === 'cpi' ? (
                          <>
                            <TableCell className="text-right">{formatCurrency(audience.spending)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(audience.cpi)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(audience.cpm)}</TableCell>
                            <TableCell className="text-right">{audience.ctr.toFixed(2)}%</TableCell>
                            <TableCell className="text-right">{audience.cti.toFixed(2)}%</TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className="text-right">{formatCurrency(audience.spending)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(audience.cpd)}</TableCell>
                            <TableCell className="text-right">{formatPercent(audience.roas_0)}</TableCell>
                            <TableCell className="text-right">{formatPercent(audience.roas_1)}</TableCell>
                            <TableCell className="text-right">{formatPercent(audience.roas_3)}</TableCell>
                            <TableCell className="text-right">{formatPercent(audience.roas_7)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(audience.spending / (audience.cv_7 * 1.5)).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">${(audience.spending / audience.cv_7).toFixed(2)}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(Math.floor(audience.cv_7 * 1.5))}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{formatNumber(audience.cv_7)}</TableCell>
                          </>
                        )}
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedAudience(audience)}>
                            <ExternalLinkIcon className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>

                      {/* Day by day breakdown */}
                      {isRowExpanded && (
                        <TableRow className="bg-muted/30">
                          <TableCell colSpan={metricPreset === 'cpi' ? 10 : 14} className="p-0">
                            <div className="p-4 border-t border-border">
                              <p className="text-xs font-medium text-muted-foreground mb-2">Day by Day Performance</p>
                              <div className="rounded-lg border border-border bg-card overflow-hidden">
                                <Table>
                                  <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                      <TableHead className="text-xs">Date</TableHead>
                                      <TableHead className="text-xs text-right">Spending</TableHead>
                                      <TableHead className="text-xs text-right">CPD</TableHead>
                                      <TableHead className="text-xs text-right">ROAS0</TableHead>
                                      <TableHead className="text-xs text-right">ROAS1</TableHead>
                                      <TableHead className="text-xs text-right">ROAS3</TableHead>
                                      <TableHead className="text-xs text-right">ROAS7</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {dayData.map(day => (
                                      <TableRow key={day.date} className="hover:bg-muted/30">
                                        <TableCell className="text-xs"><DateCellWithAction date={day.date} /></TableCell>
                                        <TableCell className="text-xs text-right">{formatCurrency(day.spending)}</TableCell>
                                        <TableCell className="text-xs text-right">{formatCurrency(day.cpd)}</TableCell>
                                        <TableCell className="text-xs text-right">{formatPercent(day.roas0)}</TableCell>
                                        <TableCell className="text-xs text-right">{formatPercent(day.roas1)}</TableCell>
                                        <TableCell className="text-xs text-right">{formatPercent(day.roas3)}</TableCell>
                                        <TableCell className="text-xs text-right">{formatPercent(day.roas7)}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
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

      {/* Detail Dialog */}
      <Dialog open={!!selectedAudience} onOpenChange={() => setSelectedAudience(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UsersIcon className="w-5 h-5" />
              {selectedAudience?.name}
            </DialogTitle>
            <DialogDescription>
              Detailed performance across campaigns
            </DialogDescription>
          </DialogHeader>
          {selectedAudience && (
            <div className="space-y-4">
              <div className="flex gap-2">
                {getStatusBadge(selectedAudience.status)}
              </div>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-3 border border-border bg-card rounded-lg">
                  <p className="text-2xl font-bold">{formatCurrency(selectedAudience.spending)}</p>
                  <p className="text-xs text-muted-foreground">Total Spend</p>
                </div>
                <div className="text-center p-3 border border-border bg-card rounded-lg">
                  <p className="text-2xl font-bold">{formatNumber(selectedAudience.impressions)}</p>
                  <p className="text-xs text-muted-foreground">Installs</p>
                </div>
                <div className="text-center p-3 border border-border bg-card rounded-lg">
                  <p className="text-2xl font-bold">{formatPercent(selectedAudience.roas_7)}</p>
                  <p className="text-xs text-muted-foreground">ROAS7</p>
                </div>
                <div className="text-center p-3 border border-border bg-card rounded-lg">
                  <p className="text-2xl font-bold">{formatCurrency(selectedAudience.cpd)}</p>
                  <p className="text-xs text-muted-foreground">CPD</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default TargetAudienceAnalysis;
