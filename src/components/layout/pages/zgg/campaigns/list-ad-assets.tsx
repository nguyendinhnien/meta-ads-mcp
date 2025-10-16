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
import { CircleIcon } from "lucide-react";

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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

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

import { ActionBar } from "./action-bar";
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
  onEditAdAsset: (adAsset: GoogleAdData) => void;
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
    const missingVideos = selectedVideos.filter(resourceName =>
      resourceName.trim().length > 0 && !videoAssetsMap.has(resourceName)
    );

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
  useEffect(() => {
    const allImageResourceNames = adAssets.flatMap(adAsset =>
      adAsset.images?.map((img: any) =>
        typeof img === 'string' ? img : img.resource_name
      ).filter(Boolean) || []
    );

    const allVideoResourceNames = adAssets.flatMap(adAsset =>
      adAsset.youtubeVideos?.map((video: any) =>
        typeof video === 'string' ? video : video.resource_name
      ).filter(Boolean) || []
    );

    if (allImageResourceNames.length > 0) {
      fetchMissingImages(allImageResourceNames);
    }

    if (allVideoResourceNames.length > 0) {
      fetchMissingVideos(allVideoResourceNames);
    }
  }, [adAssets, workspaceCode, adAccountId, getListGGImageAssets, getListGGYoutubeVideoAssets]);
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

  // const defaultColumns = ["status", "dailyBudget", "install"];
  const defaultColumns = ["bidding", "install"];
  const selectedColumns = visible !== "" ? visible.split(",").filter((col) => col !== "") : defaultColumns;

  const limit = parseInt(params.get("limit") ?? "10");
  const userInfo = keys.userInfo;

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);

  const handleClone = (campaignCode: string) => {
    console.log("handleClone");
  };
  const handleEdit = (adAsset: GoogleAdData) => {
    onEditAdAsset(adAsset);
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

  return (
    <>
      {/* <ActionBar
        defaultColumns={defaultColumns}
        totalRecords={totalRecords}
        // handleUpdateBulkEdit={handleUpdateBulkEdit}
        // openBulkSection={openBulkSection}
        // setOpenBulkSection={setOpenBulkSection}
        // showConfirmTurn={showConfirmTurn}
        // setShowConfirmTurn={setShowConfirmTurn}
        selectedAdAssetIds={selectedAdAssetIds}
        refreshCampaignList={fetchAdAssets}
      /> */}
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}
          <ScrollArea className="w-full rounded-md border pb-2">
            <Table className="table-fixedx">
              <TableHeader>
                <TableRow>
                  <TableHead>Ad Group</TableHead>
                  <TableHead>
                    {/* <div>{totalRecords > 1 ? `Ad Assets (${totalRecords})` : "Ad Asset"}</div> */}
                    Assets
                  </TableHead>
                  <TableHead></TableHead>
                  <TableHead>Eligibility</TableHead>
                  <TableHead>Type</TableHead>
                  {selectedColumns.includes("bidding") && <TableHead className="py-1">Bidding</TableHead>}
                  {selectedColumns.includes("install") && <TableHead><div className="flex flex-nowrap"><a href="#">Installs</a> {/* <ChevronDownIcon /> */}</div></TableHead>}
                  <TableHead>Impression</TableHead>
                  <TableHead>Spend</TableHead>
                  <TableHead>CPI</TableHead>
                  <TableHead>CTR</TableHead>
                  <TableHead>CPM</TableHead>
                  <TableHead>Click</TableHead>
                  <TableHead>Last updated</TableHead>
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
                  // Group all content items by campaign and ad group for rowSpan calculation
                  const campaignAdGroupGroups: { [key: string]: { campaign: GoogleCampaignData | undefined, adGroup: GoogleAdGroupData | undefined, contentItems: any[] } } = {};

                  adAssets.forEach((adAsset, index) => {
                    const allContentItems = [
                      ...(adAsset.headlines || []).map((item: any, itemIndex: number) => ({
                        content: item,
                        type: 'Headline',
                        key: `headline-${index}-${itemIndex}`,
                        adAsset: adAsset
                      })),
                      ...(adAsset.descriptions || []).map((item: any, itemIndex: number) => ({
                        content: item,
                        type: 'Description',
                        key: `description-${index}-${itemIndex}`,
                        adAsset: adAsset
                      })),
                      ...(adAsset.images || []).map((item: any, itemIndex: number) => ({
                        content: item,
                        type: 'Image',
                        key: `image-${index}-${itemIndex}`,
                        adAsset: adAsset
                      })),
                      ...(adAsset.youtubeVideos || []).map((item: any, itemIndex: number) => ({
                        content: item,
                        type: 'Video',
                        key: `video-${index}-${itemIndex}`,
                        adAsset: adAsset
                      }))
                    ];

                    const parentAdGroup = findParentAdGroup(adAsset.id);
                    const parentCampaign = parentAdGroup ? findParentCampaign(parentAdGroup.id) : undefined;
                    const campaignId = parentCampaign?.id || 'unknown';
                    const adGroupId = parentAdGroup?.id || 'unknown';

                    // Create unique key for campaign + ad group combination
                    const groupKey = `${campaignId}-${adGroupId}`;

                    if (!campaignAdGroupGroups[groupKey]) {
                      campaignAdGroupGroups[groupKey] = {
                        campaign: parentCampaign,
                        adGroup: parentAdGroup,
                        contentItems: []
                      };
                    }
                    campaignAdGroupGroups[groupKey].contentItems.push(...allContentItems);
                  });

                  // Group by campaign to create campaign header rows
                  const campaignGroups: { [campaignId: string]: { campaign: GoogleCampaignData | undefined, adGroups: any[] } } = {};
                  Object.values(campaignAdGroupGroups).forEach(group => {
                    const campaignId = group.campaign?.id || 'unknown';
                    if (!campaignGroups[campaignId]) {
                      campaignGroups[campaignId] = {
                        campaign: group.campaign,
                        adGroups: []
                      };
                    }
                    campaignGroups[campaignId].adGroups.push(group);
                  });

                  // Create rows: campaign headers + content items
                  const allRows: any[] = [];

                  Object.values(campaignGroups).forEach(campaignGroup => {
                    const campaignId = campaignGroup.campaign?.id || 'unknown';
                    const totalItemsInCampaign = campaignGroup.adGroups.reduce((sum, adGroup) => sum + adGroup.contentItems.length, 0);

                    // Add campaign header row
                    allRows.push({
                      type: 'campaign-header',
                      campaign: campaignGroup.campaign,
                      campaignId,
                      totalItems: totalItemsInCampaign,
                      key: `campaign-${campaignId}`
                    });

                    // Add content items for each ad group
                    campaignGroup.adGroups.forEach(adGroup => {
                      adGroup.contentItems.forEach((item: any) => {
                        allRows.push({
                          ...item,
                          campaign: adGroup.campaign,
                          adGroup: adGroup.adGroup,
                          campaignId: adGroup.campaign?.id || 'unknown',
                          adGroupId: adGroup.adGroup?.id || 'unknown',
                          groupKey: `${adGroup.campaign?.id || 'unknown'}-${adGroup.adGroup?.id || 'unknown'}`,
                          rowType: 'content'
                        });
                      });
                    });
                  });

                  // Calculate total columns dynamically
                  // Fixed columns: Campaign/Ad Group, Assets, Actions, Eligibility, Type, Impression, Spend, CPI, CTR, CPM, Click, Last updated = 12
                  // Conditional columns: Bidding, Install = 2
                  const totalColumns = 12 + (selectedColumns.includes("bidding") ? 1 : 0) + (selectedColumns.includes("install") ? 1 : 0);

                  return allRows.map((row, rowIndex) => {
                    if (row.type === 'campaign-header') {
                      return (
                        <TableRow key={row.key} className="bg-muted/50">
                          <TableCell colSpan={totalColumns} className="text-center font-semibold py-4">
                            {row.campaign?.name || 'N/A'}
                          </TableCell>
                        </TableRow>
                      );
                    }

                    // Content row logic
                    const isFirstItemInGroup = rowIndex === 0 ||
                      allRows[rowIndex - 1].type === 'campaign-header' ||
                      (allRows[rowIndex - 1].rowType === 'content' && allRows[rowIndex - 1].groupKey !== row.groupKey);

                    const groupItemCount = allRows.filter(item =>
                      item.rowType === 'content' && item.groupKey === row.groupKey
                    ).length;

                    return (
                      <TableRow key={row.key}>
                        {(
                          <>
                            {isFirstItemInGroup ? (
                              <TableCell rowSpan={groupItemCount} className="align-top">
                                <div className="text-left">
                                  <div className="text-sm bold text-muted-foreground">
                                    {row.adGroup?.adGroupName || 'N/A'}
                                  </div>
                                </div>
                              </TableCell>
                            ) : null}
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                {row.type === 'Image' ? (
                                  (() => {
                                    // Handle both old and new format (based on stepAdCreative.tsx)
                                    const resourceName = typeof row.content === 'string' ? row.content : row.content?.resource_name;
                                    const imageAsset = imageAssetsMap.get(resourceName);
                                    const imageUrl = typeof row.content === 'string' ? null : row.content?.url;

                                    // If URL is not valid, try to fetch from library
                                    const finalImageUrl = isValidUrl(imageUrl) ? imageUrl : (imageAsset?.url || null);

                                    return finalImageUrl ? (
                                      <div className="flex items-center space-x-2">
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <div className="w-16 h-16 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                                <img
                                                  src={finalImageUrl}
                                                  alt={imageAsset?.name || 'Image'}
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
                                                      {imageAsset?.name || resourceName || 'No name'}
                                                    </span>
                                                  </div>
                                                </div>
                                              </div>
                                            </TooltipTrigger>
                                            <TooltipContent side="top" className="max-w-xs bg-white">
                                              <div className="text-center">
                                                <img
                                                  src={finalImageUrl}
                                                  alt={`Preview ${imageAsset?.name || 'Image'}`}
                                                  className="max-w-[500px] max-h-[500px] object-cover rounded border"
                                                />
                                              </div>
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                        <span className="text-sm text-muted-foreground">
                                          {imageAsset?.name || resourceName}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-sm text-muted-foreground">
                                        {imageAsset?.name || resourceName || 'No image URL'}
                                      </span>
                                    );
                                  })()
                                ) : row.type === 'Video' ? (
                                  (() => {
                                    // Handle both old and new format (based on drawerCreative.tsx)
                                    const resourceName = typeof row.content === 'string' ? row.content : row.content?.resource_name;
                                    const videoAsset = videoAssetsMap.get(resourceName);
                                    const youtubeVideoId = videoAsset?.youtube_video_id || (typeof row.content === 'object' ? row.content?.youtube_video_id : null);

                                    return youtubeVideoId ? (
                                      <div className="flex items-center space-x-2">
                                        <div
                                          className="relative w-16 h-16 rounded border overflow-hidden cursor-pointer group"
                                          onClick={() => openYouTubeVideo(youtubeVideoId)}
                                        >
                                          <img
                                            src={`https://img.youtube.com/vi/${youtubeVideoId}/mqdefault.jpg`}
                                            alt={videoAsset?.youtube_video_title || 'Video'}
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
                                          {(videoAsset?.youtube_video_title || resourceName).substr(0, 80)}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-sm text-muted-foreground">
                                        {videoAsset?.youtube_video_title || resourceName || 'No video ID'}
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
                                    <DropdownMenuItem onClick={() => handleEdit(row.adAsset)}>
                                      <EditIcon />
                                      <span>Edit</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuGroup>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                            <TableCell>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="text-xs text-muted-foreground cursor-help">
                                    {formatGoogleStatus(row.adAsset.primaryStatus)}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{formatGoogleStatus(row.adAsset.primaryStatusReasons)}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getTypeBadgeColor(row.type)}`}>
                                {row.type}
                              </span>
                            </TableCell>
                            {selectedColumns.includes("bidding") && <TableCell>{(() => {
                              return row.campaign && Number(row.campaign.targetCpaMicros) > 0 ?
                                <Budget budget={formatCurrencyUSD(Number(row.campaign.targetCpaMicros) / 1000000, true, "en-US", currencyCode)} /> :
                                null;
                            })()}</TableCell>}
                            {selectedColumns.includes("install") && <TableCell>{formatNumberWithThousandSeparator(row.adAsset.metrics?.conversions ?? 0)}</TableCell>}
                            <TableCell>{formatNumberWithThousandSeparator(row.adAsset.metrics?.impressions ?? 0)}</TableCell>
                            <TableCell>{(row.adAsset.metrics?.cost ?? 0 > 0) && formatCurrencyUSD(row.adAsset.metrics?.cost ?? 0)}</TableCell>
                            <TableCell>{row.adAsset.metrics?.costPerConversion ?? 0}</TableCell>
                            <TableCell>{formatNumberWithThousandSeparator(row.adAsset.metrics?.ctr ?? 0)}</TableCell>
                            <TableCell>
                              {(row.adAsset.metrics?.impressions ?? 0 > 0) && formatNumberWithThousandSeparator(row.adAsset.metrics?.cost ?? 0 / (row.adAsset.metrics?.impressions ?? 0))}
                            </TableCell>
                            <TableCell>{formatNumberWithThousandSeparator(row.adAsset.metrics?.clicks ?? 0)}</TableCell>
                            <TableCell>{row.adAsset.lastUpdated}</TableCell>
                          </>
                        )}
                        {/* <TableCell className="max-w-md">
                        <div className="truncate">
                          {typeof contentItem.content === 'string'
                            ? contentItem.content
                            : contentItem.content?.text || contentItem.content?.url || JSON.stringify(contentItem.content)
                          }
                        </div>
                      </TableCell> */}
                      </TableRow>
                    );
                  });
                })()}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          {/* <div className="flex justify-end mt-2">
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
          </div> */}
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
    </>
  );
};
