import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { geoOptions, channelOptions, campaignOptions } from '@/lib/mockData';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon, TrendingUpIcon, TrendingDownIcon, MinusIcon, UsersIcon, SparklesIcon, AlertTriangleIcon, LightbulbIcon, Loader2Icon, CheckCircle2Icon, FlagIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface AudienceData {
  id: string;
  name: string;
  type: 'custom_audience' | 'lookalike';
  geo: string;
  channel: string;
  campaign: string;
  spending: number;
  impressions: number;
  clicks: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas0: number;
  roas1: number;
  roas3: number;
  roas7: number;
  cv7: number;
  status: 'top_performer' | 'average' | 'underperformer';
}

type MetricPreset = 'cpi' | 'roas';
type GroupBy = 'audience_name' | 'adset_name' | 'campaign_name';

// Mock audience data
const audienceTableData: AudienceData[] = [
  { id: 'aud1', name: 'High Value Purchasers', type: 'custom_audience', geo: 'US', channel: 'Facebook', campaign: 'Summer Sale 2024', spending: 42500, impressions: 1850000, clicks: 92500, ctr: 5.0, installs: 17000, cpd: 2.50, roas0: 0.14, roas1: 0.31, roas3: 0.48, roas7: 0.76, cv7: 1020, status: 'top_performer' },
  { id: 'aud2', name: 'Lookalike 1% - Purchasers', type: 'lookalike', geo: 'US', channel: 'Facebook', campaign: 'Holiday Push', spending: 38200, impressions: 2100000, clicks: 84000, ctr: 4.0, installs: 14350, cpd: 2.66, roas0: 0.12, roas1: 0.28, roas3: 0.44, roas7: 0.68, cv7: 861, status: 'average' },
  { id: 'aud3', name: 'Lookalike 3% - Installers', type: 'lookalike', geo: 'UK', channel: 'Google', campaign: 'Brand Awareness', spending: 28900, impressions: 1450000, clicks: 50750, ctr: 3.5, installs: 9630, cpd: 3.00, roas0: 0.10, roas1: 0.24, roas3: 0.39, roas7: 0.58, cv7: 578, status: 'underperformer' },
  { id: 'aud4', name: 'Engaged Users 30D', type: 'custom_audience', geo: 'JP', channel: 'TikTok', campaign: 'Retargeting Q4', spending: 35600, impressions: 1620000, clicks: 89100, ctr: 5.5, installs: 15230, cpd: 2.34, roas0: 0.15, roas1: 0.33, roas3: 0.51, roas7: 0.79, cv7: 914, status: 'top_performer' },
  { id: 'aud5', name: 'Lookalike 2% - Revenue', type: 'lookalike', geo: 'DE', channel: 'Facebook', campaign: 'Summer Sale 2024', spending: 31400, impressions: 1380000, clicks: 55200, ctr: 4.0, installs: 11220, cpd: 2.80, roas0: 0.11, roas1: 0.26, roas3: 0.42, roas7: 0.64, cv7: 673, status: 'average' },
  { id: 'aud6', name: 'Inactive Users 60D', type: 'custom_audience', geo: 'KR', channel: 'Google', campaign: 'Holiday Push', spending: 18200, impressions: 780000, clicks: 23400, ctr: 3.0, installs: 5460, cpd: 3.33, roas0: 0.08, roas1: 0.19, roas3: 0.31, roas7: 0.48, cv7: 328, status: 'underperformer' },
  { id: 'aud7', name: 'Lookalike 5% - Broad', type: 'lookalike', geo: 'BR', channel: 'TikTok', campaign: 'Brand Awareness', spending: 22800, impressions: 1920000, clicks: 67200, ctr: 3.5, installs: 11400, cpd: 2.00, roas0: 0.12, roas1: 0.27, roas3: 0.43, roas7: 0.66, cv7: 684, status: 'average' },
  { id: 'aud8', name: 'Cart Abandoners', type: 'custom_audience', geo: 'US', channel: 'ASA', campaign: 'Retargeting Q4', spending: 26300, impressions: 920000, clicks: 55200, ctr: 6.0, installs: 12580, cpd: 2.09, roas0: 0.16, roas1: 0.35, roas3: 0.54, roas7: 0.84, cv7: 755, status: 'top_performer' },
];

// Group audiences by similar name pattern
const groupAudiences = (data: AudienceData[], groupBy: GroupBy): AudienceData[] => {
  const grouped = new Map<string, AudienceData[]>();

  data.forEach(audience => {
    let baseName = audience.name;
    if (groupBy === 'campaign_name') {
      baseName = audience.campaign;
    } else if (groupBy === 'adset_name') {
      // Extract base pattern like "Lookalike X%" or "Engaged Users"
      const match = audience.name.match(/^([A-Za-z\s]+)(\d|$)/);
      baseName = match ? match[1].trim() : audience.name;
    }

    if (!grouped.has(baseName)) {
      grouped.set(baseName, []);
    }
    grouped.get(baseName)!.push(audience);
  });

  return Array.from(grouped.entries()).map(([baseName, audiences]) => {
    if (audiences.length === 1) return audiences[0];

    const totalSpending = audiences.reduce((sum, a) => sum + a.spending, 0);
    const totalImpressions = audiences.reduce((sum, a) => sum + a.impressions, 0);
    const totalClicks = audiences.reduce((sum, a) => sum + a.clicks, 0);
    const totalInstalls = audiences.reduce((sum, a) => sum + a.installs, 0);
    const avgCpd = audiences.reduce((sum, a) => sum + a.cpd, 0) / audiences.length;
    const avgRoas7 = audiences.reduce((sum, a) => sum + a.roas7, 0) / audiences.length;
    const avgCv7 = Math.floor(audiences.reduce((sum, a) => sum + a.cv7, 0) / audiences.length);

    return {
      ...audiences[0],
      id: `grouped_${baseName}`,
      name: `${baseName} (${audiences.length} variants)`,
      spending: totalSpending,
      impressions: totalImpressions,
      clicks: totalClicks,
      ctr: (totalClicks / totalImpressions) * 100,
      installs: totalInstalls,
      cpd: avgCpd,
      roas0: audiences.reduce((sum, a) => sum + a.roas0, 0) / audiences.length,
      roas1: audiences.reduce((sum, a) => sum + a.roas1, 0) / audiences.length,
      roas3: audiences.reduce((sum, a) => sum + a.roas3, 0) / audiences.length,
      roas7: avgRoas7,
      cv7: avgCv7,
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

const TargetAudienceAnalysis = () => {
  const [audienceType, setAudienceType] = useState<'all' | 'custom_audience' | 'lookalike'>('all');
  const [geoFilter, setGeoFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [campaignFilter, setCampaignFilter] = useState('All');
  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [groupBy, setGroupBy] = useState<GroupBy>('audience_name');
  const [selectedAudience, setSelectedAudience] = useState<AudienceData | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [expandedCard, setExpandedCard] = useState<'working' | 'churning' | 'direction' | null>(null);
  const [overallAiSummary, setOverallAiSummary] = useState<{
    working: string;
    churning: string;
    direction: string;
    workingActions?: string[];
    churningActions?: string[];
    directionActions?: string[];
  } | null>(null);
  const [overallAiLoading, setOverallAiLoading] = useState(false);

  useEffect(() => {
    generateOverallAiSummary();
  }, []);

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
    let data = audienceTableData.filter(audience => {
      if (audienceType !== 'all' && audience.type !== audienceType) return false;
      if (geoFilter !== 'All' && audience.geo !== geoFilter) return false;
      if (channelFilter !== 'All' && audience.channel !== channelFilter) return false;
      if (campaignFilter !== 'All' && audience.campaign !== campaignFilter) return false;
      return true;
    });

    return groupAudiences(data, groupBy);
  }, [audienceType, geoFilter, channelFilter, campaignFilter, groupBy]);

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
              <Select value={audienceType} onValueChange={(v: typeof audienceType) => setAudienceType(v)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Audiences</SelectItem>
                  <SelectItem value="custom_audience">Custom</SelectItem>
                  <SelectItem value="lookalike">Lookalike</SelectItem>
                </SelectContent>
              </Select>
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
                    <Collapsible key={audience.id} open={isRowExpanded} onOpenChange={() => toggleRow(audience.id)} asChild>
                      <>
                        <TableRow className="hover:bg-muted/30">
                          <TableCell className="sticky left-0 bg-card z-10">
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                {isRowExpanded ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
                              </Button>
                            </CollapsibleTrigger>
                          </TableCell>
                          <TableCell className="font-medium sticky left-10 bg-card z-10">{audience.name}</TableCell>
                          <TableCell>{getStatusBadge(audience.status)}</TableCell>
                          {metricPreset === 'cpi' ? (
                            <>
                              <TableCell className="text-right">{formatCurrency(audience.spending)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(audience.spending / audience.installs)}</TableCell>
                              <TableCell className="text-right">{formatCurrency((audience.spending / audience.impressions) * 1000)}</TableCell>
                              <TableCell className="text-right">{audience.ctr.toFixed(2)}%</TableCell>
                              <TableCell className="text-right">{((audience.installs / audience.clicks) * 100).toFixed(2)}%</TableCell>
                            </>
                          ) : (
                            <>
                              <TableCell className="text-right">{formatCurrency(audience.spending)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(audience.cpd)}</TableCell>
                              <TableCell className="text-right">{formatPercent(audience.roas0)}</TableCell>
                              <TableCell className="text-right">{formatPercent(audience.roas1)}</TableCell>
                              <TableCell className="text-right">{formatPercent(audience.roas3)}</TableCell>
                              <TableCell className="text-right">{formatPercent(audience.roas7)}</TableCell>
                              <TableCell className="text-right text-muted-foreground">${(audience.spending / (audience.cv7 * 1.5)).toFixed(2)}</TableCell>
                              <TableCell className="text-right text-muted-foreground">${(audience.spending / audience.cv7).toFixed(2)}</TableCell>
                              <TableCell className="text-right text-muted-foreground">{formatNumber(Math.floor(audience.cv7 * 1.5))}</TableCell>
                              <TableCell className="text-right text-muted-foreground">{formatNumber(audience.cv7)}</TableCell>
                            </>
                          )}
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => setSelectedAudience(audience)}>
                              <ExternalLinkIcon className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>

                        {/* Day by day breakdown */}
                        <CollapsibleContent asChild>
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
                        </CollapsibleContent>
                      </>
                    </Collapsible>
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
                  <p className="text-2xl font-bold">{formatNumber(selectedAudience.installs)}</p>
                  <p className="text-xs text-muted-foreground">Installs</p>
                </div>
                <div className="text-center p-3 border border-border bg-card rounded-lg">
                  <p className="text-2xl font-bold">{formatPercent(selectedAudience.roas7)}</p>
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
