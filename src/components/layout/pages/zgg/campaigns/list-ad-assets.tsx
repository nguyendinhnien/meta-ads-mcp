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
import { EditIcon, ChevronDownIcon } from "lucide-react";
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
      <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="light:bg-white relative w-full rounded-xl p-3 shadow-md">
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
                  <TableHead className="py-1">Bidding</TableHead>
                  <TableHead>Installs</TableHead>
                  <TableHead>Spend</TableHead>
                  <TableHead>CPI</TableHead>
                  <TableHead>CTR</TableHead>
                  <TableHead>CPM</TableHead>
                  {selectedColumns.includes("impressions") && <TableHead>Impressions</TableHead>}
                  {selectedColumns.includes("reach") && <TableHead>Reach</TableHead>}
                  {selectedColumns.includes("clicks") && <TableHead>Clicks</TableHead>}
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
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "HEADLINE").map((asset: any, itemIndex: number) => ({
                        content: asset.asset?.text || asset.asset,
                        type: 'Headline',
                        key: `headline-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "DESCRIPTION").map((asset: any, itemIndex: number) => ({
                        content: asset.asset?.text || asset.asset,
                        type: 'Description',
                        key: `description-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "IMAGE").map((asset: any, itemIndex: number) => ({
                        content: asset.asset,
                        type: 'Image',
                        key: `image-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
                      })),
                      ...(adAsset.assets || []).filter((asset: any) => asset.type === "YOUTUBE_VIDEO").map((asset: any, itemIndex: number) => ({
                        content: asset.asset,
                        type: 'Video',
                        key: `video-${index}-${itemIndex}`,
                        adAsset: adAsset,
                        metrics: asset.metrics,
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

                  // Dynamic columns calculation
                  const totalColumns = 12 + (selectedColumns.includes("impressions") ? 1 : 0) + (selectedColumns.includes("clicks") ? 1 : 0) + (selectedColumns.includes("reach") ? 1 : 0);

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
                                    // Handle new format with GoogleAdAssetData
                                    const imageAsset = row.content;
                                    const imageUrl = imageAsset?.imageUrl;

                                    // If URL is not valid, try to fetch from library
                                    const finalImageUrl = isValidUrl(imageUrl) ? imageUrl : null;

                                    return finalImageUrl ? (
                                      <div className="flex items-center space-x-2">
                                        <TooltipProvider>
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
                                        </TooltipProvider>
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
                            {selectedColumns.includes("reach") && <TableCell></TableCell>}
                            {selectedColumns.includes("clicks") && <TableCell>{formatNumberWithThousandSeparator(row.metrics?.clicks ?? 0)}</TableCell>}
                            <TableCell>{row.adAsset.lastUpdated}</TableCell>
                          </>
                        )}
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
    </>
  );
};
