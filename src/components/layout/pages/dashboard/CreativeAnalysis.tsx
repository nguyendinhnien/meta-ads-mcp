import PaginationComponent from '@/components/custom/campaign-rules/PaginationComponent';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useDashboardApi, buildUaDashboardRequest, buildUaPerformanceRequest, type DashboardFilters } from '@/lib/hooks/use-api-dashboard';
import { creativeTableData } from '@/lib/mockData';
import type { UaDashboardPerformanceDailyResponseDto, UaDashboardPerformanceDetailResponseDto, UaPerformanceDailyEntityDto, UaPerformanceDailyMetricDto, UaPerformanceEntityDto } from '@/lib/type-dashboard';
import { getActionsForDate, hasActionsForDate } from '@/lib/uaActions';
import { EllipsisIcon, ExternalLinkIcon, SettingsIcon, TrendingDownIcon, TrendingUpIcon, ArrowUpIcon, ArrowDownIcon, ArrowUpDownIcon, Maximize2Icon, XIcon } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { toast } from 'sonner';
import { BreakdownDialog } from './CreativeAnalysis.breakdown';
import { loadLS, saveLS } from './local-storage';
import {
  CollapsibleMetricsButton,
  CpiMetricCells,
  CpiMetricHeaders,
  RoasMetricCells,
  RoasMetricHeaders,
  RowExpandedButton,
  type SortState,
} from "./PerformanceDetails.table";
import { GroupDetailsDialog, GroupedRow, RowGroupingManager } from './RowGroupingManager';
import { formatPageCurrency, formatPageNumber, formatPagePercentage } from './utils/format-utils';

type MetricPreset = 'cpi' | 'roas';
type ViewType = 'ad' | 'adset' | 'campaign';

function normalizeFilterValue(
  value?: string | string[]
): string {
  if (!value) return 'all';
  if (Array.isArray(value)) return value.join(',');
  return value;
}

// Helper: Generate a storage key per (instanceId + viewType + metricPreset only - NOT page)
function generateGroupStorageKey(
  viewType: ViewType,
  instanceId: string,
) {
  // Persist groups by instance + level only (not by metric preset)
  return [
    'creative_groups',
    instanceId,
    viewType,
  ].join('::');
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
  instanceId?: string;
  onClone?: (instanceId: string) => void;
  onDelete?: (instanceId: string) => void;
  canDelete?: boolean;
  canClone?: boolean;
}

const CREATIVE_VIEW_LS_KEY = 'creative_analysis_view_v1';

type SortOrder = 'asc' | 'desc' | null;

// Hook for managing sort state with localStorage by instanceId
const useSortState = (storageKey: string, instanceId: string): [SortState, (column: string) => void] => {
  const [sortState, setSortState] = useState<SortState>({ column: 'spend', order: 'desc' });

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(storageKey + '_' + instanceId);
      if (saved) {
        try {
          setSortState(JSON.parse(saved));
        } catch {
          setSortState({ column: 'spend', order: 'desc' });
        }
      }
    }
  }, [storageKey, instanceId]);

  const handleSort = (column: string) => {
    setSortState(prev => {
      let newOrder: SortOrder = null;

      // If clicking the same column, cycle through: desc -> asc -> null
      if (prev.column === column) {
        if (prev.order === 'desc') {
          newOrder = 'asc';
        } else if (prev.order === 'asc') {
          newOrder = null;
        } else {
          newOrder = 'desc';
        }
      } else {
        // Clicking a new column, start with descending
        newOrder = 'desc';
      }

      const newState = { column: newOrder ? column : null, order: newOrder };

      // Save to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem(storageKey + '_' + instanceId, JSON.stringify(newState));
      }

      return newState;
    });
  };

  return [sortState, handleSort];
};

// Sortable column header component
const SortableColumnHeader = ({
  label,
  column,
  sortState,
  onSort
}: {
  label: string;
  column: string;
  sortState: SortState;
  onSort: (column: string) => void
}) => {
  const isActive = sortState.column === column;

  return (
    <TableHead
      onClick={() => onSort(column)}
      className="cursor-pointer select-none hover:bg-muted/50 transition-colors"
    >
      <div className="flex items-center gap-2">
        <span>{label}</span>
        {!isActive && <ArrowUpDownIcon className="w-4 h-4 text-muted-foreground" />}
        {isActive && sortState.order === 'asc' && <ArrowUpIcon className="w-4 h-4 text-primary" />}
        {isActive && sortState.order === 'desc' && <ArrowDownIcon className="w-4 h-4 text-primary" />}
      </div>
    </TableHead>
  );
};

export const formatCurrency = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPageCurrency(num);
};
export const formatPercent = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPagePercentage(num);
};
export const formatNumber = (num: number | null | undefined) => {
  if (num == undefined && num == null) return '-';
  return formatPageNumber(num);
};

const CreativeAnalysis = ({
  filters,
  dateRange,
  instanceId = 'default',
  onClone,
  onDelete,
  canDelete = false,
  canClone = true,
}: PerformanceDetailsProps) => {
  const params = useSearchParams();
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const { getUaPerformanceDetailApi, getUaPerformanceDailyApi, getUaPerformanceGroupApi } = useDashboardApi();

  const [metricPreset, setMetricPreset] = useState<MetricPreset>('roas');
  const [viewType, setViewType] = useState<ViewType>('campaign');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showSubMetrics, setShowSubMetrics] = useState(false);

  // Sort state with localStorage by instanceId
  const [sortState, handleSort] = useSortState('creative_analysis_sort', instanceId);

  // Row grouping state
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [customGroups, setCustomGroups] = useState<GroupedRow[]>([]);
  const [viewingGroup, setViewingGroup] = useState<GroupedRow | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);

  const [loadingDaily, setLoadingDaily] = useState(true);
  const [dataDaily, setDataDaily] = useState<UaDashboardPerformanceDailyResponseDto | null>(null);

  const originalDataRef = useRef<UaDashboardPerformanceDetailResponseDto | null>(null);
  const originalDailyRef = useRef<UaDashboardPerformanceDailyResponseDto | null>(null);

  // Prevent duplicate group rebuild calls (incl. dev StrictMode double-invoke)
  const lastGroupRebuildKeyRef = useRef<string | null>(null);

  const [searchName, setSearchName] = useState('');
  const [searchNameSubmitted, setSearchNameSubmitted] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  const [isRestored, setIsRestored] = useState(false);

  // Breakdown dialog state
  const [breakdownDialogOpen, setBreakdownDialogOpen] = useState(false);
  const [selectedForBreakdown, setSelectedForBreakdown] = useState<UaPerformanceEntityDto | null>(null);

  // Expand view state
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set([1]));
  const [expandedData, setExpandedData] = useState<UaPerformanceEntityDto[]>([]);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const expandedScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isTableExpanded) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isTableExpanded]);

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

  useEffect(() => {
    setSelectedRows(new Set())
  }, [viewType]);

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
          search_name: searchNameSubmitted || undefined,
          sort_by: sortState.column || undefined,
          sort_order: sortState.order || undefined,
        }
      ),
    [baseRequest, currentPage, viewType, sortState, searchNameSubmitted]
  )

  // Capture original snapshots (used for remove/restore)
  useEffect(() => {
    if (data && !originalDataRef.current) originalDataRef.current = data;
  }, [data]);

  useEffect(() => {
    setCurrentPage(1);
    setSearchNameSubmitted('');
  }, [searchName, viewType]);

  useEffect(() => {
    if (dataDaily && !originalDailyRef.current) originalDailyRef.current = dataDaily;
  }, [dataDaily]);

  const handleViewFacebook = (campaign_platform_id: string | undefined) => {
    if (!campaign_platform_id) {
      toast.error("Campaign ID is required");
    }
    // Open URL
    window.open(
      `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&global_scope_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&nav_entry_point=lep_237&selected_campaign_ids=${campaign_platform_id}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
      "_blank",
    );
  };

  const [baseReady, setBaseReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    getUaPerformanceDetailApi(request)
      .then(res => {
        if (!cancelled) setData(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true };
  }, [request]);

  useEffect(() => {
    let cancelled = false;
    setLoadingDaily(true);

    // Create a request without sort and pagination for daily data
    // This ensures all items' daily metrics are fetched, regardless of sort state
    const dailyRequest = buildUaPerformanceRequest(
      baseRequest,
      viewType,
      {
        page: 1,
        page_size: 100, // Fetch all items for daily data
        search_name: searchNameSubmitted || undefined,
        sort_by: undefined, // Don't sort for daily data
        sort_order: undefined,
      }
    );

    getUaPerformanceDailyApi(dailyRequest)
      .then(res => {
        if (!cancelled) setDataDaily(res);
      })
      .finally(() => {
        if (!cancelled) setLoadingDaily(false);
      });

    return () => { cancelled = true };
  }, [baseRequest, viewType, searchNameSubmitted]);

  useEffect(() => {
    if (!loading && !loadingDaily && data && dataDaily) {
      setBaseReady(true);
    } else {
      setBaseReady(false);
    }
  }, [loading, loadingDaily, data, dataDaily]);

  useEffect(() => {
    if (!isRestored) return;
    if (!baseReady) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);

    if (lastGroupRebuildKeyRef.current === groupKey) return;
    lastGroupRebuildKeyRef.current = groupKey;

    const savedGroups = loadLS<GroupedRow[]>(groupKey);
    if (!savedGroups?.length) {
      setCustomGroups([]);
      // Restore original snapshots if available
      if (originalDataRef.current) setData(originalDataRef.current);
      if (originalDailyRef.current) setDataDaily(originalDailyRef.current);
      setExpandedData(originalDataRef.current?.items || []);
      return;
    }

    applyGroups(savedGroups);
  }, [
    baseReady,
    isRestored,
    filters.game,
    filters.geo,
    filters.platform,
    // filters.channel,
    viewType,
    currentPage,
    metricPreset,
  ]);

  // Load customGroups and rebuild metrics ONCE per (filters + viewType)
  const applyGroups = useCallback(async (groups: GroupedRow[]) => {
    try {
      const res = await getUaPerformanceGroupApi(request, {
        group_params: groups.map(g => ({
          group_name: g.name,
          viewType,
          target_ids: g.memberIds,
        })),
      });

      if (!res?.results?.length) return;

      const allMemberIds = new Set<string>();
      groups.forEach(g => g.memberIds.forEach(id => allMemberIds.add(id)));

      // DETAIL
      setData(prev => {
        if (!prev) return prev;

        const groupIds = new Set(res.results.map(r => r.group_id));
        const nonGroup = prev.items.filter(
          i => !allMemberIds.has(i.id) && !groupIds.has(i.id)
        );

        const grouped = res.results.map(r => ({
          ...r.group_metrics,
          id: r.group_id,
          name: r.group_name,
          status: r.status,
        }));

        return {
          ...prev,
          items: [...grouped, ...nonGroup],
          metadata: {
            ...prev.metadata,
            total: grouped.length + nonGroup.length,
          },
        };
      });

      // DAILY
      setDataDaily(prev => {
        if (!prev) return prev;

        const groupIds = new Set(res.results.map(r => r.group_id));
        const nonGroup = prev.items.filter(
          i => !allMemberIds.has(i.id) && !groupIds.has(i.id)
        );

        const grouped = res.results.map(r => ({
          id: r.group_id,
          name: r.group_name,
          daily_metrics: r.daily_metrics,
        }));

        return {
          ...prev,
          items: [...grouped, ...nonGroup],
          metadata: {
            ...prev.metadata,
            total: grouped.length + nonGroup.length,
          },
        };
      });

      // EXPANDED VIEW DATA: update expandedData to show groups first and hide member items
      setExpandedData(prev => {
        const source = (prev && prev.length > 0)
          ? prev
          : (originalDataRef.current ? originalDataRef.current.items : (data ? data.items : []));

        const groupIds = new Set(res.results.map(r => r.group_id));
        const nonGroup = source.filter(i => !allMemberIds.has(i.id) && !groupIds.has(i.id));

        const grouped = res.results.map(r => ({
          ...r.group_metrics,
          id: r.group_id,
          name: r.group_name,
          status: r.status,
        }));

        return [...grouped, ...nonGroup];
      });

      setCustomGroups(groups);
    } catch (e) {
      console.error('Apply groups failed', e);
    }
  }, [request, viewType]);

  useEffect(() => {
    if (!isRestored) return;
    if (!baseReady) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);

    if (lastGroupRebuildKeyRef.current === groupKey) return;
    lastGroupRebuildKeyRef.current = groupKey;

    const savedGroups = loadLS<GroupedRow[]>(groupKey);
    if (!savedGroups?.length) {
      setCustomGroups([]);
      // Restore original snapshots if available
      if (originalDataRef.current) setData(originalDataRef.current);
      if (originalDailyRef.current) setDataDaily(originalDailyRef.current);
      setExpandedData(originalDataRef.current?.items || []);
      return;
    }

    applyGroups(savedGroups);
  }, [baseReady, isRestored, filters.game, filters.geo, filters.platform, viewType, currentPage, metricPreset, filters, applyGroups]);

  // If page data returns before group API, ensure groups are applied afterwards.
  // This watches `data.items` and triggers `applyGroups` once per groupKey.
  useEffect(() => {
    if (!isRestored) return;
    if (!baseReady) return;
    if (!data || !data.items) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);
    if (lastGroupRebuildKeyRef.current === groupKey) return;

    const savedGroups = loadLS<GroupedRow[]>(groupKey);
    if (!savedGroups?.length) return;

    lastGroupRebuildKeyRef.current = groupKey;
    applyGroups(savedGroups);
  }, [data?.items, isRestored, baseReady, viewType, instanceId, applyGroups]);


  const renderDayByDayTable = (targetId: string) => {
    if (loadingDaily || !dataDaily)
      return <div className="flex items-center justify-center py-12 text-muted-foreground">
        Loading...
      </div>

    const targetData = dataDaily.items.find(item => item.id === targetId);

    if (!targetData) return <div className="flex items-center justify-center py-12 text-muted-foreground">
      No data found
    </div>

    return (
      <ScrollArea className="w-full whitespace-nowrap">
        <Table className="p-0!" wrapperClassName="w-full p-0!">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-1/40"></TableHead>
              <TableHead colSpan={2} className="w-8/35 text-xs">Date</TableHead>
              {metricPreset === 'cpi' && <CpiMetricHeaders />}
              {metricPreset === 'roas' && <>
                <RoasMetricHeaders showSubMetrics={showSubMetrics} />
                <TableHead className="w-8"></TableHead>
              </>
              }
              <TableHead className="w-1/20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {targetData.daily_metrics.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell></TableCell>
                <TableCell colSpan={2} className="text-xs"><DateCellWithAction date={day.date} /></TableCell>
                {metricPreset === 'cpi' && <CpiMetricCells metric={day} />}
                {metricPreset === 'roas' && <>
                  <RoasMetricCells metric={day} showSubMetrics={showSubMetrics} />
                  <TableCell className="w-8"></TableCell>
                </>
                }
                <TableCell></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    );
  };

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.items;
  }, [data]);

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

      // ALSO update expandedData if expanded
      setExpandedData(prev => {
        const filtered = prev.filter(i => !memberIds.includes(i.id));

        const groupItem = {
          ...groupResult.group_metrics,
          id: groupResult.group_id,
          name: groupResult.group_name,
          status: groupResult.status,
        };

        return [groupItem, ...filtered];
      });

      // daily metrics handled below 👇
      mergeDailyGroupMetrics(groupResult.group_id, groupResult.group_name, groupResult.daily_metrics);

      const newGroup: GroupedRow = {
        id: groupResult.group_id,
        name: groupResult.group_name,
        memberIds,
        memberNames: filteredData.filter(d => memberIds.includes(d.id)).map(d => d.name),
      };

      // Save customGroups per filter+viewType+instance combination
      const groupKey = generateGroupStorageKey(viewType, instanceId);
      // Include viewType in saved groups so we can filter on load
      const groupsToSave = [...customGroups, newGroup].map(g => ({
        ...g,
        viewType,
      }));
      setCustomGroups(prev => [...prev, newGroup]);

      generateOverallAiSummary();
      saveLS(groupKey, groupsToSave);
    } catch (e) {
      toast.error('Create group failed');
    }
  };

  const handleRemoveGroup = (groupId: string) => {
    const group = customGroups.find(g => g.id === groupId);
    if (!group) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);

    // 🔹 DETAIL DATA
    setData(prev => {
      if (!prev || !originalDataRef.current) return prev;

      const withoutGroup = prev.items.filter(
        item => item.id !== groupId
      );

      const restored = originalDataRef.current.items.filter(
        item => group.memberIds.includes(item.id)
      );

      return {
        ...prev,
        metadata: {
          ...prev.metadata,
          total: withoutGroup.length + restored.length,
        },
        items: [...restored, ...withoutGroup],
      };
    });

    // ALSO update expandedData
    setExpandedData(prev => {
      const withoutGroup = prev.filter(i => i.id !== groupId);

      const restored = originalDataRef.current?.items.filter(
        item => group.memberIds.includes(item.id)
      ) || [];

      return [...restored, ...withoutGroup];
    });

    // 🔹 DAILY DATA
    handleRemoveDailyGroup(groupId, group.memberIds);

    // 🔹 GROUP STATE + LOCAL STORAGE
    setCustomGroups(prev => {
      const updated = prev.filter(g => g.id !== groupId);

      try {
        if (updated.length > 0) {
          saveLS(groupKey, updated);
        } else {
          localStorage.removeItem(groupKey);
        }
      } catch (e) {
        console.error('Failed to update localStorage:', e);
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



  const handleActionImmediately = (creative: UaPerformanceEntityDto) => {
    toast.warning(`Performance action not implemented for ${creative.name}`);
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
  useEffect(() => {
    generateOverallAiSummary();
  }, []);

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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUpIcon className="w-4 h-4 text-emerald-400" />;
      case 'down': return <TrendingDownIcon className="w-4 h-4 text-destructive" />;
      default:
        return (
          <div className="w-4 h-0.5 bg-muted-foreground rounded-full" />
        );
    }
  };

  const getColSpan = () => {
    if (metricPreset === 'cpi') return 10;
    return showSubMetrics ? 14 : 10;
  };

  const handleShowBreakdown = (item: UaPerformanceEntityDto) => {
    setSelectedForBreakdown(item);
    setBreakdownDialogOpen(true);
  };

  const getBreakdownMemberIds = (itemId: string): string[] => {
    const group = customGroups.find(g => g.id === itemId);
    if (group) {
      return group.memberIds;
    }
    return [itemId];
  };

  // Handle infinite scroll in expanded view
  useEffect(() => {
    if (!isTableExpanded) return;

    const container = expandedScrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (expandedLoading) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceToBottom = scrollHeight - (scrollTop + clientHeight);

      const totalPages = data?.metadata?.total_pages || 1;

      if (
        distanceToBottom < 150 &&
        expandedPages.size < totalPages
      ) {
        const nextPage = expandedPages.size + 1;

        setExpandedLoading(true);

        const request = buildUaPerformanceRequest(
          baseRequest,
          viewType,
          {
            page: nextPage,
            page_size: 10,
            search_name: undefined,
            sort_by: sortState.column || undefined,
            sort_order: sortState.order || undefined,
          }
        );

        getUaPerformanceDetailApi(request)
          .then(res => {
            setExpandedPages(prev => {
              const newSet = new Set(prev);
              newSet.add(nextPage);
              return newSet;
            });

            setExpandedData(prev => {
              const existingIds = new Set(prev.map(i => i.id));

              let newItems = res.items.filter(i => !existingIds.has(i.id));

              // Remove memberIds that belong to custom groups
              if (customGroups.length > 0) {
                const groupedMemberIds = new Set(
                  customGroups.flatMap(g => g.memberIds)
                );

                newItems = newItems.filter(i => !groupedMemberIds.has(i.id));
              }

              return [...prev, ...newItems];
            });
          })
          .finally(() => setExpandedLoading(false));
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);

  }, [
    isTableExpanded,
    expandedLoading,
    expandedPages,
    data?.metadata?.total_pages,
    baseRequest,
    viewType,
    sortState,
  ]);

  // Load initial expanded data when expanding
  // Sync expanded data with grouped data
  useEffect(() => {
    if (!isTableExpanded) return;
    if (!data) return;

    // If custom groups exist for this instance+viewType, do not overwrite
    // expandedData here. `applyGroups` will set grouped expandedData when
    // group API returns. Overwriting here causes page data arriving later
    // to remove group rows.
    if (customGroups && customGroups.length > 0) return;

    setExpandedData(prev => {
      // Preserve already loaded pages > 1
      const existingIds = new Set(prev.map(i => i.id));

      // First page should always reflect grouped data
      const firstPageIds = new Set(data.items.map(i => i.id));

      // Remove old first page rows
      const withoutFirstPage = prev.filter(i => !firstPageIds.has(i.id));

      // Insert fresh first page (with groups applied)
      return [...data.items, ...withoutFirstPage];
    });

  }, [data?.items, isTableExpanded, customGroups]);

  // When viewType changes while expanded, clear existing expanded data and reload page 1
  useEffect(() => {
    if (!isTableExpanded) return;

    let cancelled = false;
    setExpandedLoading(true);
    setExpandedData([]);
    setExpandedPages(new Set([1]));

    const req = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 10,
      search_name: undefined,
      sort_by: sortState.column || undefined,
      sort_order: sortState.order || undefined,
    });

    getUaPerformanceDetailApi(req)
      .then(res => {
        if (cancelled) return;
        setExpandedData(res.items || []);
      })
      .catch(err => {
        console.error('Failed to reload expanded data on viewType change', err);
      })
      .finally(() => {
        if (!cancelled) setExpandedLoading(false);
      });

    return () => { cancelled = true };
  }, [isTableExpanded, viewType, baseRequest, sortState]);

  // When expanded, ensure any saved groups for this instance+viewType are applied
  useEffect(() => {
    if (!isTableExpanded) return;
    if (!isRestored || !baseReady) return;

    const groupKey = generateGroupStorageKey(viewType, instanceId);
    const savedGroups = loadLS<GroupedRow[]>(groupKey);
    if (savedGroups?.length) {
      applyGroups(savedGroups);
    }
  }, [isTableExpanded, isRestored, baseReady, viewType, instanceId, applyGroups]);

  // Build filtered data for expanded view (including groups and search filter)
  const expandedFilteredData = useMemo(() => {
    if (expandedData.length === 0) return [];

    if (!searchName.trim()) return expandedData;

    const keyword = searchName.toLowerCase();
    return expandedData.filter(item =>
      item.name?.toLowerCase().includes(keyword)
    );
  }, [expandedData, searchName]);

  // 🔥 Auto-load nếu nội dung chưa đủ tạo scroll
  useEffect(() => {
    if (!isTableExpanded) return;

    const container = expandedScrollRef.current;
    if (!container) return;

    if (expandedLoading) return;

    const totalPages = data?.metadata?.total_pages || 1;

    // Nếu chưa đủ page
    if (expandedPages.size >= totalPages) return;

    const hasScroll =
      container.scrollHeight > container.clientHeight;

    // Nếu chưa có scroll → load tiếp
    if (!hasScroll) {
      const nextPage = expandedPages.size + 1;

      setExpandedLoading(true);

      const request = buildUaPerformanceRequest(
        baseRequest,
        viewType,
        {
          page: nextPage,
          page_size: 10,
          search_name: undefined,
          sort_by: sortState.column || undefined,
          sort_order: sortState.order || undefined,
        }
      );

      getUaPerformanceDetailApi(request)
        .then(res => {
          setExpandedPages(prev => {
            const newSet = new Set(prev);
            newSet.add(nextPage);
            return newSet;
          });

          setExpandedData(prev => {
            const existingIds = new Set(prev.map(i => i.id));
            const newItems = res.items.filter(i => !existingIds.has(i.id));
            return [...prev, ...newItems];
          });
        })
        .finally(() => setExpandedLoading(false));
    }
  }, [
    expandedFilteredData, // 👈 QUAN TRỌNG
    isTableExpanded,
    expandedLoading,
    expandedPages,
    data?.metadata?.total_pages,
    baseRequest,
    viewType,
    sortState,
  ]);

  return (
    <>
      {isTableExpanded ? (
        // EXPANDED VIEW - Full page with infinite scroll
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm overflow-hidden flex flex-col">
          {/* Header with close button */}
          <div className="flex items-center justify-between border-b border-border/50 bg-card/50 px-6 py-4 flex-shrink-0 gap-4">
            <div className="flex flex-col gap-2 flex-1">
              <h2 className="text-xl font-semibold">Creative Analysis - Expanded View</h2>

              <div className="flex items-center gap-3">
                {/* Search */}
                <input
                  type="text"
                  placeholder={`Search ${viewType} name...`}
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSearchNameSubmitted(searchName);
                      setCurrentPage(1);
                    }
                  }}
                  className="h-8 w-72 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />

                {/* View Type */}
                <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="campaign">Campaign</SelectItem>
                    <SelectItem value="adset">Ad Set</SelectItem>
                    <SelectItem value="ad">Ad</SelectItem>
                  </SelectContent>
                </Select>

                {/* Metric Preset */}
                <Select value={metricPreset} onValueChange={(v: MetricPreset) => setMetricPreset(v)}>
                  <SelectTrigger className="w-37.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cpi">CPI-optimized</SelectItem>
                    <SelectItem value="roas">ROAS-optimized</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Close */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsTableExpanded(false);
                setExpandedData([]);
                setExpandedPages(new Set([1]));
              }}
            >
              <XIcon className="w-4 h-4" />
            </Button>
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

          {/* Scrollable content area */}
          <div
            ref={expandedScrollRef}
            className="flex-1 overflow-y-auto w-full"
          >
            <div className="w-full p-4">
              <div className="rounded-md border border-border/50 overflow-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-muted/30 border-b border-border">
                      <th className="w-10 px-2 py-2 text-left"></th>
                      <th className="w-10 px-2 py-2 text-left"></th>
                      <th className="px-3 py-2 text-left cursor-pointer hover:bg-muted/50" onClick={() => handleSort('name')}>
                        <div className="flex items-center gap-2">
                          <span>{viewType.charAt(0).toUpperCase() + viewType.slice(1)} Name</span>
                          {sortState.column === 'name' && sortState.order === 'asc' && <ArrowUpIcon className="w-4 h-4" />}
                          {sortState.column === 'name' && sortState.order === 'desc' && <ArrowDownIcon className="w-4 h-4" />}
                          {sortState.column !== 'name' && <ArrowUpDownIcon className="w-4 h-4 text-muted-foreground" />}
                        </div>
                      </th>
                      <th className="px-3 py-2 text-left cursor-pointer hover:bg-muted/50" onClick={() => handleSort('status')}>
                        <div className="flex items-center gap-2">
                          <span>Status</span>
                          {sortState.column === 'status' && sortState.order === 'asc' && <ArrowUpIcon className="w-4 h-4" />}
                          {sortState.column === 'status' && sortState.order === 'desc' && <ArrowDownIcon className="w-4 h-4" />}
                          {sortState.column !== 'status' && <ArrowUpDownIcon className="w-4 h-4 text-muted-foreground" />}
                        </div>
                      </th>
                      {metricPreset === 'cpi' && <CpiMetricHeaders sortState={sortState} onSort={handleSort} />}
                      {metricPreset === 'roas' && <>
                        <RoasMetricHeaders showSubMetrics={showSubMetrics} sortState={sortState} onSort={handleSort} />
                        <th className="w-8 px-2 py-2">
                          <CollapsibleMetricsButton showSubMetrics={showSubMetrics}
                            onToggle={() => setShowSubMetrics(!showSubMetrics)}
                          />
                        </th>
                      </>
                      }
                      <th className="w-16 px-3 py-2 text-center sticky right-0 bg-muted/30 border-l border-border/50">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expandedFilteredData.length === 0 ? (
                      <tr>
                        <td colSpan={getColSpan()} className="text-center py-8 text-muted-foreground">
                          No creatives found
                        </td>
                      </tr>
                    ) : (
                      expandedFilteredData.map((item) => {
                        const isRowExpanded = expandedRows.has(item.id);
                        const isSelected = selectedRows.has(item.id);
                        const isCustomGroup = customGroups.some(group => group.id === item.id);

                        return (
                          <Fragment key={item.id}>
                            {/* MAIN ROW */}
                            <tr className={`border-b border-border/50 hover:bg-muted/20 ${isSelected ? 'bg-primary/10' : ''}`}>
                              <td className="sticky left-0 bg-card z-10 px-2 py-2">
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => toggleRowSelection(item.id)}
                                  disabled={isCustomGroup}
                                />
                              </td>

                              <td className="sticky left-8 bg-card z-10 px-2 py-2">
                                <RowExpandedButton toggleRow={toggleRow} isRowExpanded={isRowExpanded} itemId={item.id} />
                              </td>

                              <td className="font-medium sticky left-[72px] bg-card z-10 px-3 py-2">
                                <div className="flex items-center gap-2">
                                  {isCustomGroup && (
                                    <div className="relative w-4 h-4 flex-shrink-0">
                                      <div className="absolute inset-0 rounded-sm bg-primary/40" />
                                      <div className="absolute inset-[3px] rounded-sm bg-primary" />
                                    </div>
                                  )}
                                  {item.name}
                                </div>
                              </td>

                              <td className="px-3 py-2">{getStatusBadge(item.status)}</td>

                              {metricPreset === 'cpi' && <CpiMetricCells metric={item} />}
                              {metricPreset === 'roas' &&
                                <>
                                  <RoasMetricCells metric={item} showSubMetrics={showSubMetrics} />
                                  <td className="w-8 px-2 py-2"></td>
                                </>
                              }

                              <td className="sticky right-0 bg-card z-20 border-l border-border/50 text-center px-2 py-2">
                                <DropdownMenu >
                                  <DropdownMenuTrigger asChild>
                                    <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                  </DropdownMenuTrigger>

                                  <DropdownMenuContent align="end">

                                    <DropdownMenuItem className="gap-2" hidden={viewType === 'campaign'}
                                      onClick={() => handleShowBreakdown(item)}>
                                      <ExternalLinkIcon className="w-4 h-4" />
                                      Show Details
                                    </DropdownMenuItem>

                                    <DropdownMenuItem className="gap-2" hidden={viewType !== 'campaign'}
                                      onClick={() => handleActionImmediately(item)} >
                                      <SettingsIcon className="w-4 h-4" />
                                      Action immediately
                                    </DropdownMenuItem>

                                    <DropdownMenuItem className="gap-2" hidden={viewType !== 'campaign'}
                                      onClick={() => handleViewFacebook(item.campaign_id)} >
                                      <ExternalLinkIcon className="w-4 h-4" />
                                      Redirect to Ads Manager
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            </tr>

                            {/* EXPANDED ROW */}
                            {isRowExpanded && (
                              <tr className="bg-muted/30 border-b border-border/50">
                                <td colSpan={getColSpan()} className="p-0">
                                  <div className="p-4 px-0 border-t border-border">
                                    <p className="px-4 text-xs font-medium text-muted-foreground mb-2">Day by Day Performance</p>
                                    <div className="rounded-lg border border-border bg-card overflow-hidden">
                                      {renderDayByDayTable(item.id)}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Loading indicator at bottom */}
            {expandedLoading && (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin mr-2" />
                <span className="text-sm">Loading more creatives...</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        // NORMAL VIEW
        <section id="creative-analysis" className="mb-8 scroll-mt-20">
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">Custom Analysis</CardTitle>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder={`Search ${viewType} name...`}
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSearchNameSubmitted(searchName);
                        setCurrentPage(1);
                      }
                    }}
                    className="
                    h-9 w-55 rounded-md border border-border bg-background
                    px-3 text-sm placeholder:text-muted-foreground
                    focus:outline-none focus:ring-2 focus:ring-primary/40
                  "
                  />
                  <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                    <SelectTrigger className="w-35">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campaign">Campaign</SelectItem>
                      <SelectItem value="adset">Ad Set</SelectItem>
                      <SelectItem value="ad">Ad</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={metricPreset} onValueChange={(v: MetricPreset) => setMetricPreset(v)}>
                    <SelectTrigger className="w-37.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpi">CPI-optimized</SelectItem>
                      <SelectItem value="roas">ROAS-optimized</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsTableExpanded(true);
                      setExpandedPages(new Set([1]));
                    }}
                    title="Expand table to full page"
                  >
                    <Maximize2Icon className="w-4 h-4" />
                  </Button>
                  {canClone && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="ml-1"
                      onClick={() => onClone?.(instanceId)}
                    >
                      Clone
                    </Button>
                  )}
                  {canDelete && onDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => onDelete(instanceId)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* AI Summary Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4" hidden>
                {/* What's Working Card */}
                <Card className="border-emerald-500/30 bg-emerald-500/5">
                  <Collapsible open={expandedCard === 'working'} onOpenChange={() => toggleCard('working')}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2 text-emerald-400">
                        {/* sparkle indicator */}
                        <div className="relative w-4 h-4">
                          <div className="absolute inset-0 rounded-full bg-emerald-400/30" />
                          <div className="absolute inset-1 rounded-full bg-emerald-400" />
                        </div>

                        What&apos;s Working

                        {customGroups.length > 0 && (
                          <Badge variant="secondary" className="ml-auto text-xs flex items-center">
                            {/* layers / count indicator */}
                            <div className="relative w-3 h-3 mr-1">
                              <div className="absolute inset-0 rounded-sm bg-muted-foreground/40" />
                              <div className="absolute inset-0.5 rounded-sm bg-muted-foreground" />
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
                        <div className="relative w-4 h-4 shrink-0">
                          <div className="absolute inset-0 rotate-45 border border-destructive/60" />
                          <div className="absolute inset-1 bg-destructive rounded-sm" />
                        </div>
                        What&apos;s Churning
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
                                  <div className="mt-1 w-3 h-3 rounded-sm bg-destructive shrink-0" />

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
                        <div className="relative w-4 h-4 shrink-0">
                          <div className="absolute inset-0 rounded-full bg-primary/20" />
                          <div className="absolute inset-1 rounded-full bg-primary" />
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
                                  <div className="mt-1 w-3 h-3 rounded-full bg-primary shrink-0" />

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
                          <TableHead className="w-1/40 sticky left-0 bg-card z-10"></TableHead>
                          <TableHead className="w-1/40 sticky left-0 bg-card z-10"></TableHead>
                          <SortableColumnHeader
                            label={`${viewType.charAt(0).toUpperCase() + viewType.slice(1)} Name`}
                            column="name"
                            sortState={sortState}
                            onSort={handleSort}
                          />
                          <SortableColumnHeader
                            label="Status"
                            column="status"
                            sortState={sortState}
                            onSort={handleSort}
                          />
                          {metricPreset === 'cpi' && <CpiMetricHeaders sortState={sortState} onSort={handleSort} />}
                          {metricPreset === 'roas' && <>
                            <RoasMetricHeaders showSubMetrics={showSubMetrics} sortState={sortState} onSort={handleSort} />
                            <TableHead className="w-8">
                              <CollapsibleMetricsButton showSubMetrics={showSubMetrics}
                                onToggle={() => setShowSubMetrics(!showSubMetrics)}
                              />
                            </TableHead>
                          </>
                          }
                          <TableHead className="w-16 sticky right-0 bg-muted/30 z-20 border-l border-border/50">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredData.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={getColSpan()}
                              className="text-center py-8 text-muted-foreground"
                            >
                              No creatives match the selected filters
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredData.map((item) => {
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
                                    <RowExpandedButton toggleRow={toggleRow} isRowExpanded={isRowExpanded} itemId={item.id} />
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

                                  {metricPreset === 'cpi' && <CpiMetricCells metric={item} />}
                                  {metricPreset === 'roas' &&
                                    <>
                                      <RoasMetricCells metric={item} showSubMetrics={showSubMetrics} />
                                      <TableCell className="w-8"></TableCell>
                                    </>
                                  }

                                  <TableCell className="sticky right-0 bg-card z-20 border-l border-border/50text-center">
                                    <DropdownMenu >
                                      <DropdownMenuTrigger asChild>
                                        <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                      </DropdownMenuTrigger>

                                      <DropdownMenuContent align="end">

                                        <DropdownMenuItem className="gap-2" hidden={viewType === 'campaign'}
                                          onClick={() => handleShowBreakdown(item)}>
                                          <ExternalLinkIcon className="w-4 h-4" />
                                          Show Details
                                        </DropdownMenuItem>

                                        <DropdownMenuItem className="gap-2" hidden={viewType !== 'campaign'}
                                          onClick={() => handleActionImmediately(item)} >
                                          <SettingsIcon className="w-4 h-4" />
                                          Action immediately
                                        </DropdownMenuItem>

                                        <DropdownMenuItem className="gap-2" hidden={viewType !== 'campaign'}
                                          onClick={() => handleViewFacebook(item.campaign_id)} >
                                          <ExternalLinkIcon className="w-4 h-4" />
                                          Redirect to Ads Manager
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </TableCell>
                                </TableRow>

                                {/* EXPANDED ROW */}
                                {isRowExpanded && (
                                  <TableRow className="bg-muted/30">
                                    <TableCell colSpan={metricPreset === 'cpi' ? 11 : 24} className="p-0">
                                      <div className="p-4 px-0 border-t border-border">
                                        <p className="px-4 text-xs font-medium text-muted-foreground mb-2">Day by Day Performance</p>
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
                <span>Showing {filteredData.length} {viewType}{filteredData.length > 1 ? 's' : ''}</span>
                <div className="flex gap-4">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" /> Active: {filteredData.filter(c => c.status?.toLowerCase() === 'active').length}
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-muted-foreground" /> Paused: {filteredData.filter(c => c.status?.toLowerCase() === 'paused').length}
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-destructive" /> Others: {filteredData.filter(c => c.status?.toLowerCase() !== 'active' && c.status?.toLowerCase() !== 'paused').length}
                  </span>
                </div>
              </div>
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

          {/* Breakdown Dialog */}
          <BreakdownDialog
            open={breakdownDialogOpen}
            onOpenChange={setBreakdownDialogOpen}
            targetItem={selectedForBreakdown}
            groupMemberIds={selectedForBreakdown ? getBreakdownMemberIds(selectedForBreakdown.id) : []}
            groupLevel={viewType}
            metricPreset={metricPreset}
            filters={filters}
            dateRange={dateRange}
          />
        </section>
      )}
    </>
  );
};

export default CreativeAnalysis;
