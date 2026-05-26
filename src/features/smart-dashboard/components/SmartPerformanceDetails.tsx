import { Fragment, useEffect, useMemo, useRef, useState } from "react";


import { EllipsisIcon, ExternalLinkIcon, FlagIcon, InfoIcon, MinusIcon, SettingsIcon } from "lucide-react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Maximize2Icon, XIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { MultiSelect } from "@/components/ui/multi-select";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import {
  type DashboardFilters,
  buildUaDashboardRequest,
  buildUaPerformanceRequest,
  useDashboardApi,
} from "@/lib/hooks/use-api-smart-dashboard";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import type {
  UaDashboardPerformanceDailyResponseDto,
  UaDashboardPerformanceDetailResponseDto,
  UaPerformanceEntityDto,
} from "@/lib/type-dashboard";
import { cn } from "@/lib/utils";

import { useKeys } from "@/providers/keys-provider";
import type { SmartDashboardAdAccountResolution } from "../scope-resolution";

import { BulkEdit } from "@/components/layout/pages/campaigns/bulk-edit";

import { getActionsForDate, hasActionsForDate } from "@/components/layout/pages/dashboard/utils/action-utils";

import { AdjustCreativeDialog } from "@/components/layout/pages/dashboard/AdjustCreativeDialog";
import PaginationComponent from "@/components/layout/pages/dashboard/PaginationComponent";
import {
  CPI_ALL_COLS,
  ColumnPicker,
  CpiMetricCells,
  CpiMetricHeaders,
  DEFAULT_CPI_VISIBLE,
  DEFAULT_ROAS_VISIBLE,
  ROAS_ALL_COLS,
  ResizableNameHeader,
  RoasMetricCells,
  RoasMetricHeaders,
  RowExpandedButton,
  TruncatedText,
  getStatusBadge,
} from "@/components/layout/pages/dashboard/PerformanceDetails.table";

type ViewType = "campaign" | "adset" | "ad";
type MetricPreset = "cpi" | "roas";
type SortOrder = "asc" | "desc" | null;

interface SortState {
  column: string | null;
  order: SortOrder;
}

// Hook for managing sort state with localStorage
const useSortState = (storageKey: string, viewType: string): [SortState, (column: string) => void] => {
  const [sortState, setSortState] = useState<SortState>({ column: "spend_roas", order: "desc" });

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey + "_" + viewType);
      if (saved) {
        try {
          setSortState(JSON.parse(saved));
        } catch {
          setSortState({ column: "spend_roas", order: "desc" });
        }
      }
    }
  }, [storageKey, viewType]);

  const handleSort = (column: string) => {
    setSortState((prev) => {
      let newOrder: SortOrder = null;

      // If clicking the same column, cycle through: desc -> asc -> null
      if (prev.column === column) {
        if (prev.order === "desc") {
          newOrder = "asc";
        } else if (prev.order === "asc") {
          newOrder = null;
        } else {
          newOrder = "desc";
        }
      } else {
        // Clicking a new column, start with descending
        newOrder = "desc";
      }

      const newState = { column: newOrder ? column : null, order: newOrder };

      // Save to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(storageKey + "_" + viewType, JSON.stringify(newState));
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
  onSort,
  className,
  style,
}: {
  label: string;
  column: string;
  sortState: SortState;
  onSort: (column: string) => void;
  className?: string;
  style?: React.CSSProperties;
}) => {
  const isActive = sortState.column === column;

  return (
    <TableHead
      onClick={() => onSort(column)}
      className={cn("hover:bg-muted cursor-pointer transition-colors select-none", className)}
      style={style}
    >
      <div className="flex items-center gap-2">
        <span>{label}</span>
        {!isActive && <ArrowUpDownIcon className="text-muted-foreground h-4 w-4" />}
        {isActive && sortState.order === "asc" && <ArrowUpIcon className="text-primary h-4 w-4" />}
        {isActive && sortState.order === "desc" && <ArrowDownIcon className="text-primary h-4 w-4" />}
      </div>
    </TableHead>
  );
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
          <span className="flex cursor-help items-center gap-1">
            {date}
            <FlagIcon className="text-primary h-3 w-3" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="right" className="max-w-xs">
          <div className="text-primary mb-1 text-xs font-medium">UA Actions</div>
          {actions.map((action, idx) => (
            <div key={idx} className="text-xs">
              • {action.action}
            </div>
          ))}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

interface SmartPerformanceDetailsProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
  selectedAdAccountIds: string[];
  availableAdAccounts: Array<{ id: string; name: string }>;
  adAccountResolution: SmartDashboardAdAccountResolution;
  onAdAccountsChange: (ids: string[]) => void;
}

const SmartPerformanceDetails = ({
  filters,
  dateRange,
  selectedAdAccountIds,
  availableAdAccounts,
  adAccountResolution,
  onAdAccountsChange,
}: SmartPerformanceDetailsProps) => {
  const { keys } = useKeys();
  const { getUaPerformanceDetailApi, getUaPerformanceDailyApi } = useDashboardApi({
    scope: "scan_all",
    selectedAdAccountIds,
  });

  // Action targets (bulk edit, FB redirect) still need a single workspace +
  // ad account anchor; queries themselves run cross-workspace via the chips.
  const { selectedWorkspaceCode, selectedAdAccountId, resolveWorkspaceLabel } = useV2Scope();
  const workspaceCode = selectedWorkspaceCode || keys.workspace?.workspaceCode || "";
  const adAccountId =
    selectedAdAccountId || keys.workspace?.manageAdAccounts?.[0]?.id || "";

  const limits = keys?.limits;
  const limitBudgetCampaignInput = (Number(limits?.find((l) => l.code === "campaign_budget")?.maxValue) ?? 20000) / 100;

  const [viewType, setViewType] = useState<ViewType>("campaign");
  const [metricPreset, setMetricPreset] = useState<MetricPreset>("cpi");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Column visibility (per viewType, persisted to localStorage)
  const roasColsKey = `perf_roas_cols_${viewType}`;
  const cpiColsKey = `perf_cpi_cols_${viewType}`;

  const [roasVisibleCols, setRoasVisibleCols] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem(roasColsKey);
      return s ? new Set(JSON.parse(s)) : new Set(DEFAULT_ROAS_VISIBLE);
    } catch {
      return new Set(DEFAULT_ROAS_VISIBLE);
    }
  });
  const [cpiVisibleCols, setCpiVisibleCols] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem(cpiColsKey);
      return s ? new Set(JSON.parse(s)) : new Set(DEFAULT_CPI_VISIBLE);
    } catch {
      return new Set(DEFAULT_CPI_VISIBLE);
    }
  });

  const updateRoasCols = (cols: Set<string>) => {
    setRoasVisibleCols(cols);
    try {
      localStorage.setItem(roasColsKey, JSON.stringify([...cols]));
    } catch {}
  };
  const updateCpiCols = (cols: Set<string>) => {
    setCpiVisibleCols(cols);
    try {
      localStorage.setItem(cpiColsKey, JSON.stringify([...cols]));
    } catch {}
  };

  // Per-column name widths — each column has its own independent width
  const nameWidthsKey = `perf_name_widths_${viewType}`;
  const NAME_COL_DEFAULTS = { campaign_name: 180, adset_name: 180, ad_name: 180, status: 120 };
  const [nameColWidths, setNameColWidths] = useState<Record<string, number>>(() => {
    try {
      const s = localStorage.getItem(nameWidthsKey);
      return s ? { ...NAME_COL_DEFAULTS, ...JSON.parse(s) } : { ...NAME_COL_DEFAULTS };
    } catch {
      return { ...NAME_COL_DEFAULTS };
    }
  });
  const updateNameColWidth = (col: string, w: number) => {
    setNameColWidths((prev) => {
      const next = { ...prev, [col]: w };
      try {
        localStorage.setItem(nameWidthsKey, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<UaDashboardPerformanceDetailResponseDto | null>(null);

  const [loadingDaily, setLoadingDaily] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [errorDaily, setErrorDaily] = useState<string | null>(null);
  const [dataDaily, setDataDaily] = useState<UaDashboardPerformanceDailyResponseDto | null>(null);

  const [searchName, setSearchName] = useState("");
  const [searchNameSubmitted, setSearchNameSubmitted] = useState("");

  // Adjust Creative Dialog
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<UaPerformanceEntityDto | null>(null);

  // Bulk Edit
  const [openBulkSection, setOpenBulkSection] = useState<string>("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Expand view state
  const [isTableExpanded, setIsTableExpanded] = useState(false);
  const [expandedPages, setExpandedPages] = useState<Set<number>>(new Set([1]));
  const [rawExpandedData, setRawExpandedData] = useState<UaPerformanceEntityDto[]>([]);
  const [expandedLoading, setExpandedLoading] = useState(false);
  const expandedScrollRef = useRef<HTMLDivElement>(null);

  // Sort state with localStorage
  const [sortState, handleSort] = useSortState("performance_details_sort", viewType);

  const adAccountTooltipText = useMemo(() => {
    const game = filters.game;
    if (!game || game === "All") {
      return "Hiển thị tất cả tài khoản quảng cáo của tất cả game và workspace.";
    }

    if (adAccountResolution.status === "missing_mapping") {
      return `Chưa có mapping Workspace quản lý game "${game}". Smart Dashboard sẽ không gửi toàn bộ tài khoản quảng cáo làm dự phòng.`;
    }
    
    const workspaceLabels = adAccountResolution.workspaceCodes.map((code) => {
      const label = resolveWorkspaceLabel(code);
      return label === code ? code : `${label} (${code})`;
    });

    return `Danh sách tài khoản quảng cáo được lọc theo các Workspace quản lý game "${game}":\n` + workspaceLabels.map((lbl) => `• ${lbl}`).join("\n");
  }, [filters.game, adAccountResolution, resolveWorkspaceLabel]);

  const adAccountOptions = useMemo(() => {
    if (!availableAdAccounts) return [];
    return availableAdAccounts.map((a) => ({ label: a.name, value: a.id }));
  }, [availableAdAccounts]);

  // selectedAdAccountIds narrows scan_all dashboard queries through ad_account_id.
  // It's not part of the request body, so we use a content signature to force
  // baseRequest to re-memo (and downstream fetch effects to re-fire) when the
  // user changes the ad-account selection.
  const selectedAdAccountSignature = JSON.stringify(selectedAdAccountIds);
  const baseRequest = useMemo(
    () => buildUaDashboardRequest(filters, dateRange),
    [filters, dateRange, selectedAdAccountSignature],
  );

  const request = useMemo(
    () =>
      buildUaPerformanceRequest(baseRequest, viewType, {
        page: currentPage,
        page_size: 10,
        search_name: searchNameSubmitted || undefined,
        sort_by: sortState.column || undefined,
        sort_order: sortState.order || undefined,
      }),
    [baseRequest, currentPage, viewType, sortState, searchNameSubmitted],
  );

  useEffect(() => {
    if (adAccountResolution.status === "missing_mapping") {
      setLoading(false);
      setError("Missing workspace mapping for this game.");
      setData(null);
      return;
    }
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
        if (!cancelled) setError(err?.message ?? "Failed to load performance detail");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [request, adAccountResolution.status]);

  useEffect(() => {
    if (adAccountResolution.status === "missing_mapping") {
      setLoadingDaily(false);
      setErrorDaily("Missing workspace mapping for this game.");
      setDataDaily(null);
      return;
    }
    let cancelled = false;
    setLoadingDaily(true);
    setErrorDaily(null);

    // Create a request without sort and pagination for daily data
    // This ensures all items' daily metrics are fetched, regardless of sort state
    const dailyRequest = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 100, // Fetch all items for daily data
      search_name: searchNameSubmitted || undefined,
      sort_by: undefined, // Don't sort for daily data
      sort_order: undefined,
    });

    getUaPerformanceDailyApi(dailyRequest)
      .then((res) => {
        if (!cancelled) setDataDaily(res);
      })
      .catch((err) => {
        if (!cancelled) setErrorDaily(err?.message ?? "Failed to load performance daily");
      })
      .finally(() => {
        if (!cancelled) setLoadingDaily(false);
      });
    return () => {
      cancelled = true;
    };
  }, [baseRequest, viewType, searchNameSubmitted, adAccountResolution.status]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const handleActionImmediately = (item: UaPerformanceEntityDto) => {
    setSelectedItem(item);
    setAdjustDialogOpen(true);
  };

  const handleActionComplete = () => {
    setAdjustDialogOpen(false);
    setSelectedItem(null);
  };

  const { doCreateQueueBulkFacebook, isLoading: isLoadingQueue } = useApiQueue();

  const handleOpenBulkEdit = () => {
    setOpenBulkSection("budget");
  };

  const handleUpdateBulkEdit = async (type: string, action: string, payloadData: any) => {
    const payload = { ...payloadData, ids: selectedItem ? [selectedItem.id] : [] };

    const res = await doCreateQueueBulkFacebook({
      workspaceCode,
      adAccountId,
      type,
      action,
      payload,
    });

    if (res.result === "success") {
      if (res.stats.total) {
        toast.success(
          res.stats.total +
            " queues created successfully." +
            (res.allowAutoApprove ? " Auto-approved" : " Waiting for approval (" + res.finalApproveRole + ")"),
        );
      } else if (res.stats.is_qc) {
        toast.success("QC - Update successfully");
        const url = new URL(window.location.href);
        url.searchParams.set("rand", Math.random().toString());
        window.history.pushState({}, "", url.toString());
      } else {
        toast.error("No queues created. Please check your selection.");
      }
      setOpenBulkSection("");
      setSelectedItem(null);
    }
  };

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

  useEffect(() => {
    setCurrentPage(1);
    setSearchName("");
    setSearchNameSubmitted("");
  }, [viewType]);

  // Handle body overflow when expanded
  useEffect(() => {
    if (isTableExpanded) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isTableExpanded]);

  // Load initial expanded data when expanding
  useEffect(() => {
    if (!isTableExpanded) return;
    if (!data) return;

    // Initialize expanded data with first page if empty
    if (rawExpandedData.length === 0) {
      setRawExpandedData(data.items);
    }
  }, [data?.items, isTableExpanded]);

  // When viewType changes while expanded, clear existing expanded data and reload page 1
  useEffect(() => {
    if (!isTableExpanded) return;

    let cancelled = false;
    setExpandedLoading(true);
    setRawExpandedData([]);
    setExpandedPages(new Set([1]));

    const req = buildUaPerformanceRequest(baseRequest, viewType, {
      page: 1,
      page_size: 10,
      search_name: searchNameSubmitted || undefined,
      sort_by: sortState.column || undefined,
      sort_order: sortState.order || undefined,
    });

    getUaPerformanceDetailApi(req)
      .then((res) => {
        if (cancelled) return;
        setRawExpandedData(res.items || []);
      })
      .catch((err) => {
        console.error("Failed to reload expanded data on viewType change", err);
      })
      .finally(() => {
        if (!cancelled) setExpandedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isTableExpanded, viewType, baseRequest, sortState, searchNameSubmitted]);

  // 🔥 Auto-load if content doesn't fill viewport
  useEffect(() => {
    if (!isTableExpanded) return;
    if (expandedLoading) return;

    const container = expandedScrollRef.current;
    if (!container) return;

    const totalPages = data?.metadata?.total_pages || 1;

    // Already loaded all pages
    if (expandedPages.size >= totalPages) return;

    // Check if content fills viewport
    const hasScroll = container.scrollHeight > container.clientHeight;

    // If content doesn't fill viewport, load next page
    if (!hasScroll) {
      const nextPage = expandedPages.size + 1;

      setExpandedLoading(true);

      const request = buildUaPerformanceRequest(baseRequest, viewType, {
        page: nextPage,
        page_size: 10,
        search_name: searchNameSubmitted || undefined,
        sort_by: sortState.column || undefined,
        sort_order: sortState.order || undefined,
      });

      getUaPerformanceDetailApi(request)
        .then((res) => {
          setExpandedPages((prev) => {
            const newSet = new Set(prev);
            newSet.add(nextPage);
            return newSet;
          });

          setRawExpandedData((prev) => [...prev, ...res.items]);
        })
        .finally(() => setExpandedLoading(false));
    }
  }, [
    isTableExpanded,
    expandedLoading,
    expandedPages,
    rawExpandedData.length,
    data?.metadata?.total_pages,
    baseRequest,
    viewType,
    sortState,
  ]);

  const getColSpan = () => {
    const nameColCount = viewType === "ad" ? 3 : viewType === "adset" ? 2 : 1;
    const BASE_COLUMNS = 1 + nameColCount + 1 + 1; // expand + names + status + action
    const metricColumns = metricPreset === "cpi" ? cpiVisibleCols.size : roasVisibleCols.size;
    return BASE_COLUMNS + metricColumns + 10;
  };

  const getWidthRateForDateCol = () => {
    if (viewType === "ad") return "45%";
    if (viewType === "adset") return "40%";
    return "30%";
  };

  const renderDayByDayTable = (targetId: string) => {
    if (loadingDaily || !dataDaily)
      return <div className="text-muted-foreground flex items-center justify-center py-12">Loading...</div>;

    const targetData = dataDaily.items.find((item) => item.id === targetId);

    if (!targetData)
      return (
        <div className="border-border flex items-center justify-center rounded-md border border-dashed py-12">
          <p className="text-muted-foreground text-sm">No data found</p>
        </div>
      );

    return (
      <Table className="w-full table-fixed border-collapse p-0!" wrapperClassName="w-full p-0!">
        <TableHeader className="bg-card sticky top-0 z-20">
          <TableRow className="hover:bg-muted">
            <TableHead className="bg-card sticky left-0 z-20 w-6"></TableHead>
            <TableHead className="bg-card sticky left-6 z-20 text-xs" style={{ width: getWidthRateForDateCol() }}>
              Date
            </TableHead>
            {metricPreset === "cpi" && <CpiMetricHeaders visibleCols={cpiVisibleCols} />}
            {metricPreset === "roas" && <RoasMetricHeaders visibleCols={roasVisibleCols} />}
            <TableHead className="w-1/20"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {targetData.daily_metrics.map((day) => (
            <TableRow key={day.date} className="hover:bg-muted/30">
              <TableCell className="bg-card sticky left-0 z-10 w-6"></TableCell>
              <TableCell className="bg-card sticky left-6 z-10 text-xs" style={{ width: getWidthRateForDateCol() }}>
                <DateCellWithAction date={day.date} />
              </TableCell>
              {metricPreset === "cpi" && <CpiMetricCells metric={day} visibleCols={cpiVisibleCols} />}
              {metricPreset === "roas" && <RoasMetricCells metric={day} visibleCols={roasVisibleCols} />}
              <TableCell></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  if (!isTableExpanded && loading) {
    return (
      <section id="performance-details" className="mb-8 scroll-mt-20">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">Performance Details</CardTitle>
            <CardDescription>Detailed analytics with expandable day-by-day breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-muted-foreground flex items-center justify-center py-12">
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
            <div className="border-border text-destructive rounded-lg border p-4">{error}</div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <>
      {isTableExpanded ? (
        // EXPANDED VIEW - Full page with infinite scroll
        <div className="bg-background/95 fixed inset-0 z-50 mb-0 flex flex-col overflow-hidden backdrop-blur-sm">
          {/* Header */}
          <div className="border-border/50 flex items-center justify-between border-b px-6 py-4">
            <h2 className="text-xl font-semibold">Performance Details - Expanded View</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsTableExpanded(false);
                setRawExpandedData([]);
                setExpandedPages(new Set([1]));
              }}
            >
              <XIcon className="h-4 w-4" />
            </Button>
          </div>

          {/* Controls */}
          <div className="border-border/50 bg-muted/30 flex flex-wrap items-center gap-3 border-b px-6 py-3">
            <input
              type="text"
              placeholder={`Search ${viewType} name...`}
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearchNameSubmitted(searchName);
                  setCurrentPage(1);
                }
              }}
              className="border-border bg-background focus:ring-primary/40 h-9 w-72 rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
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
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cpi">CPI-view</SelectItem>
                <SelectItem value="roas">ROAS-view</SelectItem>
              </SelectContent>
            </Select>

            {/* Column Picker */}
            {metricPreset === "roas" && (
              <ColumnPicker cols={ROAS_ALL_COLS} visibleCols={roasVisibleCols} onChange={updateRoasCols} />
            )}
            {metricPreset === "cpi" && (
              <ColumnPicker cols={CPI_ALL_COLS} visibleCols={cpiVisibleCols} onChange={updateCpiCols} />
            )}
          </div>

          {/* Scrollable Table Area */}
          <div className="flex flex-1 flex-col overflow-hidden" ref={expandedScrollRef}>
            <div className="relative flex-1 overflow-auto whitespace-nowrap">
              <table className="w-full border-collapse">
                <thead className="bg-card border-border sticky top-0 z-20 border-b">
                  <tr className="hover:bg-muted">
                    <th className="bg-card sticky left-0 z-20 w-12 px-2 py-2 text-left"></th>
                    {viewType === "ad" && (
                      <>
                        <ResizableNameHeader
                          label="Ad Name"
                          width={nameColWidths.ad_name}
                          onWidthChange={(w) => updateNameColWidth("ad_name", w)}
                          align="left"
                          column="ad_name"
                          sortState={sortState}
                          onSort={handleSort}
                          className="bg-card sticky z-20"
                          style={{ left: 40 }}
                        />
                        <ResizableNameHeader
                          label="Adset Name"
                          width={nameColWidths.adset_name}
                          onWidthChange={(w) => updateNameColWidth("adset_name", w)}
                          align="left"
                          column="adset_name"
                          sortState={sortState}
                          onSort={handleSort}
                          className="bg-card sticky z-20"
                          style={{ left: 40 + nameColWidths.ad_name }}
                        />
                        <ResizableNameHeader
                          label="Campaign Name"
                          width={nameColWidths.campaign_name}
                          onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                          align="right"
                          column="campaign_name"
                          sortState={sortState}
                          onSort={handleSort}
                          className="bg-card sticky z-20"
                          style={{ left: 40 + nameColWidths.ad_name + nameColWidths.adset_name }}
                        />
                      </>
                    )}

                    {viewType === "adset" && (
                      <>
                        <ResizableNameHeader
                          label="Adset Name"
                          width={nameColWidths.adset_name}
                          onWidthChange={(w) => updateNameColWidth("adset_name", w)}
                          align="left"
                          column="adset_name"
                          sortState={sortState}
                          onSort={handleSort}
                          className="bg-card sticky z-20"
                          style={{ left: 40 }}
                        />
                        <ResizableNameHeader
                          label="Campaign Name"
                          width={nameColWidths.campaign_name}
                          onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                          align="right"
                          column="campaign_name"
                          sortState={sortState}
                          onSort={handleSort}
                          className="bg-card sticky z-20"
                          style={{ left: 40 + nameColWidths.adset_name }}
                        />
                      </>
                    )}

                    {viewType === "campaign" && (
                      <ResizableNameHeader
                        label="Campaign Name"
                        width={nameColWidths.campaign_name}
                        onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                        align="right"
                        column="campaign_name"
                        sortState={sortState}
                        onSort={handleSort}
                        className="bg-card sticky z-20"
                        style={{ left: 40 }}
                      />
                    )}

                    <ResizableNameHeader
                      label="Status"
                      column="status"
                      align="left"
                      width={nameColWidths.status}
                      onWidthChange={(w) => updateNameColWidth("status", w)}
                      sortState={sortState}
                      onSort={handleSort}
                      className="bg-card sticky z-20 min-w-[100px] shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                      style={{
                        left:
                          viewType === "ad"
                            ? 40 + nameColWidths.ad_name + nameColWidths.adset_name + nameColWidths.campaign_name
                            : viewType === "adset"
                              ? 40 + nameColWidths.adset_name + nameColWidths.campaign_name
                              : 40 + nameColWidths.campaign_name,
                      }}
                    />
                    {metricPreset === "cpi" && (
                      <CpiMetricHeaders visibleCols={cpiVisibleCols} sortState={sortState} onSort={handleSort} />
                    )}
                    {metricPreset === "roas" && (
                      <RoasMetricHeaders visibleCols={roasVisibleCols} sortState={sortState} onSort={handleSort} />
                    )}
                    <th className="bg-card border-border/50 sticky right-0 z-20 w-8 border-l px-2 py-2 text-left">
                      Actions
                    </th>
                  </tr>
                </thead>

                {/* Rows Container */}
                <tbody>
                  {rawExpandedData.map((item) => {
                    const isRowExpanded = expandedRows.has(item.id);

                    return (
                      <Fragment key={item.id}>
                        {/* MAIN ROW */}
                        <tr className={`border-border/50 hover:bg-muted/20 group border-b`}>
                          <td className="bg-card group-hover:bg-muted sticky left-0 z-10 w-12 px-2 py-2">
                            <RowExpandedButton toggleRow={toggleRow} isRowExpanded={isRowExpanded} itemId={item.id} />
                          </td>

                          {viewType === "ad" && (
                            <>
                              <td
                                className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-left font-medium"
                                style={{
                                  left: 40,
                                  width: nameColWidths.ad_name,
                                  minWidth: nameColWidths.ad_name,
                                  maxWidth: nameColWidths.ad_name,
                                }}
                              >
                                <TruncatedText text={item.ad_name || item.name} />
                              </td>
                              <td
                                className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-left"
                                style={{
                                  left: 40 + nameColWidths.ad_name,
                                  width: nameColWidths.adset_name,
                                  minWidth: nameColWidths.adset_name,
                                  maxWidth: nameColWidths.adset_name,
                                }}
                              >
                                <TruncatedText text={item.adset_name} />
                              </td>
                              <td
                                className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-right"
                                style={{
                                  left: 40 + nameColWidths.ad_name + nameColWidths.adset_name,
                                  width: nameColWidths.campaign_name,
                                  minWidth: nameColWidths.campaign_name,
                                  maxWidth: nameColWidths.campaign_name,
                                }}
                              >
                                <TruncatedText text={item.campaign_name} rtl />
                              </td>
                            </>
                          )}

                          {viewType === "adset" && (
                            <>
                              <td
                                className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-left font-medium"
                                style={{
                                  left: 40,
                                  width: nameColWidths.adset_name,
                                  minWidth: nameColWidths.adset_name,
                                  maxWidth: nameColWidths.adset_name,
                                }}
                              >
                                <TruncatedText text={item.adset_name || item.name} />
                              </td>
                              <td
                                className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-right"
                                style={{
                                  left: 40 + nameColWidths.adset_name,
                                  width: nameColWidths.campaign_name,
                                  minWidth: nameColWidths.campaign_name,
                                  maxWidth: nameColWidths.campaign_name,
                                }}
                              >
                                <TruncatedText text={item.campaign_name} rtl />
                              </td>
                            </>
                          )}

                          {viewType === "campaign" && (
                            <td
                              className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden px-3 py-2 text-right font-medium"
                              style={{
                                left: 40,
                                width: nameColWidths.campaign_name,
                                minWidth: nameColWidths.campaign_name,
                                maxWidth: nameColWidths.campaign_name,
                              }}
                            >
                              <TruncatedText text={item.campaign_name || item.name} rtl />
                            </td>
                          )}

                          <td
                            className="bg-card group-hover:bg-muted sticky z-10 px-3 py-2 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                            style={{
                              left:
                                viewType === "ad"
                                  ? 40 + nameColWidths.ad_name + nameColWidths.adset_name + nameColWidths.campaign_name
                                  : viewType === "adset"
                                    ? 40 + nameColWidths.adset_name + nameColWidths.campaign_name
                                    : 40 + nameColWidths.campaign_name,
                              width: nameColWidths.status,
                              minWidth: nameColWidths.status,
                              maxWidth: nameColWidths.status,
                            }}
                          >
                            <div className="w-full flex items-center justify-start overflow-hidden">
                              {getStatusBadge(item.status)}
                            </div>
                          </td>

                          {metricPreset === "cpi" && <CpiMetricCells metric={item} visibleCols={cpiVisibleCols} />}
                          {metricPreset === "roas" && <RoasMetricCells metric={item} visibleCols={roasVisibleCols} />}

                          <td className="bg-card group-hover:bg-muted border-border/50 sticky right-0 z-10 w-8 border-l px-2 py-2 text-center">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild disabled={viewType !== "campaign"}>
                                {viewType === "campaign" ? (
                                  <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                ) : (
                                  <MinusIcon className="h-8 w-8 p-0" />
                                )}
                              </DropdownMenuTrigger>

                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleActionImmediately(item)} className="gap-2">
                                  <SettingsIcon className="h-4 w-4" />
                                  Action immediately
                                </DropdownMenuItem>

                                <DropdownMenuItem
                                  onClick={() => handleViewFacebook(item.campaign_id)}
                                  className="gap-2"
                                >
                                  <ExternalLinkIcon className="h-4 w-4" />
                                  Redirect to Ads Manager
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>

                        {/* EXPANDED ROW */}
                        {isRowExpanded && (
                          <tr className="bg-muted/30 border-border/50 border-b">
                            <td colSpan={getColSpan()} className="p-0">
                              <div className="border-border border-t p-4 px-0">
                                <div className="sticky left-0 mb-2 inline-block px-4">
                                  <p className="text-muted-foreground text-xs font-medium">
                                    Day by Day Performance
                                  </p>
                                </div>
                                <div className="border-border bg-card rounded-lg border">
                                  {renderDayByDayTable(item.id)}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Loading indicator at bottom */}
            {expandedLoading && (
              <div className="text-muted-foreground flex items-center justify-center py-8">
                <div className="border-muted-foreground/30 border-t-muted-foreground mr-2 h-4 w-4 animate-spin rounded-full border-2" />
                Loading...
              </div>
            )}
          </div>
        </div>
      ) : (
        // NORMAL VIEW
        <section id="performance-details" className="mb-8 scroll-mt-20">
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col gap-2">
                  <div>
                    <CardTitle className="text-lg">Performance Details</CardTitle>
                    <CardDescription>Detailed analytics with expandable day-by-day breakdown</CardDescription>
                  </div>
                  {availableAdAccounts.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <MultiSelect
                        options={adAccountOptions}
                        values={selectedAdAccountIds}
                        onChange={onAdAccountsChange}
                        placeholder="Chọn tài khoản quảng cáo"
                        className="w-72"
                        showAsTags={false}
                        applyOnClose={true}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 shrink-0 text-xs"
                        onClick={() => onAdAccountsChange(availableAdAccounts.map((a) => a.id))}
                      >
                        Chọn tất cả
                      </Button>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
                            >
                              <InfoIcon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs whitespace-pre-line p-3 text-xs leading-relaxed">
                            {adAccountTooltipText}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder={`Search ${viewType} name...`}
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setSearchNameSubmitted(searchName);
                        setCurrentPage(1);
                      }
                    }}
                    className="border-border bg-background placeholder:text-muted-foreground focus:ring-primary/40 h-9 w-55 rounded-md border px-3 text-sm focus:ring-2 focus:outline-none"
                  />

                  <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                    <SelectTrigger className="w-32.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campaign">Campaign</SelectItem>
                      <SelectItem value="adset">Ad Set</SelectItem>
                      <SelectItem value="ad">Ad</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={metricPreset} onValueChange={(v: MetricPreset) => setMetricPreset(v)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpi">CPI-view</SelectItem>
                      <SelectItem value="roas">ROAS-view</SelectItem>
                    </SelectContent>
                  </Select>

                  {metricPreset === "roas" && (
                    <ColumnPicker cols={ROAS_ALL_COLS} visibleCols={roasVisibleCols} onChange={updateRoasCols} />
                  )}
                  {metricPreset === "cpi" && (
                    <ColumnPicker cols={CPI_ALL_COLS} visibleCols={cpiVisibleCols} onChange={updateCpiCols} />
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsTableExpanded(true);
                      setRawExpandedData([]);
                      setExpandedPages(new Set([1]));
                    }}
                    title="Expand table to full page"
                  >
                    <Maximize2Icon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-2">
              <div className="relative mb-6">
                <div className="w-full overflow-x-auto whitespace-nowrap">
                  <div className="border-border/50 rounded-md border">
                    <Table className="border-collapse">
                      <TableHeader>
                        <TableRow className="hover:bg-muted">
                          <TableHead className="bg-card sticky left-0 z-20 w-12"></TableHead>
                          {/* Name columns vary by viewType — all sticky */}
                          {viewType === "ad" && (
                            <>
                              <ResizableNameHeader
                                label="Ad Name"
                                width={nameColWidths.ad_name}
                                onWidthChange={(w) => updateNameColWidth("ad_name", w)}
                                align="left"
                                column="ad_name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 40 }}
                              />
                              <ResizableNameHeader
                                label="Adset Name"
                                width={nameColWidths.adset_name}
                                onWidthChange={(w) => updateNameColWidth("adset_name", w)}
                                align="left"
                                column="adset_name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 40 + nameColWidths.ad_name }}
                              />
                              <ResizableNameHeader
                                label="Campaign Name"
                                width={nameColWidths.campaign_name}
                                onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                                align="right"
                                column="campaign_name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 40 + nameColWidths.ad_name + nameColWidths.adset_name }}
                              />
                            </>
                          )}

                          {viewType === "adset" && (
                            <>
                              <ResizableNameHeader
                                label="Adset Name"
                                width={nameColWidths.adset_name}
                                onWidthChange={(w) => updateNameColWidth("adset_name", w)}
                                align="left"
                                column="adset_name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 40 }}
                              />
                              <ResizableNameHeader
                                label="Campaign Name"
                                width={nameColWidths.campaign_name}
                                onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                                align="right"
                                column="campaign_name"
                                sortState={sortState}
                                onSort={handleSort}
                                className="bg-card sticky z-20"
                                style={{ left: 40 + nameColWidths.adset_name }}
                              />
                            </>
                          )}

                          {viewType === "campaign" && (
                            <ResizableNameHeader
                              label="Campaign Name"
                              width={nameColWidths.campaign_name}
                              onWidthChange={(w) => updateNameColWidth("campaign_name", w)}
                              align="right"
                              column="campaign_name"
                              sortState={sortState}
                              onSort={handleSort}
                              className="bg-card sticky z-20"
                              style={{ left: 40 }}
                            />
                          )}

                          <ResizableNameHeader
                            label="Status"
                            column="status"
                            align="left"
                            width={nameColWidths.status}
                            onWidthChange={(w) => updateNameColWidth("status", w)}
                            sortState={sortState}
                            onSort={handleSort}
                            className="bg-card sticky z-20 min-w-[100px] shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                            style={{
                              left:
                                viewType === "ad"
                                  ? 40 + nameColWidths.ad_name + nameColWidths.adset_name + nameColWidths.campaign_name
                                  : viewType === "adset"
                                    ? 40 + nameColWidths.adset_name + nameColWidths.campaign_name
                                    : 40 + nameColWidths.campaign_name,
                            }}
                          />
                          {metricPreset === "cpi" && (
                            <CpiMetricHeaders visibleCols={cpiVisibleCols} sortState={sortState} onSort={handleSort} />
                          )}
                          {metricPreset === "roas" && (
                            <RoasMetricHeaders
                              visibleCols={roasVisibleCols}
                              sortState={sortState}
                              onSort={handleSort}
                            />
                          )}
                          <TableHead className="bg-card border-border/50 sticky right-0 z-20 w-8 border-l">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data?.items.map((item: UaPerformanceEntityDto) => {
                          const isRowExpanded = expandedRows.has(item.id);

                          return (
                            <Fragment key={item.id}>
                              <TableRow className="hover:bg-muted/30 group">
                                <TableCell className="bg-card group-hover:bg-muted sticky left-0 z-10 w-12">
                                  <RowExpandedButton
                                    toggleRow={toggleRow}
                                    isRowExpanded={isRowExpanded}
                                    itemId={item.id}
                                  />
                                </TableCell>
                                {/* Row name cells depend on level — all sticky */}
                                {viewType === "ad" && (
                                  <>
                                    <TableCell
                                      className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-left font-medium"
                                      style={{
                                        left: 40,
                                        width: nameColWidths.ad_name,
                                        minWidth: nameColWidths.ad_name,
                                        maxWidth: nameColWidths.ad_name,
                                      }}
                                    >
                                      <TruncatedText text={item.ad_name || item.name} />
                                    </TableCell>
                                    <TableCell
                                      className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-left"
                                      style={{
                                        left: 40 + nameColWidths.ad_name,
                                        width: nameColWidths.adset_name,
                                        minWidth: nameColWidths.adset_name,
                                        maxWidth: nameColWidths.adset_name,
                                      }}
                                    >
                                      <TruncatedText text={item.adset_name} />
                                    </TableCell>
                                    <TableCell
                                      className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-right"
                                      style={{
                                        left: 40 + nameColWidths.ad_name + nameColWidths.adset_name,
                                        width: nameColWidths.campaign_name,
                                        minWidth: nameColWidths.campaign_name,
                                        maxWidth: nameColWidths.campaign_name,
                                      }}
                                    >
                                      <TruncatedText text={item.campaign_name} rtl />
                                    </TableCell>
                                  </>
                                )}

                                {viewType === "adset" && (
                                  <>
                                    <TableCell
                                      className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-left font-medium"
                                      style={{
                                        left: 40,
                                        width: nameColWidths.adset_name,
                                        minWidth: nameColWidths.adset_name,
                                        maxWidth: nameColWidths.adset_name,
                                      }}
                                    >
                                      <TruncatedText text={item.adset_name || item.name} />
                                    </TableCell>
                                    <TableCell
                                      className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-right"
                                      style={{
                                        left: 40 + nameColWidths.adset_name,
                                        width: nameColWidths.campaign_name,
                                        minWidth: nameColWidths.campaign_name,
                                        maxWidth: nameColWidths.campaign_name,
                                      }}
                                    >
                                      <TruncatedText text={item.campaign_name} rtl />
                                    </TableCell>
                                  </>
                                )}

                                {viewType === "campaign" && (
                                  <TableCell
                                    className="bg-card group-hover:bg-muted sticky z-10 overflow-hidden text-right font-medium"
                                    style={{
                                      left: 40,
                                      width: nameColWidths.campaign_name,
                                      minWidth: nameColWidths.campaign_name,
                                      maxWidth: nameColWidths.campaign_name,
                                    }}
                                  >
                                    <TruncatedText text={item.campaign_name || item.name} rtl />
                                  </TableCell>
                                )}

                                <TableCell
                                  className="bg-card group-hover:bg-muted sticky z-10 px-3 py-2 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.1)]"
                                  style={{
                                    left:
                                      viewType === "ad"
                                        ? 40 +
                                          nameColWidths.ad_name +
                                          nameColWidths.adset_name +
                                          nameColWidths.campaign_name
                                        : viewType === "adset"
                                          ? 40 + nameColWidths.adset_name + nameColWidths.campaign_name
                                          : 40 + nameColWidths.campaign_name,
                                    width: nameColWidths.status,
                                    minWidth: nameColWidths.status,
                                    maxWidth: nameColWidths.status,
                                  }}
                                >
                                  <div className="w-full flex items-center justify-start overflow-hidden">
                                    {getStatusBadge(item.status)}
                                  </div>
                                </TableCell>

                                {metricPreset === "cpi" && (
                                  <CpiMetricCells metric={item} visibleCols={cpiVisibleCols} />
                                )}
                                {metricPreset === "roas" && (
                                  <RoasMetricCells metric={item} visibleCols={roasVisibleCols} />
                                )}

                                <TableCell className="bg-card group-hover:bg-muted border-border/50 sticky right-0 z-10 w-8 border-l text-center">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild disabled={viewType !== "campaign"}>
                                      {viewType === "campaign" ? (
                                        <EllipsisIcon className="h-8 w-8 p-0 hover:cursor-pointer" />
                                      ) : (
                                        <MinusIcon className="h-8 w-8 p-0" />
                                      )}
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => handleActionImmediately(item)} className="gap-2">
                                        <SettingsIcon className="h-4 w-4" />
                                        Action immediately
                                      </DropdownMenuItem>

                                      <DropdownMenuItem
                                        onClick={() => handleViewFacebook(item.campaign_id)}
                                        className="gap-2"
                                      >
                                        <ExternalLinkIcon className="h-4 w-4" />
                                        Redirect to Ads Manager
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>

                              {/* Day by day breakdown */}
                              {isRowExpanded && (
                                <TableRow className="bg-muted/30">
                                  <TableCell colSpan={getColSpan()} className="p-0">
                                    <div className="border-border border-t p-4 px-0">
                                      <div className="sticky left-0 mb-2 inline-block px-4">
                                        <p className="text-muted-foreground text-xs font-medium">
                                          Day by Day Performance
                                        </p>
                                      </div>
                                      <div className="border-border bg-card rounded-lg border">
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
                  </div>
                </div>
              </div>

              <div className="text-muted-foreground flex items-center justify-between text-sm">
                <span>
                  Showing {data?.items.length} {viewType}
                  {(data?.items.length ?? 0) > 1 ? "s" : ""}
                </span>
                <div className="flex gap-4">
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-emerald-500" /> Active:{" "}
                    {data?.items.filter((c) => c.status?.toLowerCase() === "active").length || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="bg-muted-foreground h-2 w-2 rounded-full" /> Paused:{" "}
                    {data?.items.filter((c) => c.status?.toLowerCase() === "paused").length || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="bg-destructive h-2 w-2 rounded-full" /> Others:{" "}
                    {data?.items.filter(
                      (c) => c.status?.toLowerCase() !== "active" && c.status?.toLowerCase() !== "paused",
                    ).length || 0}
                  </span>
                </div>
              </div>
            </CardContent>

            <CardFooter className="mx-auto flex w-fit flex-col items-center">
              <PaginationComponent
                currentPage={currentPage}
                totalPages={data?.metadata?.total_pages || 1}
                totalItems={data?.metadata?.total || 0}
                onPageChange={setCurrentPage}
              />
            </CardFooter>
          </Card>

          <AdjustCreativeDialog
            open={adjustDialogOpen}
            onOpenChange={setAdjustDialogOpen}
            item={selectedItem}
            viewType={viewType}
            onActionComplete={handleActionComplete}
            onOpenBulkEdit={handleOpenBulkEdit}
          />

          {selectedItem && openBulkSection !== "" && (
            <BulkEdit
              workspaceCode={workspaceCode}
              adAccountId={adAccountId}
              handleUpdateBulkEdit={handleUpdateBulkEdit}
              openBulkSection={openBulkSection}
              setOpenBulkSection={setOpenBulkSection}
              selectedCampaignIds={[selectedItem.id]}
              isLoadingQueue={isLoadingQueue}
              limitBudgetCampaignInput={limitBudgetCampaignInput}
            />
          )}
        </section>
      )}
    </>
  );
};

export default SmartPerformanceDetails;
