"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumberWithThousandSeparator, formatCurrencyUSD, formatDateTime, formatGoogleStatus } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Budget } from "@/components/layout/pages/zgg/common/components";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import { CircleIcon, CopyIcon, FileTextIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"

import {
  EditIcon,
  ChevronsLeftIcon,
  ChevronLeftIcon,
  ChevronsRightIcon,
  ChevronRightIcon,
  ChevronDownIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation"; // For Client

import { GoogleCampaignData } from "@/lib/types-gg";
import { TagConfig } from "@/lib/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface ListCampaignsProps {
  campaigns: GoogleCampaignData[];
  campaignIds: string[];
  totalPages: number;
  totalRecords: number;
  selectedCampaignIds: string[];
  tags: TagConfig[];
  isLoading: boolean;
  isError: boolean;
  onCheckboxChange: (campaignPlatformId: string, checked: boolean) => void;
  onRefresh: () => void;
  onCampaignSelectAndViewAdGroups: (campaignId: string) => void;
  onEditCampaign: (campaign: GoogleCampaignData) => void;
}

export const ListCampaigns = ({
  campaigns,
  campaignIds,
  totalPages,
  totalRecords,
  selectedCampaignIds,
  tags,
  isLoading: isLoadingCampaign,
  isError: isErrorCampaign,
  onCheckboxChange: handleCheckboxChange,
  onRefresh: fetchCampaigns,
  onCampaignSelectAndViewAdGroups,
  onEditCampaign,
}: ListCampaignsProps) => {
  const { keys, setKeys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const [sortBy, setSortBy] = useState<string>(params.get("sortBy") ?? "");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Column widths state
  const [columnWidths, setColumnWidths] = useState<{ [key: string]: number }>({
    checkbox: 30,
    campaign: 400,
    actions: 40,
    eligibility: 100,
    budget: 100,
    bidding: 100,
    installs: 70,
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

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";
  const games = (keys?.games ?? []).map(game => ({ label: game.appName, value: game.appNameID }));
  const languages = keys?.googleLanguages || [];
  const countries = keys?.googleLocations || [];

  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : [];

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const handleClone = (campaign: GoogleCampaignData) => {
    console.log("handleClone", campaign);

    // Find game by value
    const gameValue = campaign.name.split("|")[5];
    const foundGame = games.find(game => game.value === gameValue);
    const gameAttribute = foundGame ? `${foundGame.value} - ${foundGame.label}` : gameValue;

    // Helper function to find country by value
    const findCountryByValue = (value: string) => {
      return countries.find(country => country.value === value);
    };

    // Helper function to find language by value
    const findLanguageByValue = (value: string) => {
      return languages.find(language => language.value === value);
    };

    // Convert campaign data to campaign creator format
    const clonedData = {
      campaignInfo: {
        // name: campaign.name,
        app: campaign.appId,
        game: gameAttribute,
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        endDateEnabled: false,
        criteria: [{
          countryPositives: campaign.criteria?.locations?.map(loc => {
            const foundCountry = findCountryByValue(loc);
            return foundCountry ? {
              label: foundCountry.countryCode + " - " + foundCountry.label,
              value: foundCountry.value,
              countryCode: foundCountry.countryCode
            } : { label: loc, value: loc, countryCode: loc };
          }) || [],
          countryNegatives: campaign.criteria?.locationExcepts?.map(loc => {
            const foundCountry = findCountryByValue(loc);
            return foundCountry ? {
              label: foundCountry.countryCode + " - " + foundCountry.label,
              value: foundCountry.value,
              countryCode: foundCountry.countryCode
            } : { label: loc, value: loc, countryCode: loc };
          }) || [],
          languagePositives: campaign.criteria?.languages?.map(lang => {
            const foundLanguage = findLanguageByValue(lang);
            return foundLanguage ? {
              label: foundLanguage.languageCode + " - " + foundLanguage.label,
              value: foundLanguage.value,
              languageCode: foundLanguage.languageCode
            } : { label: lang, value: lang, languageCode: lang };
          }) || [],
          languageNegatives: []
        }],
        product: campaign.name.split("|")[0] + "|" + campaign.name.split("|")[1],
        appsflyer: campaign.name.split("|")[10] == "AF",
      },
      budgetBidding: {
        budgetBiddingList: [{
          id: Date.now().toString(),
          budget: (Number(campaign.campaignBudget.amountMicros) / 1000000).toString(),
          bidding: (Number(campaign.targetCpaMicros) / 1000000).toString(),
          performanceGoal: 'install',
          installVolumeTracking: 'google_play',
          userTarget: 'all_users',
          currencyCode: currencyCode
        }]
      },
      creative: {
        creativeList: campaign.adGroups?.map(adGroup => {
          const headlines = adGroup.ad?.headlines || [];
          const descriptions = adGroup.ad?.descriptions || [];

          // Ensure headlines has at least 5 elements
          const paddedHeadlines = [...headlines];
          while (paddedHeadlines.length < 5) {
            paddedHeadlines.push("");
          }

          // Ensure descriptions has at least 5 elements
          const paddedDescriptions = [...descriptions];
          while (paddedDescriptions.length < 5) {
            paddedDescriptions.push("");
          }

          return {
            id: adGroup.id,
            adGroupName: adGroup.adGroupName,
            headlines: paddedHeadlines,
            descriptions: paddedDescriptions,
            images: adGroup.ad?.images?.map(img => ({ resource_name: img, url: null })) || [],
            videos: adGroup.ad?.youtubeVideos?.map(video => ({ resource_name: video, youtube_video_id: null, youtube_video_title: null })) || [],
            enabled: { [adGroup.id]: true }
          };
        }) || []
      }
    };

    // Save to localStorage via keys provider
    setKeys((prev) => ({
      ...prev,
      creator: clonedData
    }));

    // Navigate to campaign creator
    setTimeout(() => {
      router.push(`/gg/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`);
    }, 100);
  };
  const handleViewAdGroups = (campaign: GoogleCampaignData) => {
    // Use callback to select campaign and change tab to ad groups
    onCampaignSelectAndViewAdGroups(campaign.id);
  };
  const handleEdit = (campaign: GoogleCampaignData) => {
    onEditCampaign(campaign);
  };
  const handleAppeals = (campaign: GoogleCampaignData) => {
    console.log("handleAppeals");
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", page.toString());
    url.searchParams.set("search", search);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("country", country);
    url.searchParams.set("gameId", gameId);
    url.searchParams.set("workspaceCode", workspaceCode);
    url.searchParams.set("visible", selectedColumns.join(","));
    url.searchParams.set("limit", limit.toString());
    url.searchParams.set("sortBy", sortBy);
    url.searchParams.set("sortOrder", sortOrder);
    // url.searchParams.set("campaignIds", selectedCampaignIds.join(","));
    window.history.pushState({}, "", url.toString());
  }, [country, gameId, page, search, from, to, workspaceCode, limit, userInfo, selectedColumns, selectedCampaignIds, sortBy, sortOrder]);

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

  // Calculate total table width based on visible columns
  const totalTableWidth =
    columnWidths.checkbox +
    columnWidths.campaign +
    columnWidths.actions +
    columnWidths.eligibility +
    columnWidths.budget +
    columnWidths.bidding +
    columnWidths.installs +
    columnWidths.spend +
    columnWidths.cpi +
    columnWidths.ctr +
    columnWidths.cpm +
    (selectedColumns.includes("impressions") ? columnWidths.impressions : 0) +
    (selectedColumns.includes("clicks") ? columnWidths.clicks : 0) +
    columnWidths.lastUpdated;

  // Sort campaigns
  const sortedCampaigns = [...campaigns].sort((a, b) => {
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

    if (sortBy === "budget") {
      aValue = Number(a.campaignBudget.amountMicros) / 1000000;
      bValue = Number(b.campaignBudget.amountMicros) / 1000000;
    } else if (sortBy === "bidding") {
      aValue = Number(a.targetCpaMicros) / 1000000;
      bValue = Number(b.targetCpaMicros) / 1000000;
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
    <>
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
                        checked={selectedCampaignIds.length == campaigns.length && campaigns.length > 0}
                        onCheckedChange={(checked) => handleCheckboxChange("all", Boolean(checked))}
                      /></div>
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.campaign}px`, position: 'relative' }}>
                    <div>
                      {totalRecords > 1 ? `Campaigns (${totalRecords})` : "Campaign"}</div>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors"
                      onMouseDown={(e) => handleResizeStart(e, 'campaign')}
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
                  <TableHead className="py-1" style={{ width: `${columnWidths.budget}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("budget")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Budget
                      {sortBy === "budget" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'budget')}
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
                {(isLoadingCampaign && campaigns.length == 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && campaigns.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {sortedCampaigns.map((campaign, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div className="w-[20px] text-center">
                        <Checkbox
                          checked={selectedCampaignIds.includes(campaign.id)}
                          onCheckedChange={(checked) =>
                            handleCheckboxChange(campaign.id, Boolean(checked))
                          }
                        /></div>
                    </TableCell>
                    <TableCell
                      className="text-primaryX text-base cursor-pointer"
                      onMouseDown={(e) => {
                        e.currentTarget.dataset.mouseDown = 'true';
                        e.currentTarget.dataset.startX = e.clientX.toString();
                        e.currentTarget.dataset.startY = e.clientY.toString();
                      }}
                      onMouseUp={(e) => {
                        const isMouseDown = e.currentTarget.dataset.mouseDown === 'true';
                        const startX = parseInt(e.currentTarget.dataset.startX || '0');
                        const startY = parseInt(e.currentTarget.dataset.startY || '0');
                        const deltaX = Math.abs(e.clientX - startX);
                        const deltaY = Math.abs(e.clientY - startY);

                        // Chỉ gọi handleViewAdGroups nếu không có drag (di chuyển ít hơn 5px)
                        if (isMouseDown && deltaX < 5 && deltaY < 5) {
                          handleViewAdGroups(campaign);
                        }

                        e.currentTarget.dataset.mouseDown = 'false';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.dataset.mouseDown = 'false';
                      }}
                    >
                      <div className="flex items-center space-x-2">
                        <CircleIcon
                          className={"text-" + (campaign.status == "PAUSED" ? "yellow" : (campaign.status == "ENABLED") ? "green" : "gray") + "-500 w-2 h-2 fill-current"}
                          style={{ width: '0.5rem', height: '0.5rem' }}
                        />
                        <span>{campaign.name.split("|")[9] !== "" && getUnicodeFlagIcon(campaign.name.split("|")[9].toUpperCase())}</span>
                        <span>{campaign.name}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Start date: {formatDateTime(campaign.startTime, true)}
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
                            <DropdownMenuItem onClick={() => handleEdit(campaign)}>
                              <EditIcon />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleClone(campaign)}>
                              <CopyIcon />
                              <span>Duplicate</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleAppeals(campaign)} disabled={true}>
                              <FileTextIcon />
                              <span>Appeals</span>
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="text-xs text-muted-foreground cursor-help">
                            {formatGoogleStatus(campaign.primaryStatus)}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{formatGoogleStatus(campaign.primaryStatusReasons)}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>{Number(campaign.campaignBudget.amountMicros) > 0 && <Budget budget={formatCurrencyUSD(Number(campaign.campaignBudget.amountMicros) / 1000000, true, "en-US", currencyCode)} />}</TableCell>
                    <TableCell>{Number(campaign.targetCpaMicros) > 0 && <Budget budget={formatCurrencyUSD(Number(campaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode)} />}</TableCell>
                    <TableCell>{formatNumberWithThousandSeparator(campaign.metrics?.installs ?? 0)}</TableCell>
                    <TableCell>{(Number(campaign.metrics?.spend ?? 0) > 0) && formatCurrencyUSD(Number(campaign.metrics?.spend ?? 0))}</TableCell>
                    <TableCell>{(Number(campaign.metrics?.cpi ?? 0) > 0) && formatCurrencyUSD(Number(campaign.metrics?.cpi ?? 0), true, "en-US", currencyCode)}</TableCell>
                    <TableCell>{(Number(campaign.metrics?.ctr ?? 0) > 0) && (Number(campaign.metrics?.ctr ?? 0)).toFixed(2)}</TableCell>
                    <TableCell>{(Number(campaign.metrics?.cpm ?? 0) > 0) && formatCurrencyUSD(Number(campaign.metrics?.cpm ?? 0), true, "en-US", currencyCode)}</TableCell>
                    {selectedColumns.includes("impressions") && <TableCell>{formatNumberWithThousandSeparator(campaign.metrics?.impressions ?? 0)}</TableCell>}
                    {selectedColumns.includes("clicks") && <TableCell>{formatNumberWithThousandSeparator(campaign.metrics?.clicks ?? 0)}</TableCell>}
                    <TableCell>{campaign.lastUpdated?.split(" ")[0] ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          <div className="flex justify-end mt-2">
            <div className="items-between flex w-full gap-8 lg:w-fit">
              <div className="hidden items-center gap-2 lg:flex">
                <Label htmlFor="rows-per-page" className="text-sm font-medium">
                  Rows per page
                </Label>
                <Select
                  value={limit.toString()}
                  onValueChange={(value) => handleLimit(Number(value))}
                >
                  <SelectTrigger className="w-20" id="rows-per-page">
                    <SelectValue placeholder={10} />
                  </SelectTrigger>
                  <SelectContent side="top">
                    {[10, 20, 30, 40, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-fit items-center justify-center text-sm font-medium">
                Page {page} of {totalPages}
              </div>
              <div className="ml-auto flex items-center gap-2 lg:ml-0">
                <Button
                  variant="outline"
                  className="hidden h-8 w-8 p-0 lg:flex"
                  onClick={(e) => handlePage(e, 1)}
                  disabled={page == 1}
                >
                  <span className="sr-only">Go to first page</span>
                  <ChevronsLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={(e) => handlePage(e, page - 1)}
                  disabled={page == 1}
                >
                  <span className="sr-only">Go to previous page</span>
                  <ChevronLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  className="size-8"
                  size="icon"
                  onClick={(e) => handlePage(e, page + 1)}
                  disabled={totalPages == page}
                >
                  <span className="sr-only">Go to next page</span>
                  <ChevronRightIcon />
                </Button>
                <Button
                  variant="outline"
                  className="hidden size-8 lg:flex"
                  size="icon"
                  onClick={(e) => handlePage(e, totalPages)}
                  disabled={totalPages == page}
                >
                  <span className="sr-only">Go to last page</span>
                  <ChevronsRightIcon />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
