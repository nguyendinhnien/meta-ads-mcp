"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumberWithThousandSeparator, formatCurrencyUSD, formatGoogleStatus } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import { Budget } from "@/components/layout/pages/zgg/common/components";
import { CircleIcon, CopyIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  EditIcon,
  ChevronDownIcon,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation"; // For Client

import { GoogleAdGroupData, GoogleCampaignData } from "@/lib/types-gg";
import { TagConfig } from "@/lib/types";
import { CloneAdGroupPopup } from "./popup-clone-ad-group/CloneAdGroupPopup";

interface ListAdGroupsProps {
  adGroups: GoogleAdGroupData[];
  adGroupIds: string[];
  totalPages: number;
  totalRecords: number;
  selectedAdGroupIds: string[];
  tags: TagConfig[];
  campaigns: GoogleCampaignData[];
  isLoading: boolean;
  isError: boolean;
  onCheckboxChange: (adGroupId: string, checked: boolean) => void;
  onRefresh: () => void;
  onAdGroupSelectAndViewAdAssets: (adGroupId: string) => void;
  onEditAdGroup: (adGroup: GoogleAdGroupData) => void;
}

export const ListAdGroups = ({
  adGroups,
  adGroupIds,
  totalPages,
  totalRecords,
  selectedAdGroupIds,
  tags,
  campaigns,
  isLoading: isLoadingCampaign,
  isError: isErrorCampaign,
  onCheckboxChange: handleCheckboxChange,
  onRefresh: fetchAdGroups,
  onAdGroupSelectAndViewAdAssets,
  onEditAdGroup,
}: ListAdGroupsProps) => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const [clonePopupOpen, setClonePopupOpen] = useState(false);
  const [selectedAdGroupForClone, setSelectedAdGroupForClone] = useState<GoogleAdGroupData | null>(null);
  const [sortBy, setSortBy] = useState<string>(params.get("sortBy") ?? "");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [statusFilter, setStatusFilter] = useState<string>(params.get("status") ?? "all");

  // Column widths state
  const [columnWidths, setColumnWidths] = useState<{ [key: string]: number }>({
    checkbox: 30,
    adGroup: 400,
    actions: 40,
    eligibility: 100,
    bidding: 100,
    installs: 100,
    spend: 70,
    cpi: 70,
    ctr: 70,
    cpm: 70,
    impressions: 70,
    clicks: 70,
    lastUpdated: 100,
  });

  // Resize state
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(0);

  // Handle resize start
  const handleResizeStart = (e: React.MouseEvent, columnKey: string) => {
    e.preventDefault();
    setIsResizing(columnKey);
    setStartX(e.clientX);
    setStartWidth(columnWidths[columnKey]);
  };

  // Handle resize move
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const diff = e.clientX - startX;
      const newWidth = Math.max(70, startWidth + diff); // Minimum width 70px

      setColumnWidths(prev => ({
        ...prev,
        [isResizing]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      setIsResizing(null);
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, startX, startWidth]);

  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
    setSortBy(searchParams.get("sortBy") ?? "");
    setSortOrder((searchParams.get("sortOrder") as "asc" | "desc") ?? "desc");
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";
  const campaignId = params.get("campaignId") ?? "";

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : [];

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const handleClone = (adGroup: GoogleAdGroupData) => {
    setSelectedAdGroupForClone(adGroup);
    setClonePopupOpen(true);
  };
  const handleEdit = (adGroup: GoogleAdGroupData) => {
    onEditAdGroup(adGroup);
  };

  const handleViewAdAssets = (adGroup: GoogleAdGroupData) => {
    onAdGroupSelectAndViewAdAssets(adGroup.id);
  };

  // Helper function to find parent campaign for an ad group
  const findParentCampaign = (adGroupId: string): GoogleCampaignData | undefined => {
    return campaigns.find(campaign =>
      campaign.adGroups?.some(adGroup => adGroup.id === adGroupId)
    );
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    url.searchParams.set("search", search);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("campaignId", campaignId);
    url.searchParams.set("workspaceCode", workspaceCode);
    url.searchParams.set("visible", selectedColumns.join(","));
    url.searchParams.set("limit", limit.toString());
    url.searchParams.set("sortBy", sortBy);
    url.searchParams.set("sortOrder", sortOrder);
    url.searchParams.set("adGroupIds", selectedAdGroupIds.join(","));
    window.history.pushState({}, "", url.toString());
  }, [campaignId, page, search, from, to, workspaceCode, limit, selectedColumns, selectedAdGroupIds, sortBy, sortOrder]);

  const handlePage = (e: any, newPage: number) => {
    e.preventDefault();

    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };

  const handleLimit = (limit: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", "1");
    url.searchParams.set("limit", limit.toString());
    window.history.pushState({}, "", url.toString());
  };

  const handleSort = (column: string) => {
    const url = new URL(window.location.href);
    let newSortOrder: "asc" | "desc" = "desc";

    // Nếu đang sort cùng column, toggle order
    if (sortBy === column) {
      newSortOrder = sortOrder === "asc" ? "desc" : "asc";
    } else {
      // Nếu sort column mới, mặc định là desc
      newSortOrder = "desc";
    }

    setSortBy(column);
    setSortOrder(newSortOrder);
    url.searchParams.set("sortBy", column);
    url.searchParams.set("sortOrder", newSortOrder);
    url.searchParams.set("page", "1"); // Reset về page 1 khi sort
    window.history.pushState({}, "", url.toString());
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
  };

  // Calculate total table width based on visible columns
  const totalTableWidth =
    columnWidths.checkbox +
    columnWidths.adGroup +
    columnWidths.actions +
    columnWidths.eligibility +
    columnWidths.bidding +
    columnWidths.installs +
    columnWidths.spend +
    columnWidths.cpi +
    columnWidths.ctr +
    columnWidths.cpm +
    (selectedColumns.includes("impressions") ? columnWidths.impressions : 0) +
    (selectedColumns.includes("clicks") ? columnWidths.clicks : 0) +
    columnWidths.lastUpdated;

  // Filter ad groups by status
  const filteredAdGroups = adGroups.filter((adGroup) => {
    if (statusFilter === "all") return true;
    return adGroup.status === statusFilter.toUpperCase();
  });

  // Sort ad groups
  const sortedAdGroups = [...filteredAdGroups].sort((a, b) => {
    if (!sortBy) return 0;

    if (sortBy === "eligibility") {
      const aValue = (a.primaryStatus ?? "").toLowerCase();
      const bValue = (b.primaryStatus ?? "").toLowerCase();
      if (sortOrder === "asc") {
        return aValue.localeCompare(bValue);
      } else {
        return bValue.localeCompare(aValue);
      }
    } else if (sortBy === "lastUpdated") {
      const aValue = a.lastUpdated ?? "";
      const bValue = b.lastUpdated ?? "";
      if (sortOrder === "asc") {
        return aValue.localeCompare(bValue);
      } else {
        return bValue.localeCompare(aValue);
      }
    }

    let aValue = 0;
    let bValue = 0;

    // Get parent campaign for bidding
    const aParentCampaign = findParentCampaign(a.id);
    const bParentCampaign = findParentCampaign(b.id);

    if (sortBy === "bidding") {
      aValue = Number(aParentCampaign?.targetCpaMicros ?? 0) / 1000000;
      bValue = Number(bParentCampaign?.targetCpaMicros ?? 0) / 1000000;
    } else if (sortBy === "installs") {
      aValue = Number(a.metrics?.installs ?? 0);
      bValue = Number(b.metrics?.installs ?? 0);
    } else if (sortBy === "spend") {
      aValue = Number(a.metrics?.spend ?? 0);
      bValue = Number(b.metrics?.spend ?? 0);
    } else if (sortBy === "cpi") {
      aValue = Number(a.metrics?.cpi ?? 0);
      bValue = Number(b.metrics?.cpi ?? 0);
    } else if (sortBy === "ctr") {
      aValue = Number(a.metrics?.ctr ?? 0);
      bValue = Number(b.metrics?.ctr ?? 0);
    } else if (sortBy === "cpm") {
      aValue = Number(a.metrics?.cpm ?? 0);
      bValue = Number(b.metrics?.cpm ?? 0);
    } else if (sortBy === "impressions") {
      aValue = Number(a.metrics?.impressions ?? 0);
      bValue = Number(b.metrics?.impressions ?? 0);
    } else if (sortBy === "clicks") {
      aValue = Number(a.metrics?.clicks ?? 0);
      bValue = Number(b.metrics?.clicks ?? 0);
    }

    if (sortOrder === "asc") {
      return aValue - bValue;
    } else {
      return bValue - aValue;
    }
  });

  return (
    <TooltipProvider>
      <style jsx global>{`
        ${isResizing ? 'body { user-select: none; cursor: col-resize !important; }' : ''}
      `}</style>
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
          <ScrollArea className="w-full rounded-md border pb-2">
            <Table className="table-fixedx" style={{ tableLayout: 'fixed', width: `${totalTableWidth}px`, minWidth: '100%' }}>
              <TableHeader>
                <TableRow>
                  <TableHead style={{ width: `${columnWidths.checkbox}px`, position: 'relative' }}>
                    <div className="w-[20px] text-center">
                      <Checkbox
                        aria-label="Select All"
                        checked={selectedAdGroupIds.length == adGroups.length && adGroups.length > 0}
                        onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                      /></div>
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.adGroup}px`, position: 'relative' }}>
                    <div className="flex items-center justify-between gap-2 pr-2">
                      <span>{totalRecords > 1 ? `Ad Groups (${totalRecords})` : "Ad Group"}</span>
                      <Select value={statusFilter} onValueChange={handleStatusChange}>
                        <SelectTrigger className="h-6 w-[100px] text-xs">
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">
                            <div className="flex items-center gap-2">
                              <CircleIcon className="text-gray-500 w-2 h-2 fill-current" style={{ width: '0.5rem', height: '0.5rem' }} />
                              <span>All</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="enabled">
                            <div className="flex items-center gap-2">
                              <CircleIcon className="text-green-500 w-2 h-2 fill-current" style={{ width: '0.5rem', height: '0.5rem' }} />
                              <span>Enabled</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="paused">
                            <div className="flex items-center gap-2">
                              <CircleIcon className="text-yellow-500 w-2 h-2 fill-current" style={{ width: '0.5rem', height: '0.5rem' }} />
                              <span>Paused</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors"
                      onMouseDown={(e) => handleResizeStart(e, 'adGroup')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.actions}px`, position: 'relative' }}>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors"
                      onMouseDown={(e) => handleResizeStart(e, 'actions')}
                    />
                  </TableHead>
                  <TableHead className="py-1" style={{ width: `${columnWidths.eligibility}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("eligibility")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Eligibility
                      {sortBy === "eligibility" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'eligibility')}
                    />
                  </TableHead>
                  <TableHead className="py-1" style={{ width: `${columnWidths.bidding}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("bidding")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Bidding
                      {sortBy === "bidding" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'bidding')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.installs}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("installs")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Installs
                      {sortBy === "installs" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'installs')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.spend}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("spend")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Spend
                      {sortBy === "spend" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'spend')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.cpi}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("cpi")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      CPI
                      {sortBy === "cpi" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'cpi')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.ctr}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("ctr")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      CTR
                      {sortBy === "ctr" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'ctr')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.cpm}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("cpm")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      CPM
                      {sortBy === "cpm" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'cpm')}
                    />
                  </TableHead>
                  {selectedColumns.includes("impressions") && (
                    <TableHead style={{ width: `${columnWidths.impressions}px`, position: 'relative' }}>
                      <Button
                        variant="ghost"
                        onClick={() => handleSort("impressions")}
                        className="h-auto p-0 hover:bg-transparent pr-2"
                      >
                        Impr
                        {sortBy === "impressions" && (
                          <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                        )}
                      </Button>
                      <div
                        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                        onMouseDown={(e) => handleResizeStart(e, 'impressions')}
                      />
                    </TableHead>
                  )}
                  {selectedColumns.includes("clicks") && (
                    <TableHead style={{ width: `${columnWidths.clicks}px`, position: 'relative' }}>
                      <Button
                        variant="ghost"
                        onClick={() => handleSort("clicks")}
                        className="h-auto p-0 hover:bg-transparent pr-2"
                      >
                        Clicks
                        {sortBy === "clicks" && (
                          <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                        )}
                      </Button>
                      <div
                        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                        onMouseDown={(e) => handleResizeStart(e, 'clicks')}
                      />
                    </TableHead>
                  )}
                  <TableHead className="py-1" style={{ width: `${columnWidths.lastUpdated}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("lastUpdated")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Last updated
                      {sortBy === "lastUpdated" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'lastUpdated')}
                    />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isErrorCampaign && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10 text-center">
                      Error fetching data
                    </TableCell>
                  </TableRow>
                )}
                {(isLoadingCampaign && adGroups.length == 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && adGroups.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {sortedAdGroups.map((adGroup, index) => {
                  const parentCampaign = findParentCampaign(adGroup.id);
                  return (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="w-[20px] text-center">
                          <Checkbox
                            checked={selectedAdGroupIds.includes(adGroup.id)}
                            onCheckedChange={(checked) =>
                              handleCheckboxChange(adGroup.id, Boolean(checked))
                            }
                          /></div>
                      </TableCell>
                      <TableCell className="text-primaryX text-base cursor-pointer" onClick={() => handleViewAdAssets(adGroup)}>
                        <div className="flex items-center space-x-2">
                          <CircleIcon
                            className={"text-" + (adGroup.status == "PAUSED" ? "yellow" : (adGroup.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                            style={{ width: '0.5rem', height: '0.5rem' }}
                          />
                          <span>{adGroup.adGroupName}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {parentCampaign?.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant={"ghost"}>
                              <ChevronDownIcon />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="w-56">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => handleEdit(adGroup)}>
                                <EditIcon />
                                <span>Edit</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleClone(adGroup)}>
                                <CopyIcon />
                                <span>Duplicate</span>
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      {/* <TableCell>{parentCampaign?.name}</TableCell> */}
                      <TableCell>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="text-xs text-muted-foreground cursor-help">
                              {adGroup.ad.reviewStatus == "REVIEWED" && formatGoogleStatus(adGroup.ad.approvalStatus)}
                              {adGroup.ad.reviewStatus != "REVIEWED" && formatGoogleStatus(adGroup.ad.reviewStatus)}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{adGroup.ad.reviewStatus == "REVIEWED" ? formatGoogleStatus(adGroup.ad.policyTopicEntries) : formatGoogleStatus(adGroup.ad.reviewStatus)}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell>{(() => {
                        return parentCampaign && Number(parentCampaign.targetCpaMicros) > 0 ?
                          <Budget budget={formatCurrencyUSD(Number(parentCampaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode)} /> :
                          null;
                      })()}</TableCell>
                      <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.installs ?? 0)}</TableCell>
                      <TableCell>{(Number(adGroup.metrics?.spend ?? 0) > 0) && formatCurrencyUSD(Number(adGroup.metrics?.spend ?? 0))}</TableCell>
                      <TableCell>{(Number(adGroup.metrics?.cpi ?? 0) > 0) && formatCurrencyUSD(Number(adGroup.metrics?.cpi ?? 0), true, "en-US", currencyCode)}</TableCell>
                      <TableCell>{(Number(adGroup.metrics?.ctr ?? 0) > 0) && (Number(adGroup.metrics?.ctr ?? 0)).toFixed(2)}</TableCell>
                      <TableCell>{(Number(adGroup.metrics?.cpm ?? 0) > 0) && formatCurrencyUSD(Number(adGroup.metrics?.cpm ?? 0), true, "en-US", currencyCode)}</TableCell>
                      {selectedColumns.includes("impressions") && <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.impressions ?? 0)}</TableCell>}
                      {selectedColumns.includes("clicks") && <TableCell>{formatNumberWithThousandSeparator(adGroup.metrics?.clicks ?? 0)}</TableCell>}
                      <TableCell>{adGroup.lastUpdated?.split(" ")[0] ?? ""}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Clone Ad Group Popup */}
      {selectedAdGroupForClone && (
        <CloneAdGroupPopup
          open={clonePopupOpen}
          onOpenChange={setClonePopupOpen}
          originalAdGroup={selectedAdGroupForClone}
          originalCampaign={findParentCampaign(selectedAdGroupForClone.id)}
        />
      )}
    </TooltipProvider>
  );
};
