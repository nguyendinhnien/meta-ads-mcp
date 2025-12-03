"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Step, StepConfig } from "../../campaign-creator/step";
import { StepTargetCampaigns } from "./stepTargetCampaigns";
import { StepAdCreative } from "./stepAdCreative";
import { StepReviewConfirm } from "./stepReviewConfirm";
import { GoogleCampaignData, GoogleAdGroupData, GoogleStatus, GoogleQueueData } from "@/lib/types-gg";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useJobMonitor } from "@/components/layout/pages/zgg/queue/toast-job-process";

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

interface CloneAdGroupPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalAdGroup: GoogleAdGroupData;
  originalCampaign: GoogleCampaignData | undefined;
}

export const CloneAdGroupPopup: React.FC<CloneAdGroupPopupProps> = ({
  open,
  onOpenChange,
  originalAdGroup,
  originalCampaign,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";
  const adAccountId = searchParams.get("adAccountId") ?? "";

  const [selectedCampaigns, setSelectedCampaigns] = useState<SelectedCampaign[]>([]);
  const [creativeData, setCreativeData] = useState<CreativeData>({
    id: originalAdGroup.id,
    adGroupName: originalAdGroup.adGroupName + " (Copy)",
    headlines: originalAdGroup.ad?.headlines || [],
    descriptions: originalAdGroup.ad?.descriptions || [],
    images: originalAdGroup.ad?.images?.map(img => ({
      resource_name: img,
      url: null
    })) || [],
    videos: originalAdGroup.ad?.youtubeVideos?.map(video => ({
      resource_name: video,
      youtube_video_id: null,
      youtube_video_title: null
    })) || []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  // State for confirmation dialog
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { updateGGCampaign } = useApiGGCampaign();
  const { getListGGYoutubeVideoAssets } = useApiGGAsset();
  const { startMonitoring } = useJobMonitor();
  // Reset state when popup opens/closes
  useEffect(() => {
    if (open) {
      setSelectedCampaigns([]);
      setCreativeData({
        id: originalAdGroup.id,
        adGroupName: originalAdGroup.adGroupName + " (Copy)",
        headlines: originalAdGroup.ad?.headlines || [],
        descriptions: originalAdGroup.ad?.descriptions || [],
        images: originalAdGroup.ad?.images?.map(img => ({
          resource_name: img,
          url: null
        })) || [],
        videos: originalAdGroup.ad?.youtubeVideos?.map(video => ({
          resource_name: video,
          youtube_video_id: null,
          youtube_video_title: null
        })) || []
      });
      setValidationErrors([]);
    }
  }, [open, originalAdGroup]);

  const handleCampaignToggle = (campaignId: string, selected: boolean, campaignData?: GoogleCampaignData) => {
    if (selected && campaignData) {
      // Add campaign with ad group names
      const adGroupNames = campaignData.adGroups?.map(adGroup => adGroup.adGroupName) || [];
      const newCampaign: SelectedCampaign = {
        id: campaignData.id,
        name: campaignData.name,
        adGroupNames: adGroupNames
      };
      setSelectedCampaigns(prev => [...prev, newCampaign]);
    } else {
      // Remove campaign
      setSelectedCampaigns(prev => prev.filter(campaign => campaign.id !== campaignId));
    }
  };

  const handleCampaignsUpdate = (campaigns: GoogleCampaignData[]) => {
    setAllCampaigns(campaigns);
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      const campaignsWithAdGroups = allCampaigns.map(campaign => ({
        id: campaign.id,
        name: campaign.name,
        adGroupNames: campaign.adGroups?.map(adGroup => adGroup.adGroupName) || []
      }));
      setSelectedCampaigns(campaignsWithAdGroups);
    } else {
      setSelectedCampaigns([]);
    }
  };

  const handleCreativeUpdate = (creative: CreativeData) => {
    setCreativeData(creative);
  };

  const handleComplete = async (completedSteps: StepConfig[]) => {
    if (selectedCampaigns.length === 0) {
      toast.error("Please select at least one campaign");
      return;
    }

    // Show confirmation dialog first
    setShowConfirmDialog(true);
  };

  const handleConfirmClone = async () => {
    setIsLoading(true);
    try {
      // Prepare the new ad group data
      const newAdGroup: GoogleAdGroupData | any = {
        id: "-1", // Temporary ID for new ad group
        adGroupName: creativeData.adGroupName,
        status: GoogleStatus.PAUSED,
        ad: {
          id: "-1",
          headlines: creativeData.headlines.filter(h => h.trim().length > 0),
          descriptions: creativeData.descriptions.filter(d => d.trim().length > 0),
          images: creativeData.images.map(img => img.resource_name),
          youtubeVideos: creativeData.videos.map(video => video.resource_name),
        },
      };

      // Prepare campaign updates for each selected campaign
      const campaignUpdates: { [key: string]: GoogleCampaignData[] | any[] } = {};

      for (const selectedCampaign of selectedCampaigns) {
        // Find the campaign data from allCampaigns
        const campaignData = allCampaigns.find(campaign => campaign.id === selectedCampaign.id);

        if (campaignData) {
          // Create updated campaign with new ad group
          const updatedCampaign: GoogleCampaignData | any = {
            id: campaignData.id,
            status: campaignData.status,
            adGroups: [
              // ...(campaignData.adGroups || []),
              newAdGroup
            ]
          };
          campaignUpdates[adAccountId] = campaignUpdates[adAccountId] || [];
          campaignUpdates[adAccountId].push(updatedCampaign);
        };
      }

      // Call API to update campaigns
      if (Object.keys(campaignUpdates).length > 0) {
        const responseData = await updateGGCampaign(workspaceCode, adAccountId, campaignUpdates);

        // Start monitoring the job
        if (responseData?.job_id) {
          console.log('[Clone Ad Group] Starting job monitoring for job_id:', responseData.job_id);
          startMonitoring(responseData.job_id, workspaceCode, adAccountId, {
            onComplete: (job: GoogleQueueData) => {
              toast.success(`Successfully cloned ad group "${creativeData.adGroupName}" to ${selectedCampaigns.length} campaign(s)`);
            },
            onFailed: (job: GoogleQueueData) => {
              toast.error("Failed to clone ad group. Please check the queue for details.");
            }
          });
        } else {
          toast.success(`Successfully cloned ad group "${creativeData.adGroupName}" to ${selectedCampaigns.length} campaign(s)`);
        }
        // setTimeout(() => {
        //   router.push(
        //     `/gg/queue/?workspaceCode=${workspaceCode}&action=update&adAccountId=${adAccountId}`,
        //   );
        // }, 500);
        onOpenChange(false);
      } else {
        throw new Error("No valid campaigns found to update");
      }
    } catch (error) {
      console.error("Error cloning ad group:", error);
      toast.error("Failed to clone ad group. Please try again.");
    } finally {
      setIsLoading(false);
      setShowConfirmDialog(false);
    }
  };

  const [allCampaigns, setAllCampaigns] = useState<GoogleCampaignData[]>([]);

  // Helper function to validate YouTube videos
  const validateYouTubeVideos = async (creativeData: CreativeData): Promise<{ isValid: boolean; invalidVideos: string[] }> => {
    const invalidVideos: string[] = [];

    if (!creativeData.videos || creativeData.videos.length === 0) {
      return { isValid: true, invalidVideos: [] };
    }

    // Collect all video resource names from creative data
    const allVideoResourceNames: string[] = creativeData.videos
      .filter(video => video.resource_name && video.resource_name.trim() !== "")
      .map(video => video.resource_name.trim());

    if (allVideoResourceNames.length === 0) {
      return { isValid: true, invalidVideos: [] };
    }

    // Extract IDs from resource names (split by '/' and get last element)
    const videoAssetIds = allVideoResourceNames.map(resourceName => {
      const parts = resourceName.split('/');
      return parts[parts.length - 1];
    }).filter(id => id && id.trim().length > 0);

    if (videoAssetIds.length === 0) {
      return { isValid: true, invalidVideos: [] };
    }

    // Fetch video assets to get YouTube video IDs
    const videoAssetsMap = new Map<string, { videoId: string, videoTitle: string }>();

    try {
      const response = await getListGGYoutubeVideoAssets({
        workspaceCode,
        adAccountId,
        page: 1,
        search: "",
        limit: videoAssetIds.length,
        inIds: videoAssetIds,
      });

      if (response.videos && response.videos.length > 0) {
        response.videos.forEach((video: any) => {
          if (video.resource_name) {
            videoAssetsMap.set(video.resource_name, {
              videoId: video.youtube_video_id,
              videoTitle: video.youtube_video_title
            });
          }
        });
      }
    } catch (error) {
      console.error("Error fetching video assets:", error);
      return { isValid: false, invalidVideos: ["Failed to fetch video assets"] };
    }

    // Check each YouTube video ID
    for (const resourceName of allVideoResourceNames) {
      const videoAsset = videoAssetsMap.get(resourceName);
      if (!videoAsset || !videoAsset.videoId) {
        invalidVideos.push(resourceName);
        continue;
      }

      try {
        const response = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoAsset.videoId}&format=json`);
        if (!response.ok) {
          invalidVideos.push(videoAsset.videoId);
        }
      } catch (error) {
        console.error(`Error checking video ${videoAsset.videoId}:`, error);
        invalidVideos.push(videoAsset.videoId);
      }
    }

    return { isValid: invalidVideos.length === 0, invalidVideos };
  };

  // Validation functions for each step
  const validateTargetCampaigns = () => {
    const errors: string[] = [];
    if (selectedCampaigns.length === 0) {
      errors.push("At least one campaign must be selected");
    }
    // Update state for UI display
    setValidationErrors(errors);
    return { isValid: errors.length === 0, errors };
  };

  const validateAdCreative = async () => {
    const errors: string[] = [];
    if (!creativeData.adGroupName.trim()) {
      errors.push("Ad group name is required");
    } else if ((creativeData.adGroupName?.trim()?.length ?? 0) > 254) {
      errors.push("Ad group name must be less than 254 characters");
    }

    // Check if ad group name matches any existing ad group names in selected campaigns
    const trimmedAdGroupName = creativeData.adGroupName.trim();
    const existingAdGroupNames = new Set<string>();

    selectedCampaigns.forEach(campaign => {
      campaign.adGroupNames.forEach(adGroupName => {
        existingAdGroupNames.add(adGroupName.toLowerCase());
      });
    });

    if (existingAdGroupNames.has(trimmedAdGroupName.toLowerCase())) {
      errors.push("This ad group name already exists in selected campaigns");
    }

    if (creativeData.headlines.filter(h => h.trim().length > 0).length < 2) {
      errors.push("At least 2 headlines are required");
    }
    if (creativeData.descriptions.filter(d => d.trim().length > 0).length < 1) {
      errors.push("At least 1 description is required");
    }

    // Check YouTube videos if videos exist
    if (creativeData.videos && creativeData.videos.length > 0) {
      const videoValidation = await validateYouTubeVideos(creativeData);

      if (!videoValidation.isValid) {
        toast.error(`The following YouTube videos do not exist or are not accessible: ${videoValidation.invalidVideos.join(", ")}`);
        errors.push("Invalid YouTube videos");
      }
    }

    // Update state for UI display
    setValidationErrors(errors);
    return { isValid: errors.length === 0, errors };
  };

  const steps: StepConfig[] = [
    {
      id: "target-campaigns",
      title: "Target Campaigns",
      description: "Select which campaigns to clone this ad group into",
      component: (
        <StepTargetCampaigns
          selectedCampaigns={selectedCampaigns}
          onCampaignToggle={handleCampaignToggle}
          onSelectAll={handleSelectAll}
          onCampaignsUpdate={handleCampaignsUpdate}
          originalCampaign={originalCampaign}
        />
      ),
      validation: validateTargetCampaigns
    },
    {
      id: "ad-creative",
      title: "Ad Creative",
      description: "Adjust the ad group content and creative assets",
      component: (
        <StepAdCreative
          originalAdGroup={creativeData}
          onCreativeUpdate={handleCreativeUpdate}
        />
      ),
      validation: validateAdCreative
    },
    {
      id: "review-confirm",
      title: "Review & Confirm",
      description: "Review all information before completing the clone",
      component: (
        <StepReviewConfirm
          selectedCampaigns={selectedCampaigns}
          creativeData={creativeData}
        />
      )
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mx-auto max-h-[90vh] w-[95vw] overflow-hidden p-0 sm:max-w-9/10">
        <div className="flex flex-col h-[90vh]">
          {/* Header */}
          <div className="p-6 border-b bg-white flex-shrink-0">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle>
                  Clone Ad Group: {originalAdGroup.adGroupName}
                </DialogTitle>
              </div>
            </DialogHeader>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden min-h-0 p-6">
            <div className="h-full overflow-y-auto">
              <Step
                steps={steps}
                onComplete={handleComplete}
                showProgress={true}
                showStepNumbers={true}
                allowBackNavigation={true}
              />
            </div>
          </div>
        </div>
      </DialogContent>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm clone ad group</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to clone the ad group {creativeData.adGroupName} to {selectedCampaigns.length} campaign(s)?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmClone} disabled={isLoading}>
              {isLoading ? "Cloning..." : "Clone Ad Group"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};
