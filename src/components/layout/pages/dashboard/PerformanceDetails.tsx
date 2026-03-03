import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import { useSearchParams } from "next/navigation";

import { EllipsisIcon, ExternalLinkIcon, FlagIcon, MinusIcon, SettingsIcon } from "lucide-react";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Maximize2Icon, XIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

import {
  type DashboardFilters,
  buildUaDashboardRequest,
  buildUaPerformanceRequest,
  useDashboardApi,
} from "@/lib/hooks/use-api-dashboard";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import type {
  UaDashboardPerformanceDailyResponseDto,
  UaDashboardPerformanceDetailResponseDto,
  UaPerformanceEntityDto,
} from "@/lib/type-dashboard";

import { useKeys } from "@/providers/keys-provider";

import { BulkEdit } from "../campaigns/bulk-edit";

import { getActionsForDate, hasActionsForDate } from "./utils/action-utils";

import { AdjustCreativeDialog } from "./AdjustCreativeDialog";
import PaginationComponent from "./PaginationComponent";
import {
  CollapsibleMetricsButton,
  CpiMetricCells,
  CpiMetricHeaders,
  RoasMetricCells,
  RoasMetricHeaders,
  RowExpandedButton,
  getStatusBadge,
} from "./PerformanceDetails.table";

type ViewType = "campaign" | "adset" | "ad";
type MetricPreset = "cpi" | "roas";
type SortOrder = "asc" | "desc" | null;

interface SortState {
  column: string | null;
  order: SortOrder;
}

// Hook for managing sort state with localStorage
const useSortState = (storageKey: string, viewType: string): [SortState, (column: string) => void] => {
  const [sortState, setSortState] = useState<SortState>({ column: "spend", order: "desc" });

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey + "_" + viewType);
      if (saved) {
        try {
          setSortState(JSON.parse(saved));
        } catch {
          setSortState({ column: "spend", order: "desc" });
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
}: {
  label: string;
  column: string;
  sortState: SortState;
  onSort: (column: string) => void;
}) => {
  const isActive = sortState.column === column;

  return (
    <TableHead
      onClick={() => onSort(column)}
      className="hover:bg-muted/50 cursor-pointer transition-colors select-none"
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

interface PerformanceDetailsProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const PerformanceDetails = ({ filters, dateRange }: PerformanceDetailsProps) => {
  const { keys } = useKeys();
  const { getUaPerformanceDetailApi, getUaPerformanceDailyApi } = useDashboardApi();

  const params = useSearchParams();
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const limits = keys?.limits;
  const limitBudgetCampaignInput = (Number(limits?.find((l) => l.code === "campaign_budget")?.maxValue) ?? 20000) / 100;

  const [viewType, setViewType] = useState<ViewType>("campaign");
  const [metricPreset, setMetricPreset] = useState<MetricPreset>("roas");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showSubMetrics, setShowSubMetrics] = useState(false);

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

  const baseRequest = useMemo(() => buildUaDashboardRequest(filters, dateRange), [filters, dateRange]);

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
  }, [request]);

  useEffect(() => {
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
  }, [baseRequest, viewType, searchNameSubmitted]);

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

  const CPI_COLUMNS = 5;
  const ROAS_COLUMNS_NO_SUB = 5;
  const ROAS_COLUMNS_WITH_SUB = 9;
  const getColSpan = () => {
    const BASE_COLUMNS = 5; // checkbox + expand + name + status
    const ACTION_COLUMN = 1;

    let metricColumns = 0;

    if (metricPreset === "cpi") {
      metricColumns = CPI_COLUMNS;
    }

    if (metricPreset === "roas") {
      metricColumns = showSubMetrics ? ROAS_COLUMNS_WITH_SUB : ROAS_COLUMNS_NO_SUB;

      metricColumns += 1; // toggle column
    }

    if (viewType === "ad") {
      metricColumns += 2; // ad set + campaign columns
    } else if (viewType === "adset") {
      metricColumns += 1; // campaign column
    }

    return BASE_COLUMNS + metricColumns + ACTION_COLUMN + 10;
  };

  const getWidthRateForDateCol = () => {
    if (showSubMetrics) {
      if (viewType === "ad") {
        return "30%";
      } else if (viewType === "adset") {
        return "25%";
      } else {
        return "18%";
      }
    }
    if (viewType === "ad") {
      return "45%";
    } else if (viewType === "adset") {
      return "40%";
    } else {
      return "30%";
    }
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
      <ScrollArea className="w-full whitespace-nowrap">
        <Table className="p-0!" wrapperClassName="w-full p-0!">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-1/40"></TableHead>
              <TableHead style={{ width: getWidthRateForDateCol() }} className="text-xs">
                Date
              </TableHead>
              {metricPreset === "cpi" && <CpiMetricHeaders />}
              {metricPreset === "roas" && (
                <>
                  <RoasMetricHeaders showSubMetrics={showSubMetrics} />
                  <TableHead className="w-8"></TableHead>
                </>
              )}
              <TableHead className="w-1/20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {targetData.daily_metrics.map((day) => (
              <TableRow key={day.date} className="hover:bg-muted/30">
                <TableCell></TableCell>
                <TableCell style={{ width: getWidthRateForDateCol() }} className="text-xs">
                  <DateCellWithAction date={day.date} />
                </TableCell>
                {metricPreset === "cpi" && <CpiMetricCells metric={day} />}
                {metricPreset === "roas" && (
                  <>
                    <RoasMetricCells metric={day} showSubMetrics={showSubMetrics} />
                    <TableCell className="w-8"></TableCell>
                  </>
                )}
                <TableCell></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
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
          </div>

          {/* Scrollable Table Area */}
          <div className="flex flex-1 flex-col overflow-hidden" ref={expandedScrollRef}>
            <div className="relative flex-1 overflow-auto whitespace-nowrap">
              <table className="w-full border-collapse">
                <thead className="bg-card border-border sticky top-0 z-20 border-b">
                  <tr className="hover:bg-transparent">
                    <th className="w-12 px-2 py-2 text-left"></th>
                    {viewType === "ad" && (
                      <>
                        <SortableColumnHeader label="Ad Name" column="ad_name" sortState={sortState} onSort={handleSort} />
                        <SortableColumnHeader label="Adset Name" column="adset_name" sortState={sortState} onSort={handleSort} />
                        <SortableColumnHeader label="Campaign Name" column="campaign_name" sortState={sortState} onSort={handleSort} />
                      </>
                    )}

                    {viewType === "adset" && (
                      <>
                        <SortableColumnHeader label="Adset Name" column="adset_name" sortState={sortState} onSort={handleSort} />
                        <SortableColumnHeader label="Campaign Name" column="campaign_name" sortState={sortState} onSort={handleSort} />
                      </>
                    )}

                    {viewType === "campaign" && (
                      <SortableColumnHeader label="Campaign Name" column="campaign_name" sortState={sortState} onSort={handleSort} />
                    )}

                    <SortableColumnHeader label="Status" column="status" sortState={sortState} onSort={handleSort} />
                    {metricPreset === "cpi" && <CpiMetricHeaders sortState={sortState} onSort={handleSort} />}
                    {metricPreset === "roas" && (
                      <>
                        <RoasMetricHeaders showSubMetrics={showSubMetrics} sortState={sortState} onSort={handleSort} />
                        <TableHead className="w-8">
                          <CollapsibleMetricsButton
                            showSubMetrics={showSubMetrics}
                            onToggle={() => setShowSubMetrics(!showSubMetrics)}
                          />
                        </TableHead>
                      </>
                    )}
                    <th className="bg-card sticky right-0 z-10 w-12 px-2 py-2 text-left">Actions</th>
                  </tr>
                </thead>

                {/* Rows Container */}
                <tbody>
                  {rawExpandedData.map((item) => {
                    const isRowExpanded = expandedRows.has(item.id);

                    return (
                      <Fragment key={item.id}>
                        {/* MAIN ROW */}
                        <tr className={`border-border/50 hover:bg-muted/20 border-b`}>
                          <td className="px-2 py-2">
                            <RowExpandedButton toggleRow={toggleRow} isRowExpanded={isRowExpanded} itemId={item.id} />
                          </td>

                          {viewType === "ad" && (
                            <>
                              <td className="px-3 py-2 font-medium">{item.ad_name || item.name}</td>
                              <td className="px-3 py-2">{item.adset_name}</td>
                              <td className="px-3 py-2">{item.campaign_name}</td>
                            </>
                          )}

                          {viewType === "adset" && (
                            <>
                              <td className="px-3 py-2 font-medium">{item.adset_name || item.name}</td>
                              <td className="px-3 py-2">{item.campaign_name}</td>
                            </>
                          )}

                          {viewType === "campaign" && (
                            <td className="px-3 py-2 font-medium">{item.campaign_name || item.name}</td>
                          )}

                          <td className="px-3 py-2">{getStatusBadge(item.status)}</td>

                          {metricPreset === "cpi" && <CpiMetricCells metric={item} />}
                          {metricPreset === "roas" && (
                            <>
                              <RoasMetricCells metric={item} showSubMetrics={showSubMetrics} />
                              <td className="w-8 px-2 py-2"></td>
                            </>
                          )}

                          <td className="bg-card border-border/50 sticky right-0 z-19 border-l px-2 py-2 text-center">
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
                                <p className="text-muted-foreground mb-2 px-4 text-xs font-medium">
                                  Day by Day Performance
                                </p>
                                <div className="border-border bg-card overflow-hidden rounded-lg border">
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
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <CardTitle className="text-lg">Performance Details</CardTitle>
                  <CardDescription>Detailed analytics with expandable day-by-day breakdown</CardDescription>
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
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="border-border/50 overflow-hidden rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="bg-card sticky left-0 z-10 w-1/40"></TableHead>
                          {/* Name columns vary by viewType */}
                          {viewType === "ad" && (
                            <>
                              <SortableColumnHeader
                                label="Ad Name"
                                column="ad_name"
                                sortState={sortState}
                                onSort={handleSort}
                              />
                              <SortableColumnHeader
                                label="Adset Name"
                                column="adset_name"
                                sortState={sortState}
                                onSort={handleSort}
                              />
                              <SortableColumnHeader
                                label="Campaign Name"
                                column="campaign_name"
                                sortState={sortState}
                                onSort={handleSort}
                              />
                            </>
                          )}

                          {viewType === "adset" && (
                            <>
                              <SortableColumnHeader
                                label="Adset Name"
                                column="adset_name"
                                sortState={sortState}
                                onSort={handleSort}
                              />
                              <SortableColumnHeader
                                label="Campaign Name"
                                column="campaign_name"
                                sortState={sortState}
                                onSort={handleSort}
                              />
                            </>
                          )}

                          {viewType === "campaign" && (
                            <SortableColumnHeader
                              label="Campaign Name"
                              column="campaign_name"
                              sortState={sortState}
                              onSort={handleSort}
                            />
                          )}

                          <SortableColumnHeader
                            label="Status"
                            column="status"
                            sortState={sortState}
                            onSort={handleSort}
                          />
                          {metricPreset === "cpi" && <CpiMetricHeaders sortState={sortState} onSort={handleSort} />}
                          {metricPreset === "roas" && (
                            <>
                              <RoasMetricHeaders
                                showSubMetrics={showSubMetrics}
                                sortState={sortState}
                                onSort={handleSort}
                              />
                              <TableHead className="w-8">
                                <CollapsibleMetricsButton
                                  showSubMetrics={showSubMetrics}
                                  onToggle={() => setShowSubMetrics(!showSubMetrics)}
                                />
                              </TableHead>
                            </>
                          )}
                          <TableHead className="sticky right-0 z-20 w-1/20">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data?.items.map((item: UaPerformanceEntityDto) => {
                          const isRowExpanded = expandedRows.has(item.id);

                          return (
                            <Fragment key={item.id}>
                              <TableRow className="hover:bg-muted/30">
                                <TableCell className="bg-card sticky left-0 z-10">
                                  <RowExpandedButton
                                    toggleRow={toggleRow}
                                    isRowExpanded={isRowExpanded}
                                    itemId={item.id}
                                  />
                                </TableCell>
                                {/* Row name cells depend on level */}
                                {viewType === "ad" && (
                                  <>
                                    <TableCell className="font-medium">{item.ad_name || item.name}</TableCell>
                                    <TableCell>{item.adset_name}</TableCell>
                                    <TableCell>{item.campaign_name}</TableCell>
                                  </>
                                )}

                                {viewType === "adset" && (
                                  <>
                                    <TableCell className="font-medium">{item.adset_name || item.name}</TableCell>
                                    <TableCell>{item.campaign_name}</TableCell>
                                  </>
                                )}

                                {viewType === "campaign" && (
                                  <>
                                    <TableCell className="font-medium">{item.campaign_name || item.name}</TableCell>
                                  </>
                                )}

                                <TableCell>{getStatusBadge(item.status)}</TableCell>

                                {metricPreset === "cpi" && <CpiMetricCells metric={item} />}
                                {metricPreset === "roas" && (
                                  <>
                                    <RoasMetricCells metric={item} showSubMetrics={showSubMetrics} />
                                    <TableCell className="w-8"></TableCell>
                                  </>
                                )}

                                <TableCell className="bg-card border-border/50text-center sticky right-0 z-20 border-l">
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
                                      <p className="text-muted-foreground mb-2 px-4 text-xs font-medium">
                                        Day by Day Performance
                                      </p>
                                      <div className="border-border bg-card overflow-hidden rounded-lg border">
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
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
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

export default PerformanceDetails;
