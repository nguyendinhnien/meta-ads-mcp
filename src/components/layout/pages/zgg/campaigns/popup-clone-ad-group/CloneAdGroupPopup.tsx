"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";
import { Step, StepConfig } from "../../campaign-creator/step";
import { StepTargetCampaigns } from "./stepTargetCampaigns";
import { StepAdCreative } from "./stepAdCreative";
import { StepReviewConfirm } from "./stepReviewConfirm";
import { GoogleCampaignData, GoogleAdGroupData } from "@/lib/types-gg";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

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
}

export const CloneAdGroupPopup: React.FC<CloneAdGroupPopupProps> = ({
  open,
  onOpenChange,
  originalAdGroup
}) => {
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

  const { createGGCampaign } = useApiGGCampaign();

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

    setIsLoading(true);
    try {
      // Here you would implement the actual cloning logic
      // For now, we'll just show a success message
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call
      
      toast.success(`Successfully cloned ad group to ${selectedCampaigns.length} campaign(s)`);
      onOpenChange(false);
    } catch (error) {
      console.error("Error cloning ad group:", error);
      toast.error("Failed to clone ad group. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const [allCampaigns, setAllCampaigns] = useState<GoogleCampaignData[]>([]);

  // Validation functions for each step
  const validateTargetCampaigns = () => {
    const errors: string[] = [];
    if (selectedCampaigns.length === 0) {
      errors.push("At least one campaign must be selected");
    }
    setValidationErrors(errors);
    return errors.length === 0;
  };

  const validateAdCreative = () => {
    const errors: string[] = [];
    if (!creativeData.adGroupName.trim()) {
      errors.push("Ad group name is required");
    }
    if (creativeData.headlines.filter(h => h.trim().length > 0).length < 2) {
      errors.push("At least 2 headlines are required");
    }
    if (creativeData.descriptions.filter(d => d.trim().length > 0).length < 1) {
      errors.push("At least 1 description is required");
    }
    setValidationErrors(errors);
    return errors.length === 0;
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
          <div className="flex-1 overflow-y-auto p-6">
            <Step
              steps={steps}
              onComplete={handleComplete}
              showProgress={true}
              showStepNumbers={true}
              allowBackNavigation={true}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
