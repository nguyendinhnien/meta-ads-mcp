import { useState, useEffect, useMemo, useCallback, useRef, Fragment } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { creativeTableData, channelOptions } from '@/lib/mockData';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { RowGroupingManager, GroupedRow, aggregateGroupMetrics, GroupDetailsDialog } from './RowGroupingManager';
import { TrendingUpIcon, TrendingDownIcon, ArrowRightIcon } from 'lucide-react';
import { buildUaDashboardRequest, buildUaPerformanceRequest, getUaPerformanceDailyApi, getUaPerformanceDetailApi, UaPerformanceGroupRequestDto, getUaPerformanceGroupApi } from '@/lib/api-dashboard';
import type { UaDashboardPerformanceDailyResponseDto, UaDashboardPerformanceDetailResponseDto, UaPerformanceEntityDto, UaPerformanceDailyEntityDto, UaPerformanceDailyMetricDto } from '@/lib/type-dashboard';
import type { DashboardFilters } from '@/lib/api-dashboard';
import type { DateRange } from 'react-day-picker';
import { saveLS, loadLS } from './local-storage';

type MetricPreset = 'cpi' | 'roas';
type ViewType = 'ad' | 'adset' | 'campaign';

// Helper: Generate a storage key based on filters + viewType
function generateGroupStorageKey(filters: DashboardFilters, viewType: ViewType): string {
  const filterStr = JSON.stringify({
    game: filters.game,
    geo: filters.geo,
    platform: filters.platform,
    channel: filters.channel,
    viewType,
  });
  // Simple hash to make key shorter
  return `creative_groups_${Buffer.from(filterStr).toString('base64').substring(0, 20)}`;
}

const DateCellWithAction = ({ date }: { date: string }) => {
  const hasActions = hasActionsForDate(date);
  const actions = getActionsForDate(date);

  if (!hasActions) return <span>{date}</span>;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="flex items-center gap-1 cursor-help">
            {date}
            <div className="relative h-3 w-3">
              <div className="absolute left-0 top-0 h-full w-[1px] bg-primary" />
              <div className="absolute left-[1px] top-[2px] h-[6px] w-[7px] bg-primary rounded-sm" />
            </div>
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

const CREATIVE_VIEW_LS_KEY = 'creative_analysis_view_v1';

const CreativeAnalysis = ({ filters, dateRange }: PerformanceDetailsProps) => {
  const [channelFilter, setChannelFilter] = useState('All');
  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [viewType, setViewType] = useState<ViewType>('campaign');
  const [selectedCreative, setSelectedCreative] = useState<UaPerformanceEntityDto | null>(null);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showSubMetrics, setShowSubMetrics] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [selectedForAction, setSelectedForAction] = useState<UaPerformanceEntityDto | null>(null);

  // Row grouping state
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [customGroups, setCustomGroups] = useState<GroupedRow[]>([]);
  const [viewingGroup, setViewingGroup] = useState<GroupedRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);

  const [loadingDaily, setLoadingDaily] = useState(true);
  const [errorDaily, setErrorDaily] = useState<string | null>(null);
  const [dataDaily, setDataDaily] = useState<UaDashboardPerformanceDailyResponseDto | null>(null);

  const originalDataRef = useRef<UaDashboardPerformanceDetailResponseDto | null>(null);
  const originalDailyRef = useRef<UaDashboardPerformanceDailyResponseDto | null>(null);

  // Prevent duplicate group rebuild calls (incl. dev StrictMode double-invoke)
  const lastGroupRebuildKeyRef = useRef<string | null>(null);

  const [searchName, setSearchName] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    saveLS(CREATIVE_VIEW_LS_KEY, {
      viewType,
      metricPreset,
    });
  }, [viewType, metricPreset]);

  // Save customGroups per filter+viewType combination
  useEffect(() => {
    if (customGroups.length > 0) {
      const groupKey = generateGroupStorageKey(filters, viewType);
      // Include viewType in saved groups so we can filter on load
      const groupsToSave = customGroups.map(g => ({
        ...g,
        viewType,
      }));
      saveLS(groupKey, groupsToSave);
    }
  }, [customGroups, filters, viewType]);

  const [isRestored, setIsRestored] = useState(false);

  useEffect(() => {
    const saved = loadLS<{
      viewType: ViewType;
      metricPreset: MetricPreset;
    }>(CREATIVE_VIEW_LS_KEY);

    if (saved) {
      setViewType(saved.viewType);
      setMetricPreset(saved.metricPreset);
    }

    setIsRestored(true);
  }, []);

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

  // Capture original snapshots (used for remove/restore)
  useEffect(() => {
    if (data && !originalDataRef.current) originalDataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (dataDaily && !originalDailyRef.current) originalDailyRef.current = dataDaily;
  }, [dataDaily]);

  // Load customGroups and rebuild metrics ONCE per (filters + viewType)
  useEffect(() => {
    if (!isRestored) return;
    if (!request) return;
    if (!data || !dataDaily) return;
    if (loading || loadingDaily) return;

    const groupKey = generateGroupStorageKey(filters, viewType);
    const rebuildKey = `${groupKey}|${viewType}`;

    if (lastGroupRebuildKeyRef.current === rebuildKey) return;
    lastGroupRebuildKeyRef.current = rebuildKey;

    const loadGroupsAndRebuild = async () => {
      const savedGroups = loadLS<(GroupedRow & { viewType?: ViewType })[]>(groupKey);

      if (!savedGroups || savedGroups.length === 0) {
        setCustomGroups([]);
        return;
      }

      // Filter groups for current viewType only (support older entries without viewType)
      const groupsForViewType = savedGroups.filter(g => (g.viewType ?? viewType) === viewType);

      if (groupsForViewType.length === 0) {
        setCustomGroups([]);
        return;
      }

      try {
        const groupParams = groupsForViewType.map(g => ({
          group_name: g.name,
          viewType: viewType,
          target_ids: g.memberIds,
        }));

        const res = await getUaPerformanceGroupApi(request, {
          group_params: groupParams,
        });

        if (!res?.results?.length) {
          setCustomGroups([]);
          return;
        }

        const allMemberIds = new Set<string>();
        groupsForViewType.forEach(g => {
          g.memberIds.forEach(id => allMemberIds.add(id));
        });

        setData(prev => {
          if (!prev) return prev;

          const nonGroupItems = prev.items.filter(
            item =>
              !groupsForViewType.some(g => g.id === item.id) &&
              !allMemberIds.has(item.id)
          );

          const rebuiltGroups = res.results.map(r => ({
            ...r.group_metrics,
            id: r.group_id,
            name: r.group_name,
            status: r.status,
          }));

          return {
            ...prev,
            items: [...rebuiltGroups, ...nonGroupItems],
            metadata: {
              ...prev.metadata,
              total: nonGroupItems.length + rebuiltGroups.length,
            },
          };
        });

        setDataDaily(prev => {
          if (!prev) return prev;

          const nonGroupDailyItems = prev.items.filter(
            item =>
              !groupsForViewType.some(g => g.id === item.id) &&
              !allMemberIds.has(item.id)
          );

          const rebuiltDailyGroups = res.results.map(r => ({
            id: r.group_id,
            name: r.group_name,
            daily_metrics: r.daily_metrics,
          }));

          return {
            ...prev,
            items: [...rebuiltDailyGroups, ...nonGroupDailyItems],
            metadata: {
              ...prev.metadata,
              total: nonGroupDailyItems.length + rebuiltDailyGroups.length,
            },
          };
        });

        setCustomGroups(groupsForViewType);
      } catch (e) {
        console.error('Failed to rebuild groups:', e);
        setCustomGroups([]);
      }
    };

    loadGroupsAndRebuild();
  }, [
    filters.game,
    filters.geo,
    filters.platform,
    filters.channel,
    viewType,
    isRestored,
    request,
    data,
    dataDaily,
    loading,
    loadingDaily,
  ]);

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
              {showSubMetrics && (
                <>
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
                </>
              )}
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

                {showSubMetrics && (
                  <>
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
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    );
  };

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.items;
  }, [data]);

  const searchFilteredData = useMemo(() => {
    if (!filteredData) return [];

    if (!searchName.trim()) return filteredData;

    const keyword = searchName.toLowerCase();

    return filteredData.filter(item =>
      item.name?.toLowerCase().includes(keyword)
    );
  }, [filteredData, searchName]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const toggleRowSelection = useCallback((id: string) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
  }, [selectedRows]);

  const mergeDailyGroupMetrics = (
    groupKey: string,
    groupName: string,
    dailyMetrics: UaPerformanceDailyMetricDto[]
  ) => {
    setDataDaily(prev => {
      if (!prev) return prev;

      // remove individual entities
      const filteredItems = prev.items.filter(
        item => item.id !== groupKey
      );

      const groupDailyItem: UaPerformanceDailyEntityDto = {
        id: groupKey,
        name: groupName,
        daily_metrics: dailyMetrics,
      };

      return {
        metadata: {
          ...prev.metadata,
          total: filteredItems.length + 1,
        },
        items: [groupDailyItem, ...filteredItems], // 👈 insert first
      };
    });
  };

  const handleCreateGroup = async (memberIds: string[], groupName: string) => {
    try {

      const res = await getUaPerformanceGroupApi(request, {
        group_params: [
          {
            group_name: groupName,
            viewType: viewType,
            target_ids: memberIds,
          },
        ],
      });

      const groupResult = res.results[0];

      setData(prev => {
        if (!prev) return prev;
        const filteredItems = prev.items.filter(
          item => !memberIds.includes(item.id)
        );

        const groupItem: UaPerformanceEntityDto = {
          ...groupResult.group_metrics,
          id: groupResult.group_id,
          name: groupResult.group_name,
          status: groupResult.status,
        };

        return {
          ...prev,
          items: [groupItem, ...filteredItems], // 👈 insert first
          metadata: {
            ...prev.metadata,
            total: filteredItems.length + 1,
          },
        };
      });

      // daily metrics handled below 👇
      mergeDailyGroupMetrics(groupResult.group_id, groupResult.group_name, groupResult.daily_metrics);

      const newGroup: GroupedRow = {
        id: groupResult.group_id,
        name: groupResult.group_name,
        memberIds,
        memberNames: filteredData.filter(d => memberIds.includes(d.id)).map(d => d.name),
      };
      setCustomGroups(prev => [...prev, newGroup]);

      generateOverallAiSummary();
    } catch (e) {
      toast.error('Create group failed');
    }
  };

  const handleRemoveGroup = (groupId: string) => {
    const group = customGroups.find(g => g.id === groupId);
    if (!group) return;

    setData(prev => {
      if (!prev || !originalDataRef.current) return prev;

      // remove group row
      const withoutGroup = prev.items.filter(
        item => item.id !== groupId
      );

      // restore originals from cache
      const restored = originalDataRef.current.items.filter(
        item => group.memberIds.includes(item.id)
      );

      return {
        metadata: {
          ...prev.metadata,
          total: withoutGroup.length + restored.length,
        },
        items: [...restored, ...withoutGroup], // restore on top or adjust order
      };
    });

    handleRemoveDailyGroup(groupId, group.memberIds);

    // Remove from customGroups and update localStorage
    setCustomGroups(prev => {
      const updated = prev.filter(g => g.id !== groupId);

      // Delete from localStorage
      if (updated.length > 0) {
        const groupKey = generateGroupStorageKey(filters, viewType);
        const groupsToSave = updated.map(g => ({
          ...g,
          viewType,
        }));
        saveLS(groupKey, groupsToSave);
      } else {
        // If no groups left, clear localStorage for this filter+viewType combo
        const groupKey = generateGroupStorageKey(filters, viewType);
        try {
          localStorage.removeItem(groupKey);
        } catch (e) {
          console.error('Failed to clear localStorage:', e);
        }
      }

      return updated;
    });

    toast.info('Group removed');
    generateOverallAiSummary();
  };

  const handleRemoveDailyGroup = (
    groupKey: string,
    memberIds: string[]
  ) => {
    setDataDaily(prev => {
      if (!prev || !originalDailyRef.current) return prev;

      // remove group daily entity
      const withoutGroup = prev.items.filter(
        item => item.id !== groupKey
      );

      // restore original daily entities
      const restored = originalDailyRef.current.items.filter(
        item => memberIds.includes(item.id)
      );

      return {
        metadata: {
          ...prev.metadata,
          total: withoutGroup.length + restored.length,
        },
        items: [...restored, ...withoutGroup],
      };
    });
  };

  const handleViewCreative = async (creative: UaPerformanceEntityDto) => {
    setSelectedCreative(creative);
    setAiSummary('');
    setAiLoading(true);

    try {
      setAiSummary(generateFallbackSummary(creative));
    } catch (error) {
      setAiSummary(generateFallbackSummary(creative));
    } finally {
      setAiLoading(false);
    }
  };

  const handleActionImmediately = (creative: UaPerformanceEntityDto) => {
    setSelectedForAction(creative);
    setActionDialogOpen(true);
  };

  const handleRedirectToAdsManager = (creative: UaPerformanceEntityDto) => {
    toast.info(`Redirecting to Ads Manager for: ${creative.name}`);
    window.open(`https://business.facebook.com/adsmanager?selected=${creative.id}`, '_blank');
  };

  const generateFallbackSummary = (creative: UaPerformanceEntityDto): string => {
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
    generateOverallAiSummary();
  }, []);

  const generateOverallAiSummary = async () => {
    setOverallAiLoading(true);
    setOverallAiSummary({
      working: `Strong hook-based creatives are driving the best CTR. Full videos with gameplay demonstrations show highest ROAS, particularly in US and UK markets.${customGroups.length > 0 ? ` Analysis based on ${customGroups.length} custom group(s).` : ''}`,
      churning: `${creativeTableData.filter(c => c.status === 'underperformer').length} creatives are underperforming, primarily older content with outdated messaging. Facebook channel shows declining performance across multiple creatives.`,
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

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUpIcon className="w-4 h-4 text-emerald-400" />;
      case 'down': return <TrendingDownIcon className="w-4 h-4 text-destructive" />;
      default:
        return (
          <div className="w-4 h-[2px] bg-muted-foreground rounded-full" />
        );
    }
  };

  const formatNumber = (num: number) => num.toLocaleString();
  const formatCurrency = (num: number) => `$${num.toFixed(2)}`;
  const formatPercent = (num: number) => `${(num * 100).toFixed(1)}%`;

  const getColSpan = () => {
    if (metricPreset === 'cpi') return 10;
    return showSubMetrics ? 14 : 10;
  };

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
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="campaign">Campaign</SelectItem>
                  <SelectItem value="adset">Ad Set</SelectItem>
                  <SelectItem value="ad">Ad</SelectItem>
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
                    {/* sparkle indicator */}
                    <div className="relative w-4 h-4">
                      <div className="absolute inset-0 rounded-full bg-emerald-400/30" />
                      <div className="absolute inset-[4px] rounded-full bg-emerald-400" />
                    </div>

                    What's Working

                    {customGroups.length > 0 && (
                      <Badge variant="secondary" className="ml-auto text-xs flex items-center">
                        {/* layers / count indicator */}
                        <div className="relative w-3 h-3 mr-1">
                          <div className="absolute inset-0 rounded-sm bg-muted-foreground/40" />
                          <div className="absolute inset-[2px] rounded-sm bg-muted-foreground" />
                        </div>
                        {customGroups.length}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {/* spinner */}
                      <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        {overallAiSummary?.working}
                      </p>

                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 p-2 h-auto"
                        >
                          <span className="text-xs font-medium">
                            View optimization actions
                          </span>

                          {/* chevron */}
                          <div
                            className={`w-3 h-3 border-r-2 border-b-2 border-current transition-transform ${expandedCard === 'working'
                              ? '-rotate-135'
                              : 'rotate-45'
                              }`}
                          />
                        </Button>
                      </CollapsibleTrigger>

                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-emerald-500/20 pt-3 space-y-2">
                          {overallAiSummary?.workingActions?.map((action, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group"
                            >
                              {/* check indicator */}
                              <div className="mt-1 w-3 h-3 rounded-full border border-emerald-400 flex items-center justify-center flex-shrink-0">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              </div>

                              <span className="group-hover:underline">
                                {action}
                              </span>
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
              <Collapsible
                open={expandedCard === 'churning'}
                onOpenChange={() => toggleCard('churning')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                    {/* alert indicator */}
                    <div className="relative w-4 h-4 flex-shrink-0">
                      <div className="absolute inset-0 rotate-45 border border-destructive/60" />
                      <div className="absolute inset-1 bg-destructive rounded-sm" />
                    </div>
                    What's Churning
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {/* spinner */}
                      <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        {overallAiSummary?.churning}
                      </p>

                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between text-destructive hover:text-destructive/80 hover:bg-destructive/10 p-2 h-auto"
                        >
                          <span className="text-xs font-medium">
                            View optimization actions
                          </span>

                          {/* chevron */}
                          <div
                            className={`w-3 h-3 border-r-2 border-b-2 border-current transition-transform ${expandedCard === 'churning'
                              ? '-rotate-135'
                              : 'rotate-45'
                              }`}
                          />
                        </Button>
                      </CollapsibleTrigger>

                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-destructive/20 pt-3 space-y-2">
                          {overallAiSummary?.churningActions?.map((action, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group"
                            >
                              {/* action marker */}
                              <div className="mt-1 w-3 h-3 rounded-sm bg-destructive flex-shrink-0" />

                              <span className="group-hover:underline">
                                {action}
                              </span>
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
              <Collapsible
                open={expandedCard === 'direction'}
                onOpenChange={() => toggleCard('direction')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-primary">
                    {/* lightbulb indicator */}
                    <div className="relative w-4 h-4 flex-shrink-0">
                      <div className="absolute inset-0 rounded-full bg-primary/20" />
                      <div className="absolute inset-[4px] rounded-full bg-primary" />
                    </div>
                    Creative Direction
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  {overallAiLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {/* spinner */}
                      <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
                      <span className="text-sm">Analyzing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        {overallAiSummary?.direction}
                      </p>

                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between text-primary hover:text-primary/80 hover:bg-primary/10 p-2 h-auto"
                        >
                          <span className="text-xs font-medium">
                            View optimization actions
                          </span>

                          {/* chevron */}
                          <div
                            className={`w-3 h-3 border-r-2 border-b-2 border-current transition-transform ${expandedCard === 'direction'
                              ? '-rotate-135'
                              : 'rotate-45'
                              }`}
                          />
                        </Button>
                      </CollapsibleTrigger>

                      <CollapsibleContent className="space-y-2">
                        <div className="border-t border-primary/20 pt-3 space-y-2">
                          {overallAiSummary?.directionActions?.map((action, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer group"
                            >
                              {/* action marker */}
                              <div className="mt-1 w-3 h-3 rounded-full bg-primary flex-shrink-0" />

                              <span className="group-hover:underline">
                                {action}
                              </span>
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

          {/* Row Grouping Manager */}
          <RowGroupingManager
            data={filteredData}
            selectedRows={selectedRows}
            onSelectionChange={setSelectedRows}
            groups={customGroups}
            onCreateGroup={handleCreateGroup}
            onRemoveGroup={handleRemoveGroup}
            onViewGroupDetails={setViewingGroup}
          />

          {/* Creative Table */}
          <div className="relative">
            <ScrollArea className="w-full whitespace-nowrap">
              <div className="rounded-md border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-8 sticky left-0 bg-muted/30 z-10"></TableHead>
                      <TableHead className="w-10 sticky left-8 bg-muted/30 z-10"></TableHead>
                      <TableHead className="min-w-[200px] sticky left-[72px] bg-muted/30 z-10">Creative Name</TableHead>
                      <TableHead>Status</TableHead>
                      {metricPreset === 'cpi' ? (
                        <>
                          <TableHead className="text-xs text-right">Spending</TableHead>
                          <TableHead className="text-xs text-right">CPI</TableHead>
                          <TableHead className="text-xs text-right">CPM</TableHead>
                          <TableHead className="text-xs text-right">CTR</TableHead>
                          <TableHead className="text-xs text-right">CTI</TableHead>
                        </>
                      ) : (
                        <>
                          <TableHead className="text-xs text-right">Spending</TableHead>
                          <TableHead className="text-xs text-right">CPD</TableHead>
                          <TableHead className="text-xs text-right">ROAS0</TableHead>
                          <TableHead className="text-xs text-right">ROAS1</TableHead>
                          <TableHead className="text-xs text-right">ROAS3</TableHead>
                          <TableHead className="text-xs text-right">ROAS7</TableHead>
                          {showSubMetrics && (
                            <>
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
                            </>
                          )}
                          <TableHead className="w-8">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={() => setShowSubMetrics(!showSubMetrics)}
                            >
                              {showSubMetrics ? (
                                /* minus */
                                <div className="w-3 h-0.5 bg-current" />
                              ) : (
                                /* plus */
                                <div className="relative w-3 h-3">
                                  <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                                  <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current" />
                                </div>
                              )}

                            </Button>
                          </TableHead>
                        </>
                      )}
                      <TableHead className="w-16 sticky right-0 bg-muted/30 z-20 border-l border-border/50">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {searchFilteredData.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={getColSpan()}
                          className="text-center py-8 text-muted-foreground"
                        >
                          No creatives match the selected filters
                        </TableCell>
                      </TableRow>
                    ) : (
                      searchFilteredData.map((item) => {
                        const isRowExpanded = expandedRows.has(item.id);
                        const isSelected = selectedRows.has(item.id);
                        const isCustomGroup = customGroups.some(group => group.id === item.id);

                        return (
                          <Fragment key={item.id}>
                            {/* MAIN ROW */}
                            <TableRow className={`hover:bg-muted/20 ${isSelected ? 'bg-primary/10' : ''}`}>
                              <TableCell className="sticky left-0 bg-card z-10">
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => toggleRowSelection(item.id)}
                                  disabled={isCustomGroup}
                                />
                              </TableCell>

                              <TableCell className="sticky left-8 bg-card z-10">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={() => toggleRow(item.id)}
                                >
                                  <div
                                    className={`w-3 h-3 border-r-2 border-b-2 border-current transition-transform ${isRowExpanded ? '-rotate-135' : 'rotate-45'
                                      }`}
                                  />
                                </Button>
                              </TableCell>

                              <TableCell className="font-medium sticky left-[72px] bg-card z-10">
                                <div className="flex items-center gap-2">
                                  {isCustomGroup && (
                                    <div className="relative w-4 h-4 flex-shrink-0">
                                      <div className="absolute inset-0 rounded-sm bg-primary/40" />
                                      <div className="absolute inset-[3px] rounded-sm bg-primary" />
                                    </div>
                                  )}
                                  {item.name}
                                </div>
                              </TableCell>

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

                                  {showSubMetrics && (
                                    <>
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

                                  <TableCell className="w-8" />
                                </>
                              )}

                              <TableCell className="sticky right-0 bg-card z-20 border-l border-border/50">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                      <div className="flex flex-col items-center justify-center gap-0.5">
                                        <div className="w-1 h-1 rounded-full bg-current" />
                                        <div className="w-1 h-1 rounded-full bg-current" />
                                        <div className="w-1 h-1 rounded-full bg-current" />
                                      </div>
                                    </Button>
                                  </DropdownMenuTrigger>

                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleViewCreative(item)}>
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleActionImmediately(item)}>
                                      Action immediately
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleRedirectToAdsManager(item)}>
                                      Redirect to Ads Manager
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>

                            {/* EXPANDED ROW */}
                            {isRowExpanded && (
                              <TableRow className="bg-muted/30">
                                <TableCell
                                  colSpan={metricPreset === 'cpi' ? 8 : showSubMetrics ? 22 : 10}
                                  className="p-0"
                                >
                                  <div className="pl-4 pt-4 pb-4 border-t border-border">
                                    <p className="text-xs font-medium text-muted-foreground mb-2">
                                      Day by Day Performance
                                    </p>
                                    <div className="rounded-lg border border-border bg-card overflow-hidden">
                                      {renderDayByDayTable(item.id)}
                                    </div>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </TableBody>

                </Table>
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>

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

      {/* Group Details Dialog */}
      <GroupDetailsDialog
        group={viewingGroup}
        data={filteredData}
        onClose={() => setViewingGroup(null)}
        formatCurrency={formatCurrency}
        formatPercent={formatPercent}
        formatNumber={formatNumber}
        getMetrics={(item) => ({
          spending: item.cpd * item.installs,
          cpd: item.cpd,
          roas7: item.roas_7,
          cv7: item.cv_7,
        })}
      />

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="relative w-5 h-5">
                {/* outer ring */}
                <div className="absolute inset-0 rounded-full border border-current" />

                {/* center dot */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-current" />
                </div>
              </div>
              Adjust Creative
            </DialogTitle>
            <DialogDescription>
              Make immediate adjustments to {selectedForAction?.name}
            </DialogDescription>
          </DialogHeader>
          {selectedForAction && (
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-secondary/30 rounded-lg">
                  <p className="text-xs text-muted-foreground">Current Status</p>
                  <p className="text-sm font-medium capitalize">{selectedForAction.status.replace('_', ' ')}</p>
                </div>
                <div className="p-3 bg-secondary/30 rounded-lg">
                  <p className="text-xs text-muted-foreground">Current Spending</p>
                  <p className="text-sm font-medium">{formatCurrency(selectedForAction.cpd * selectedForAction.installs)}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Quick Actions</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.success(`Paused ${selectedForAction.name}`);
                      setActionDialogOpen(false);
                    }}
                  >
                    Pause
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.success(`Increased budget for ${selectedForAction.name} by 20%`);
                      setActionDialogOpen(false);
                    }}
                  >
                    Increase Budget 20%
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.success(`Decreased budget for ${selectedForAction.name} by 20%`);
                      setActionDialogOpen(false);
                    }}
                  >
                    Decrease Budget 20%
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Creative Detail Modal */}
      <Dialog open={!!selectedCreative} onOpenChange={(open) => !open && setSelectedCreative(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedCreative && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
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
                          <div
                            className="w-0 h-0"
                            style={{
                              borderTop: '16px solid transparent',
                              borderBottom: '16px solid transparent',
                              borderLeft: '24px solid currentColor',
                            }}
                          />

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
                      <div className="relative w-4 h-4 text-primary">
                        <div className="absolute inset-0 rounded-full bg-current opacity-20" />
                        <div className="absolute inset-[4px] rounded-full bg-current" />
                      </div>

                      AI Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {aiLoading ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <div className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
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
                    <div className="text-lg font-semibold">{formatNumber(selectedCreative.installs)}</div>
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
                    <div className="relative w-4 h-4">
                      <div className="absolute left-0 top-1/2 w-3 h-0.5 -translate-y-1/2 bg-current" />
                      <div className="absolute right-0 top-1/2 w-2 h-2 -translate-y-1/2 rotate-45 border-t-2 border-r-2 border-current" />
                    </div>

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
                      {/* <TableBody>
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
                      </TableBody> */}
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
