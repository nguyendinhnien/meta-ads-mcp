import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { getFallbacks, fetchPerformanceDetail, fetchPerformanceDaily } from '@/lib/dashboard-adapter';
import { buildUaDashboardRequest, buildUaPerformanceRequest, buildUaPerformanceDailyRequest } from '@/lib/api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import type { DateRange } from 'react-day-picker';
import type { DashboardFilters, UaPerformanceDailyItem, UaDashboardPerformanceItem } from '@/lib/api-dashboard';
import { ExternalLinkIcon, TrendingUpIcon, TrendingDownIcon, MinusIcon, SparklesIcon, LightbulbIcon, AlertTriangleIcon, ArrowRightIcon, Loader2Icon, ChevronDownIcon, ChevronUpIcon, CheckCircle2Icon, PlayIcon } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface CampaignBreakdown {
  campaign: string;
  impressions: number;
  ctr: number;
  installs: number;
  cpd: number;
  roas7: number;
  spend: number;
  trend: 'up' | 'down' | 'stable';
}

type MetricPreset = 'cpi' | 'roas';
type GroupBy = 'ad_name' | 'adset_name' | 'campaign_name';

const generateCampaignBreakdown = (creative: UaDashboardPerformanceItem): CampaignBreakdown[] => {
  const campaigns = ['Summer Blast 2024', 'Retargeting Q1', 'New Users Push', 'Holiday Special', 'Brand Awareness'];
  return campaigns.slice(0, 3 + Math.floor(Math.random() * 3)).map(campaign => ({
    campaign,
    impressions: Math.floor(creative.impressions * (0.15 + Math.random() * 0.35)),
    ctr: creative.ctr * (0.8 + Math.random() * 0.4),
    installs: Math.floor(creative.impressions * (0.15 + Math.random() * 0.35)),
    cpd: creative.cpd * (0.85 + Math.random() * 0.3),
    roas7: creative.roas_7 * (0.9 + Math.random() * 0.2),
    spend: Math.floor(1000 + Math.random() * 9000),
    trend: Math.random() > 0.6 ? 'up' : Math.random() > 0.3 ? 'stable' : 'down',
  }));
};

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

interface CreativeAnalysisProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const CreativeAnalysis = ({ filters, dateRange }: CreativeAnalysisProps) => {
  const { keys } = useKeys();
  const { geoOptions, channelOptions, campaignOptions } = getFallbacks();
  const [geoFilter, setGeoFilter] = useState('All');
  const [channelFilter, setChannelFilter] = useState('All');
  const [campaignFilter, setCampaignFilter] = useState('All');
  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [groupBy, setGroupBy] = useState<GroupBy>('ad_name');
  const [selectedCreative, setSelectedCreative] = useState<UaDashboardPerformanceItem | null>(null);
  const [campaignBreakdown, setCampaignBreakdown] = useState<CampaignBreakdown[]>([]);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [creatives, setCreatives] = useState<UaDashboardPerformanceItem[]>([]);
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
    let mounted = true
    setLoading(true)
    setError(null)

    fetchPerformanceDetail(request)
      .then((res) => {
        if (!mounted) return

        setCreatives(res.items ?? [])
      })
      .catch((err) => {
        if (!mounted) return
        setError(err?.message ?? 'Failed to load data')
        setCreatives([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [request]);

  const filteredData = useMemo(() => {
    let list = creatives.filter(creative => {
      return false;
      // if (geoFilter !== 'All' && creative.geo !== geoFilter) return false;
      // if (channelFilter !== 'All' && creative.channel !== channelFilter) return false;
      // if (campaignFilter !== 'All' && creative.campaign !== campaignFilter) return false;
      // return true;
    });
    return groupCreatives(list, groupBy);
  }, [creatives, geoFilter, channelFilter, campaignFilter, groupBy]);

  const handleViewCreative = async (creative: UaDashboardPerformanceItem) => {
    setSelectedCreative(creative);
    setCampaignBreakdown(generateCampaignBreakdown(creative));
    setAiSummary('');
    setAiLoading(true);

    try {
      // Supabase integration not available - using fallback
      // const response = await supabase.functions.invoke('ua-ai-analysis', {
      //   body: {
      //     type: 'creative_analysis',
      //     creative: {
      //       name: creative.name,
      //       status: creative.status,
      //       ctr: creative.ctr,
      //       cpd: creative.cpd,
      //       roas7: creative.roas7,
      //       impressions: creative.impressions,
      //       installs: creative.installs,
      //     },
      //   },
      // });

      // if (response.data?.summary) {
      //   setAiSummary(response.data.summary);
      // } else {
      //   setAiSummary(generateFallbackSummary(creative));
      // }
      setAiSummary(generateFallbackSummary(creative));
    } catch (error) {
      setAiSummary(generateFallbackSummary(creative));
    } finally {
      setAiLoading(false);
    }
  };

  const generateFallbackSummary = (creative: UaDashboardPerformanceItem): string => {
    const status = creative.status;
    if (status === 'top_performer') {
      return `**What's Working:** This creative shows strong performance with ${creative.ctr.toFixed(1)}% CTR and ${(creative.roas_7 * 100).toFixed(0)}% ROAS. It resonates well with users.\n\n**Recommendation:** Scale spend on this creative across more campaigns. Consider creating variations with similar hooks and pacing.`;
    } else if (status === 'underperformer') {
      return `**What's Churning:** This creative is underperforming with below-average CTR (${creative.ctr.toFixed(1)}%) and high CPD ($${creative.cpd.toFixed(2)}). User engagement drops off early.\n\n**Creative Direction:** Consider refreshing the opening hook, testing different value propositions, or adjusting the pacing.`;
    }
    return `**Performance Summary:** This creative shows average performance metrics. CTR at ${creative.ctr.toFixed(1)}% and ROAS at ${(creative.roas_7 * 100).toFixed(0)}% are within expected ranges.\n\n**Optimization Opportunity:** Test variations with different CTAs or visual treatments to potentially improve conversion rates.`;
  };

  // AI Summary for the overall creative performance
  const [overallAiSummary, setOverallAiSummary] = useState<{
    working: string;
    churning: string;
    direction: string;
    workingActions?: string[];
    churningActions?: string[];
    directionActions?: string[];
  } | null>(null);
  const [overallAiLoading, setOverallAiLoading] = useState(false);
  const [expandedCard, setExpandedCard] = useState<'working' | 'churning' | 'direction' | null>(null);

  useEffect(() => {
    if (creatives.length > 0 || !loading) {
      generateOverallAiSummary();
    }
  }, [creatives, loading]);

  const generateOverallAiSummary = async () => {
    setOverallAiLoading(true);
    // Fallback summary
    setOverallAiSummary({
      working: `Strong hook-based creatives are driving the best CTR. Full videos with gameplay demonstrations show highest ROAS, particularly in US and UK markets.`,
      churning: `${creatives.filter(c => c.status === 'underperformer').length} creatives are underperforming, primarily older content with outdated messaging. Facebook channel shows declining performance across multiple creatives.`,
      direction: `Double down on gameplay-focused hooks with clear value props. Test new variations with stronger CTAs. Consider refreshing content with recent game updates and seasonal themes.`,
      workingActions: [
        'Increase budget 20% on top-performing hooks in US market',
        'Create 3 new variations of best-performing creative',
        'Expand winning videos to UK and DE geos',
        'A/B test current top hooks with different CTAs',
      ],
      churningActions: [
        'Pause underperforming creatives with <0.5% CTR',
        'Refresh content with new game features',
        'Reduce Facebook spend by 30% and reallocate to TikTok',
        'Archive creatives older than 60 days with declining ROAS',
      ],
      directionActions: [
        'Brief creative team on gameplay-first hook strategy',
        'Test UGC-style hooks for authenticity appeal',
        'Create seasonal variants for Q1 campaigns',
        'Develop modular creative system for faster iteration',
      ],
    });
    setOverallAiLoading(false);
  };

  const toggleCard = (card: 'working' | 'churning' | 'direction') => {
    setExpandedCard(expandedCard === card ? null : card);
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

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUpIcon className="w-4 h-4 text-emerald-400" />;
      case 'down': return <TrendingDownIcon className="w-4 h-4 text-destructive" />;
      default: return <MinusIcon className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const formatNumber = (num: number) => num.toLocaleString();
  const formatCurrency = (num: number) => `$${num.toFixed(2)}`;
  const formatPercent = (num: number) => `${(num * 100).toFixed(1)}%`;

  if (loading) {
    return (
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Creative Analysis</CardTitle>
          <CardDescription>Breakdown of creative performance across dimensions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Loading creative analysis...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Creative Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border p-4 text-destructive">{error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Creative Analysis</CardTitle>
              <CardDescription>Breakdown of creative performance across dimensions</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={groupBy} onValueChange={(v: GroupBy) => setGroupBy(v)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ad_name">By Ad</SelectItem>
                  <SelectItem value="adset_name">By Ad Set</SelectItem>
                  <SelectItem value="campaign_name">By Campaign</SelectItem>
                </SelectContent>
              </Select>
              <Select value={geoFilter} onValueChange={setGeoFilter}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue placeholder="Geo" />
                </SelectTrigger>
                <SelectContent>
                  {geoOptions.map(option => (
                    <SelectItem key={option} value={option}>{option}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={channelFilter} onValueChange={setChannelFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Channel" />
                </SelectTrigger>
                <SelectContent>
                  {channelOptions.map(option => (
                    <SelectItem key={option} value={option}>{option}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={campaignFilter} onValueChange={setCampaignFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Campaign" />
                </SelectTrigger>
                <SelectContent>
                  {campaignOptions.map(option => (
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
            {/* What's Working Card */}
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

            {/* What's Churning Card */}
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

            {/* Creative Direction Card */}
            <Card className="border-primary/30 bg-primary/5">
              <Collapsible open={expandedCard === 'direction'} onOpenChange={() => toggleCard('direction')}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-primary">
                    <LightbulbIcon className="w-4 h-4" />
                    Creative Direction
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

          {/* Creative Table */}
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="rounded-md border border-border/50 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Creative Name</TableHead>
                    <TableHead>Geo</TableHead>
                    <TableHead>Channel</TableHead>
                    {metricPreset === 'cpi' ? (
                      <>
                        <TableHead className="text-right">Impressions</TableHead>
                        <TableHead className="text-right">CTR</TableHead>
                        <TableHead className="text-right">Installs</TableHead>
                        <TableHead className="text-right">CPI</TableHead>
                        <TableHead className="text-right">CPM</TableHead>
                      </>
                    ) : (
                      <>
                        <TableHead className="text-right">Impressions</TableHead>
                        <TableHead className="text-right">CPD</TableHead>
                        <TableHead className="text-right">ROAS 7</TableHead>
                        <TableHead className="text-right">CV7</TableHead>
                      </>
                    )}
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[80px]">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={metricPreset === 'cpi' ? 11 : 10} className="text-center py-8 text-muted-foreground">
                        No creatives match the selected filters
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredData.map((creative) => (
                      <TableRow key={creative.id} className="hover:bg-muted/20">
                        <TableCell className="text-2xl">{creative.name}</TableCell>
                        <TableCell className="font-medium">{creative.name}</TableCell>
                        <TableCell>{creative.name}</TableCell>
                        <TableCell>{creative.name}</TableCell>
                        {metricPreset === 'cpi' ? (
                          <>
                            <TableCell className="text-right">{formatNumber(creative.impressions)}</TableCell>
                            <TableCell className="text-right">{creative.ctr.toFixed(1)}%</TableCell>
                            <TableCell className="text-right">{formatNumber(creative.impressions)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(creative.cpd * 0.8)}</TableCell>
                            <TableCell className="text-right">{formatCurrency((creative.cpd * 1000) / creative.ctr)}</TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell className="text-right">{formatNumber(creative.impressions)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(creative.cpd)}</TableCell>
                            <TableCell className="text-right">{formatPercent(creative.roas_7)}</TableCell>
                            <TableCell className="text-right">{formatNumber(creative.cv_7)}</TableCell>
                          </>
                        )}
                        <TableCell>{getStatusBadge(creative.status)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleViewCreative(creative)}>
                            <ExternalLinkIcon className="w-3 h-3" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Showing {filteredData.length} creatives</span>
            <div className="flex gap-4">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500" /> Top Performers: {filteredData.filter(c => c.status === 'top_performer').length}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-muted-foreground" /> Average: {filteredData.filter(c => c.status === 'average').length}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-destructive" /> Underperformers: {filteredData.filter(c => c.status === 'underperformer').length}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Creative Detail Modal */}
      <Dialog open={!!selectedCreative} onOpenChange={(open) => !open && setSelectedCreative(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedCreative && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <span className="text-3xl">{selectedCreative.name}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      {selectedCreative.name}
                      {getStatusBadge(selectedCreative.status)}
                    </div>
                    <DialogDescription className="mt-1">
                      Performance breakdown across campaigns
                    </DialogDescription>
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* Creative Preview Frame */}
                <Card className="border-border/50 bg-muted/20">
                  <CardContent className="p-6">
                    <div className="aspect-video bg-gradient-to-br from-muted to-muted/50 rounded-lg flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" />
                      <div className="text-center z-10">
                        <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                          <PlayIcon className="w-8 h-8 text-primary" />
                        </div>
                        <p className="text-sm text-muted-foreground">Creative Preview</p>
                        <p className="text-xs text-muted-foreground/70 mt-1">{selectedCreative.name}</p>
                      </div>
                      <div className="absolute bottom-4 left-4 right-4 flex justify-between text-xs text-muted-foreground">
                        <span>Duration: 30s</span>
                        <span>Format: MP4</span>
                        <span>Size: 1080x1920</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Summary for this creative */}
                <Card className="border-primary/30 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <SparklesIcon className="w-4 h-4 text-primary" />
                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {aiLoading ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2Icon className="w-4 h-4 animate-spin" />
                        <span className="text-sm">Analyzing creative performance...</span>
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground whitespace-pre-line">
                        {aiSummary.split('**').map((part, i) =>
                          i % 2 === 1 ? <strong key={i} className="text-foreground">{part}</strong> : part
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Overall metrics */}
                <div className="grid grid-cols-5 gap-4">
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <div className="text-xs text-muted-foreground">Impressions</div>
                    <div className="text-lg font-semibold">{formatNumber(selectedCreative.impressions)}</div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <div className="text-xs text-muted-foreground">CTR</div>
                    <div className="text-lg font-semibold">{selectedCreative.ctr.toFixed(1)}%</div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <div className="text-xs text-muted-foreground">Installs</div>
                    <div className="text-lg font-semibold">{formatNumber(selectedCreative.impressions)}</div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <div className="text-xs text-muted-foreground">CPD</div>
                    <div className="text-lg font-semibold">{formatCurrency(selectedCreative.cpd)}</div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <div className="text-xs text-muted-foreground">ROAS 7</div>
                    <div className="text-lg font-semibold">{formatPercent(selectedCreative.roas_7)}</div>
                  </div>
                </div>

                {/* Campaign breakdown table */}
                <div>
                  <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                    <ArrowRightIcon className="w-4 h-4" />
                    Campaign Performance Breakdown
                  </h4>
                  <div className="rounded-md border border-border/50 overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead>Campaign</TableHead>
                          <TableHead className="text-right">Spend</TableHead>
                          <TableHead className="text-right">Impressions</TableHead>
                          <TableHead className="text-right">CTR</TableHead>
                          <TableHead className="text-right">Installs</TableHead>
                          <TableHead className="text-right">CPD</TableHead>
                          <TableHead className="text-right">ROAS 7</TableHead>
                          <TableHead className="text-center">Trend</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {campaignBreakdown.map((row, idx) => (
                          <TableRow key={idx} className="hover:bg-muted/20">
                            <TableCell className="font-medium">{row.campaign}</TableCell>
                            <TableCell className="text-right">${formatNumber(row.spend)}</TableCell>
                            <TableCell className="text-right">{formatNumber(row.impressions)}</TableCell>
                            <TableCell className="text-right">{row.ctr.toFixed(1)}%</TableCell>
                            <TableCell className="text-right">{formatNumber(row.installs)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.cpd)}</TableCell>
                            <TableCell className="text-right">{formatPercent(row.roas7)}</TableCell>
                            <TableCell className="text-center">{getTrendIcon(row.trend)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreativeAnalysis;
