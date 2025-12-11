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

// Function to get badge color based on type
const getTypeBadgeColor = (type: string) => {
  const lowerType = type.toLowerCase();

  switch (lowerType) {
    case 'headline':
      return 'bg-green-100 text-green-800';
    case 'description':
      return 'bg-blue-100 text-blue-800';
    case 'video':
      return 'bg-red-100 text-red-800';
    case 'image':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { Budget } from "@/components/layout/pages/zgg/common/components";
import { SkeletonOverviewLoading } from "@/components/layout/pages/zgg/common/SkeletonOverviewLoading";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { EditIcon, ChevronDownIcon, CircleIcon } from "lucide-react";
import { useRouter } from "next/navigation"; // For Client
import { GoogleAdData, GoogleCampaignData, GoogleAdGroupData } from "@/lib/types-gg";
import { TagConfig } from "@/lib/types";

interface ListAdAssetsProps {
  adAssets: GoogleAdData[];
  adAssetIds: string[];
  totalPages: number;
  totalRecords: number;
  selectedAdAssetIds: string[];
  tags: TagConfig[];
  campaigns: GoogleCampaignData[];
  adGroups: GoogleAdGroupData[];
  isLoading: boolean;
  isError: boolean;
  onCheckboxChange: (adAssetId: string, checked: boolean) => void;
  onRefresh: () => void;
  onEditAdAsset: (adAsset: GoogleAdData, inputId: string) => void;
}

export const ListAdAssets = ({
  adAssets,
  adAssetIds,
  totalPages,
  totalRecords,
  selectedAdAssetIds,
  tags,
  campaigns,
  adGroups,
  isLoading: isLoadingCampaign,
  isError: isErrorCampaign,
  onCheckboxChange: handleCheckboxChange,
  onRefresh: fetchAdAssets,
  onEditAdAsset,
}: ListAdAssetsProps) => {
  const { keys } = useKeys();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  const { getListGGImageAssets, getListGGYoutubeVideoAssets } = useApiGGAsset();
  const [imageAssetsMap, setImageAssetsMap] = useState<Map<string, any>>(new Map());
  const [videoAssetsMap, setVideoAssetsMap] = useState<Map<string, any>>(new Map());
  const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Column widths state
  const [columnWidths, setColumnWidths] = useState<{ [key: string]: number }>({
    assets: 300,
    campaign: 100,
    adGroup: 100,
    actions: 40,
    eligibility: 100,
    type: 80,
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

  const handleSort = (column: string) => {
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
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
  };

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  // Function to check if URL is valid
  const isValidUrl = (url: string | null): boolean => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  // Function to fetch missing images (based on stepAdCreative.tsx logic)
  const fetchMissingImages = async (selectedImages: string[]) => {
    if (!selectedImages.length) return;

    // Find images that don't exist in imageAssetsMap
    console.log(selectedImages);
    const missingImages = selectedImages.filter(resourceName =>
      resourceName.trim().length > 0 && !imageAssetsMap.has(resourceName)
    );

    if (missingImages.length === 0) return;

    // Extract IDs from resource names (split by '/' and get last element)
    const missingIds = missingImages.map(resourceName => {
      const parts = resourceName.split('/');
      return parts[parts.length - 1];
    }).filter(id => id && id.trim().length > 0);

    if (missingIds.length === 0) return;

    try {
      const response = await getListGGImageAssets({
        workspaceCode,
        adAccountId,
        page: 1,
        search: "",
        limit: missingIds.length,
        inIds: missingIds,
      });

      if (response.images && response.images.length > 0) {
        setImageAssetsMap(prevMap => {
          const newImagesMap = new Map(prevMap);
          response.images.forEach((image: any) => {
            if (image.resource_name) {
              newImagesMap.set(image.resource_name, image);
            }
          });
          return newImagesMap;
        });
      }
    } catch (error) {
      console.error("Error fetching missing images:", error);
    }
  };

  // Function to fetch missing videos (based on drawerCreative.tsx logic)
  const fetchMissingVideos = async (selectedVideos: string[]) => {
    if (!selectedVideos.length) return;

    // Find videos that don't exist in videoAssetsMap
    const missingVideos = selectedVideos.filter((video: any) =>
      video.resourceName.trim().length > 0 && !videoAssetsMap.has(video.resourceName)
    ).map((video: any) => video.resourceName);

    if (missingVideos.length === 0) return;

    // Extract IDs from resource names (split by '/' and get last element)
    const missingIds = missingVideos.map(resourceName => {
      const parts = resourceName.split('/');
      return parts[parts.length - 1];
    }).filter(id => id && id.trim().length > 0);

    if (missingIds.length === 0) return;

    try {
      const response = await getListGGYoutubeVideoAssets({
        workspaceCode,
        adAccountId,
        page: 1,
        search: "",
        limit: missingIds.length,
        inIds: missingIds,
      });

      if (response.videos && response.videos.length > 0) {
        setVideoAssetsMap(prevMap => {
          const newVideosMap = new Map(prevMap);
          response.videos.forEach((video: any) => {
            if (video.resource_name) {
              newVideosMap.set(video.resource_name, video);
            }
          });
          return newVideosMap;
        });
      }
    } catch (error) {
      console.error("Error fetching missing videos:", error);
    }
  };

  // Fetch image and video assets when component mounts or adAssets change
  // useEffect(() => {
  //   const allImageResourceNames = adAssets.flatMap(adAsset =>
  //     adAsset.assets?.filter((asset: any) => asset.type === "IMAGE").map((asset: any) =>
  //       asset.asset?.resource_name || asset.asset
  //     ).filter(Boolean) || []
  //   );

  //   const allVideoResourceNames = adAssets.flatMap(adAsset =>
  //     adAsset.assets?.filter((asset: any) => asset.type === "YOUTUBE_VIDEO").map((asset: any) =>
  //       asset.asset?.resource_name || asset.asset
  //     ).filter(Boolean) || []
  //   );

  //   if (allImageResourceNames.length > 0) {
  //     fetchMissingImages(allImageResourceNames);
  //   }

  //   if (allVideoResourceNames.length > 0) {
  //     fetchMissingVideos(allVideoResourceNames);
  //   }
  // }, [adAssets, workspaceCode, adAccountId, getListGGImageAssets, getListGGYoutubeVideoAssets]);
  const gameId = params.get("gameId") ?? "";
  const country = (params.get("country") ?? "").toUpperCase();
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const visible = params.get("visible") ?? "";
  const campaignId = params.get("campaignId") ?? "";
  const adGroupId = params.get("adGroupId") ?? "";

  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : [];

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  const handleClone = (campaignCode: string) => {
    console.log("handleClone");
  };
  const handleEdit = (adAsset: GoogleAdData, inputId: string) => {
    onEditAdAsset(adAsset, inputId);
  };

  // Helper function to find parent ad group for an ad asset
  const findParentAdGroup = (adAssetId: string): GoogleAdGroupData | undefined => {
    return adGroups.find(adGroup => adGroup.ad?.id === adAssetId);
  };

  // Helper function to find parent campaign for an ad group
  const findParentCampaign = (adGroupId: string): GoogleCampaignData | undefined => {
    return campaigns.find(campaign =>
      campaign.adGroups?.some(adGroup => adGroup.id === adGroupId)
    );
  };

  // Video player functions (based on videoLibrary.tsx)
  const openYouTubeVideo = (youtubeVideoId: string) => {
    setSelectedVideoToPlay(youtubeVideoId);
  };

  const closeVideoPlayer = () => {
    setSelectedVideoToPlay(null);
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
    url.searchParams.set("adAssetIds", selectedAdAssetIds.join(","));
    window.history.pushState({}, "", url.toString());
  }, [campaignId, page, search, from, to, workspaceCode, limit, selectedColumns, selectedAdAssetIds]);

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

  // Calculate total table width based on visible columns
  const totalTableWidth =
    columnWidths.assets +
    columnWidths.campaign +
    columnWidths.adGroup +
    columnWidths.actions +
    columnWidths.eligibility +
    columnWidths.type +
    columnWidths.bidding +
    columnWidths.installs +
    columnWidths.spend +
    columnWidths.cpi +
    columnWidths.ctr +
    columnWidths.cpm +
    (selectedColumns.includes("impressions") ? columnWidths.impressions : 0) +
    (selectedColumns.includes("clicks") ? columnWidths.clicks : 0) +
    columnWidths.lastUpdated;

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
                  <TableHead style={{ width: `${columnWidths.assets}px`, position: 'relative' }}>
                    <div className="flex items-center justify-between gap-2 pr-2">
                      <span>Assets</span>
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
                          <SelectItem value="disabled">
                            <div className="flex items-center gap-2">
                              <CircleIcon className="text-gray-500 w-2 h-2 fill-current" style={{ width: '0.5rem', height: '0.5rem' }} />
                              <span>Disabled</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors"
                      onMouseDown={(e) => handleResizeStart(e, 'assets')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.actions}px`, position: 'relative' }}>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors"
                      onMouseDown={(e) => handleResizeStart(e, 'actions')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.campaign}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("campaign")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Campaign
                      {sortBy === "campaign" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'campaign')}
                    />
                  </TableHead>
                  <TableHead style={{ width: `${columnWidths.adGroup}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("adGroup")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Ad Group
                      {sortBy === "adGroup" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'adGroup')}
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
                  <TableHead style={{ width: `${columnWidths.type}px`, position: 'relative' }}>
                    <Button
                      variant="ghost"
                      onClick={() => handleSort("type")}
                      className="h-auto p-0 hover:bg-transparent pr-2"
                    >
                      Type
                      {sortBy === "type" && (
                        <span className="ml-0">{sortOrder === "asc" ? "▲" : "▼"}</span>
                      )}
                    </Button>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-500 transition-colors z-10"
                      onMouseDown={(e) => handleResizeStart(e, 'type')}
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
                {(isLoadingCampaign && adAssets.length == 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="">
                      <SkeletonOverviewLoading />
                    </TableCell>
                  </TableRow>
                )}

                {!isLoadingCampaign && adAssets.length == 0 && (
                  <TableRow>
                    <TableCell colSpan={15} className="p-10">
                      No data found
                    </TableCell>
                  </TableRow>
                )}

                {(() => {
                  // Flatten all assets with their parent info
                  const allContentItems: any[] = [];

                  adAssets.forEach((adAsset, index) => {
                    const parentAdGroup = findParentAdGroup(adAsset.id);
                    const parentCampaign = parentAdGroup ? findParentCampaign(parentAdGroup.id) : undefined;

                    [
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "HEADLINE").map((asset: any, itemIndex: number) => ({
                        content: asset.asset?.text || asset.asset,
                        type: 'Headline',
                        key: `headline-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                        campaign: parentCampaign,
                        adGroup: parentAdGroup,
                        isEnabled: asset.isEnabled,
                        inputId: `headline-${asset.asset?.text || asset.asset}`,
                        assetView: asset,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "DESCRIPTION").map((asset: any, itemIndex: number) => ({
                        content: asset.asset?.text || asset.asset,
                        type: 'Description',
                        key: `description-${index}-${itemIndex}`,
                        adAsset: adAsset
                        ,
                        metrics: asset.metrics,
                        campaign: parentCampaign,
                        adGroup: parentAdGroup,
                        isEnabled: asset.isEnabled,
                        inputId: `description-${asset.asset?.text || asset.asset}`,
                        assetView: asset,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "IMAGE").map((asset: any, itemIndex: number) => ({
                        content: asset.asset,
                        type: 'Image',
                        key: `image-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                        campaign: parentCampaign,
                        adGroup: parentAdGroup,
                        isEnabled: asset.isEnabled,
                        inputId: `image-${itemIndex}`,
                        assetView: asset,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "YOUTUBE_VIDEO").map((asset: any, itemIndex: number) => ({
                        content: asset.asset,
                        type: 'Video',
                        key: `video-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                        campaign: parentCampaign,
                        adGroup: parentAdGroup,
                        isEnabled: asset.isEnabled,
                        inputId: `video-${itemIndex}`,
                        assetView: asset,
                      }))
                    ].forEach(item => allContentItems.push(item));
                  });

                  // Filter content items by status
                  const filteredContentItems = allContentItems.filter((item) => {
                    if (statusFilter === "all") return true;
                    if (statusFilter === "enabled") return item.isEnabled === 1;
                    if (statusFilter === "disabled") return item.isEnabled !== 1;
                    return true;
                  });

                  // Sort content items
                  const sortedItems = [...filteredContentItems].sort((a, b) => {
                    if (!sortBy) return 0;

                    // Handle string sorting
                    if (sortBy === "type") {
                      const aType = a.type || '';
                      const bType = b.type || '';
                      if (sortOrder === "asc") {
                        return aType.localeCompare(bType);
                      } else {
                        return bType.localeCompare(aType);
                      }
                    }

                    if (sortBy === "campaign") {
                      const aCampaign = a.campaign?.name || '';
                      const bCampaign = b.campaign?.name || '';
                      if (sortOrder === "asc") {
                        return aCampaign.localeCompare(bCampaign);
                      } else {
                        return bCampaign.localeCompare(aCampaign);
                      }
                    }

                    if (sortBy === "adGroup") {
                      const aAdGroup = a.adGroup?.adGroupName || '';
                      const bAdGroup = b.adGroup?.adGroupName || '';
                      if (sortOrder === "asc") {
                        return aAdGroup.localeCompare(bAdGroup);
                      } else {
                        return bAdGroup.localeCompare(aAdGroup);
                      }
                    }

                    if (sortBy === "eligibility") {
                      const aValue = (a.adAsset.primaryStatus ?? "").toLowerCase();
                      const bValue = (b.adAsset.primaryStatus ?? "").toLowerCase();
                      if (sortOrder === "asc") {
                        return aValue.localeCompare(bValue);
                      } else {
                        return bValue.localeCompare(aValue);
                      }
                    }

                    if (sortBy === "lastUpdated") {
                      const aValue = a.adAsset.lastUpdated ?? "";
                      const bValue = b.adAsset.lastUpdated ?? "";
                      if (sortOrder === "asc") {
                        return aValue.localeCompare(bValue);
                      } else {
                        return bValue.localeCompare(aValue);
                      }
                    }

                    // Handle numeric sorting
                    let aValue = 0;
                    let bValue = 0;

                    if (sortBy === "bidding") {
                      aValue = Number(a.campaign?.targetCpaMicros ?? 0) / 1000000;
                      bValue = Number(b.campaign?.targetCpaMicros ?? 0) / 1000000;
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
                  // console.log("sortedItems", sortedItems);

                  return sortedItems.map((row) => {
                    return (
                      <TableRow key={row.key}>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <CircleIcon
                              className={"text-" + (row.isEnabled == 1 ? "green" : "gray") + "-500 w-2 h-2 fill-current mr-2"}
                              style={{ width: '0.5rem', height: '0.5rem' }}
                            />
                            {row.type === 'Image' ? (
                              (() => {
                                // Handle new format with GoogleAdAssetData
                                const imageAsset = row.content;
                                const imageUrl = imageAsset?.imageUrl;

                                // If URL is not valid, try to fetch from library
                                const finalImageUrl = isValidUrl(imageUrl) ? imageUrl : null;

                                return finalImageUrl ? (
                                  <div className="flex items-center space-x-2">
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <div className="w-16 h-16 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                          <img
                                            src={finalImageUrl}
                                            alt={imageAsset?.youtubeVideoTitle || 'Image'}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                              e.currentTarget.style.display = 'none';
                                              e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                            }}
                                          />
                                          <div className="w-full h-full flex items-center justify-center text-center text-xs text-gray-500 hidden">
                                            <div>
                                              <div className="w-4 h-4 mx-auto mb-1">🖼️</div>
                                              <span className="text-[8px] leading-none">
                                                {imageAsset?.youtubeVideoTitle || 'No name'}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent side="top" className="max-w-xs bg-white">
                                        <div className="text-center">
                                          <img
                                            src={finalImageUrl}
                                            alt={`Preview ${imageAsset?.youtubeVideoTitle || 'Image'}`}
                                            className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                          />
                                        </div>
                                      </TooltipContent>
                                    </Tooltip>
                                    <span className="text-sm text-muted-foreground">
                                      {imageAsset?.youtubeVideoTitle || 'Image'}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-sm text-muted-foreground">
                                    {imageAsset?.youtubeVideoTitle || 'No image URL'}
                                  </span>
                                );
                              })()
                            ) : row.type === 'Video' ? (
                              (() => {
                                // Handle new format with GoogleAdAssetData
                                const videoAsset = row.content;
                                const youtubeVideoId = videoAsset?.youtubeVideoId;

                                return youtubeVideoId ? (
                                  <div className="flex items-center space-x-2">
                                    <div
                                      className="relative w-16 h-16 rounded border overflow-hidden cursor-pointer group"
                                      onClick={() => openYouTubeVideo(youtubeVideoId)}
                                    >
                                      <img
                                        src={`https://img.youtube.com/vi/${youtubeVideoId}/mqdefault.jpg`}
                                        alt={videoAsset?.youtubeVideoTitle || 'Video'}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          // Fallback to text if thumbnail fails to load
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                          const fallback = target.nextElementSibling as HTMLElement;
                                          if (fallback) fallback.style.display = 'flex';
                                        }}
                                      />
                                      <div className="w-full h-full flex items-center justify-center text-center text-xs text-gray-500 hidden">
                                        <div>
                                          <div className="w-4 h-4 mx-auto mb-1">📹</div>
                                          <span>Video</span>
                                        </div>
                                      </div>
                                      {/* Play button overlay */}
                                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="w-6 h-6 bg-red-600 rounded-full flex items-center justify-center">
                                          <div className="w-0 h-0 border-l-[6px] border-l-white border-y-[4px] border-y-transparent ml-0.5"></div>
                                        </div>
                                      </div>
                                    </div>
                                    <span className="text-sm text-muted-foreground">
                                      {(videoAsset?.youtubeVideoTitle || 'Video').substr(0, 80)}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-sm text-muted-foreground">
                                    {videoAsset?.youtubeVideoTitle || 'No video ID'}
                                  </span>
                                );
                              })()
                            ) : (
                              typeof row.content === 'string'
                                ? row.content
                                : row.content?.text || row.content?.url || JSON.stringify(row.content)
                            )}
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
                                <DropdownMenuItem onClick={() => handleEdit(row.adAsset, row.inputId)}>
                                  <EditIcon />
                                  <span>Edit</span>
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm truncate overflow-hidden whitespace-nowrap" title={row.campaign?.name || 'N/A'}>
                            {row.campaign?.name || 'N/A'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm truncate overflow-hidden whitespace-nowrap" title={row.adGroup?.adGroupName || 'N/A'}>
                            {row.adGroup?.adGroupName || 'N/A'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="text-xs text-muted-foreground cursor-help">
                                {row.assetView.reviewStatus == "REVIEWED" && formatGoogleStatus(row.assetView.approvalStatus)}
                                {row.assetView.reviewStatus != "REVIEWED" && formatGoogleStatus(row.assetView.reviewStatus)}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{row.assetView.reviewStatus == "REVIEWED" ? formatGoogleStatus(row.assetView.policyTopicEntries) : formatGoogleStatus(row.assetView.reviewStatus)}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getTypeBadgeColor(row.type)}`}>
                            {row.type}
                          </span>
                        </TableCell>
                        <TableCell>{(() => {
                          return row.campaign && Number(row.campaign.targetCpaMicros) > 0 ?
                            <Budget budget={formatCurrencyUSD(Number(row.campaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode)} /> :
                            null;
                        })()}</TableCell>
                        <TableCell>{formatNumberWithThousandSeparator(row.metrics?.installs ?? 0)}</TableCell>
                        <TableCell>{(Number(row.metrics?.spend ?? 0) > 0) && formatCurrencyUSD(Number(row.metrics?.spend ?? 0))}</TableCell>
                        <TableCell>{(Number(row.metrics?.cpi ?? 0) > 0) && formatCurrencyUSD(Number(row.metrics?.cpi ?? 0), true, "en-US", currencyCode)}</TableCell>
                        <TableCell>{(Number(row.metrics?.ctr ?? 0) > 0) && (Number(row.metrics?.ctr ?? 0)).toFixed(2)}</TableCell>
                        <TableCell>{(Number(row.metrics?.cpm ?? 0) > 0) && formatCurrencyUSD(Number(row.metrics?.cpm ?? 0), true, "en-US", currencyCode)}</TableCell>
                        {selectedColumns.includes("impressions") && <TableCell>{formatNumberWithThousandSeparator(row.metrics?.impressions ?? 0)}</TableCell>}
                        {selectedColumns.includes("clicks") && <TableCell>{formatNumberWithThousandSeparator(row.metrics?.clicks ?? 0)}</TableCell>}
                        <TableCell>{row.adAsset.lastUpdated?.split(" ")[0] ?? ""}</TableCell>
                      </TableRow>
                    );
                  });
                })()}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>

      {/* Inline YouTube Video Player */}
      {selectedVideoToPlay && (
        <Dialog open={!!selectedVideoToPlay} onOpenChange={() => closeVideoPlayer()}>
          <DialogContent className="max-w-4xl max-h-[80vh] p-5">
            <DialogHeader>
              <DialogTitle>YouTube Video Player</DialogTitle>
            </DialogHeader>
            <div className="relative">
              {/* YouTube iframe */}
              <div className="aspect-video w-full">
                <iframe
                  src={`https://www.youtube.com/embed/${selectedVideoToPlay}?autoplay=1&rel=0`}
                  title="YouTube video player"
                  frameBorder="2"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </TooltipProvider>
  );
};
