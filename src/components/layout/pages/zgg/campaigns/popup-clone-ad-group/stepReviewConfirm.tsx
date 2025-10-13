"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { ImageIcon } from "lucide-react";
import { formatCurrencyUSD } from "@/lib/utils";
import { GoogleCampaignData } from "@/lib/types-gg";

interface CreativeData {
  id: string;
  adGroupName: string;
  headlines: string[];
  descriptions: string[];
  images: Array<{ resource_name: string; url: string | null }>;
  videos: Array<{ resource_name: string; youtube_video_id: string | null; youtube_video_title: string | null }>;
}

interface SelectedCampaign {
  id: string;
  name: string;
  adGroupNames: string[];
}

interface StepReviewConfirmProps {
  selectedCampaigns: SelectedCampaign[];
  creativeData: CreativeData;
}

export const StepReviewConfirm: React.FC<StepReviewConfirmProps> = ({
  selectedCampaigns,
  creativeData
}) => {
  return (
    <div className="space-y-6">
      {/* Campaign Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-4">
            The following campaigns will receive the new ad group:
          </div>
          
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign Name</TableHead>
                {/* <TableHead>Status</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Current Ad Groups</TableHead> */}
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedCampaigns.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell className="font-medium">
                    {campaign.name}
                  </TableCell>
                  {/* <TableCell>
                    <Badge variant={campaign.status === "ENABLED" ? "default" : "secondary"}>
                      {campaign.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {campaign.country}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {formatCurrencyUSD(campaign.dailyBudget, true, "en-US", campaign.currencyCode)}
                  </TableCell>
                  <TableCell>
                    {campaign.adGroups?.length || 0}
                  </TableCell> */}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Ad Creative */}
      <Card>
        <CardHeader>
          <CardTitle>Ad Creative</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 border rounded-lg bg-muted/50">
            <div className="text-sm font-semibold mb-3">Ad Group: {creativeData.adGroupName}</div>

            {/* Headlines */}
            <div className="mb-4">
              <span className="font-medium text-sm">Headlines ({creativeData.headlines?.length || 0}):</span>
              <div className="mt-2 space-y-2">
                {creativeData.headlines?.map((headline: string, i: number) => (
                  headline !== "" && (
                    <div key={i} className="text-sm text-muted-foreground bg-background p-2 rounded border">
                      {headline}
                    </div>
                  )
                ))}
              </div>
            </div>

            {/* Descriptions */}
            <div className="mb-4">
              <span className="font-medium text-sm">Descriptions ({creativeData.descriptions?.length || 0}):</span>
              <div className="mt-2 space-y-2">
                {creativeData.descriptions?.map((desc: string, i: number) => (
                  desc !== "" && (
                    <div key={i} className="text-sm text-muted-foreground bg-background p-2 rounded border">
                      {desc}
                    </div>
                  )
                ))}
              </div>
            </div>

            {/* Images and Videos */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="font-medium text-sm">Images ({creativeData.images?.length || 0}):</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {creativeData.images?.length > 0 ? (
                    creativeData.images.slice(0, 6).map((imageData: any, imgIndex: number) => {
                      const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                      const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                      return (
                        <TooltipProvider key={imgIndex}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="w-12 h-12 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
                                {imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt={`Image ${imgIndex + 1}`}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                    }}
                                  />
                                ) : null}
                                <div className={`w-full h-full flex items-center justify-center text-center text-[8px] text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                  <div>
                                    <ImageIcon className="w-3 h-3" />
                                    <span className="leading-none">
                                      {resourceName && resourceName.length > 8 ? resourceName.substring(0, 8) + '...' : resourceName || 'No name'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs bg-white">
                              <div className="text-center">
                                {imageUrl && (
                                  <div className="mt-2">
                                    <img
                                      src={imageUrl}
                                      alt={`Preview ${imgIndex + 1}`}
                                      className="max-w-[300px] max-h-[300px] object-cover rounded border"
                                    />
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      );
                    })
                  ) : (
                    <div className="text-sm text-muted-foreground">No images</div>
                  )}
                  {creativeData.images?.length > 6 && (
                    <div className="w-12 h-12 bg-gray-200 rounded border flex items-center justify-center">
                      <span className="text-[8px] font-medium text-gray-600">
                        +{creativeData.images.length - 6}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              <div>
                <span className="font-medium text-sm">Videos ({creativeData.videos?.length || 0}):</span>
                <div className="mt-2 space-y-2">
                  {creativeData.videos?.slice(0, 4).map((video: any, i: number) => {
                    const videoTitle = typeof video === 'string' ? video : video.youtube_video_title;
                    const videoId = typeof video === 'string' ? video : video.youtube_video_id;

                    return (
                      <div key={i} className="text-sm text-muted-foreground bg-background p-2 rounded border truncate">
                        {videoTitle || videoId || 'Unknown video'}
                      </div>
                    );
                  })}
                  {creativeData.videos?.length > 4 && (
                    <div className="text-sm text-muted-foreground">
                      +{creativeData.videos.length - 4} more videos
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground">
        Please review all information before completing the ad group cloning.
      </div>
    </div>
  );
};
