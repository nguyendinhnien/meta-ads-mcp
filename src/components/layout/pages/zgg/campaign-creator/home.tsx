"use client";

import React, { useState, Suspense, useEffect } from "react";
import { Step, StepConfig } from "./step";
import { toast } from "sonner";
import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { useApiGGAsset } from "@/lib/hooks/use-api-gg-asset";
import { GoogleCampaignData, GoogleStatus, GoogleCampaignPlatform } from "@/lib/types-gg";
import { useRouter, useSearchParams } from "next/navigation";
import { CampaignInformation } from "./stepCampaignInformation";
import { BudgetAndBidding } from "./stepBudgetAndBidding";
import { AdCreative } from "./stepAdCreative";
import { ReviewAndConfirm } from "./stepReviewAdConfirm";
import { useKeys } from "@/providers/keys-provider";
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
import { useJobMonitor } from "@/components/layout/pages/zgg/queue/toast-job-process";

export const GGCampaignCreatorSection = () => {
    return (
        <Suspense>
            <MainComponent />
        </Suspense>
    );
};

// Main Campaign Creator Home Component
function MainComponent() {
    const router = useRouter();
    const { keys, setKeys } = useKeys();
    const searchParams = useSearchParams();
    const [params, setParams] = useState(new URLSearchParams(searchParams));
    // Sync state with URL on external changes (e.g., browser back button)
    useEffect(() => {
        setParams(new URLSearchParams(searchParams));
    }, [searchParams]);

    const games = (keys?.games ?? []).map(game => ({ label: game.appName, value: game.appNameID }));

    const workspaceCode = params.get("workspaceCode") ?? "";
    const adAccountId = params.get("adAccountId") ?? "";
    const googleAdAccounts = keys?.googleAdAccounts || [];
    const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
    const currencyCode = googleAdAccount?.currency_code || "USD";

    const [campaignData, setCampaignData] = useState<any>({});
    const [currentStepData, setCurrentStepData] = useState<any>({});
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    // Store enable/disable state for each combination
    const [combinationStates, setCombinationStates] = useState<{ [key: string]: boolean }>({});
    // State for confirmation dialog
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);

    const { createGGCampaign } = useApiGGCampaign();
    const { getListGGYoutubeVideoAssets } = useApiGGAsset();
    const { startMonitoring } = useJobMonitor();
    // Load cloned data from localStorage on mount
    useEffect(() => {
        if (keys.creator && Object.keys(keys.creator).length > 0) {
            setCampaignData(keys.creator);
            // Clear the cloned data from localStorage after loading
            setKeys((prev) => ({
                ...prev,
                creator: {}
            }));
        }
    }, [keys.creator, setKeys]);

    // Helper to generate all combinations
    const getCombinations = () => {
        const criteria = campaignData.campaignInfo?.criteria || [];
        const budgetConfigs = campaignData.budgetBidding?.budgetBiddingList || [];
        const creatives = campaignData.creative?.creativeList || [];
        const combinations = [];
        let rowId = 1;

        // Determine Device based on app type
        const device = /^\d+$/.test(campaignData.campaignInfo?.app) ? "IOS" : "AND";
        // Get AppNameID from app value
        const appNameID = games.find(game => game.label === campaignData.campaignInfo?.game.split("-")[1].trim())?.value;
        // Get start date
        const startDate = campaignData.campaignInfo?.startDate || "";
        // Get custom name
        const customName = campaignData.campaignInfo?.name || "";
        const appsflyer = campaignData.campaignInfo?.appsflyer ? "AF" : "";
        for (let c = 0; c < criteria.length; c++) {
            const countryCode = criteria[c].countryPositives?.[0]?.label.split("-")[0].trim();
            const fullCampaignName = `${campaignData.campaignInfo.product}||${device}|IN|${appNameID}||${startDate}||${countryCode}|${appsflyer}|${customName}`;
            for (let b = 0; b < budgetConfigs.length; b++) {
                const id = rowId.toString();
                const customName = campaignData.customCampaignNames?.[id];
                combinations.push({
                    id,
                    fullCampaignName: customName || `${fullCampaignName} #${combinations.length + 1}`,
                    criteriaIndex: c + 1,
                    budgetIndex: b + 1,
                    criteria: criteria[c],
                    budgetConfig: budgetConfigs[b],
                    creativeList: creatives,
                    enabled: combinationStates[id] !== undefined ? combinationStates[id] : true,
                });
                rowId++;
            }
        }
        return combinations;
    };

    // Update combinationStates when campaignData changes (reset if needed)
    useEffect(() => {
        const combos = getCombinations();
        const newStates: { [key: string]: boolean } = {};
        combos.forEach((combo) => {
            // Default to enabled (true) for all combinations
            // Only preserve existing state if it was explicitly set by user
            newStates[combo.id] = combinationStates[combo.id] !== undefined ? combinationStates[combo.id] : true;
        });
        setCombinationStates(newStates);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [campaignData.campaignInfo?.criteria, campaignData.budgetBidding?.budgetBiddingList, campaignData.creative?.creativeList]);

    const handleStepDataChange = (data: any) => {
        setCurrentStepData(data);
    };

    const handleStepChange = (currentStep: number, previousStep: number) => {
        // Save data from previous step
        if (previousStep >= 0) {
            const stepKeys = ["campaignInfo", "budgetBidding", "creative"];
            const key = stepKeys[previousStep];
            if (key) {
                setCampaignData((prev: any) => ({ ...prev, [key]: currentStepData }));
            }
        }

        // Load data for the new step
        const stepKeys = ["campaignInfo", "budgetBidding", "creative"];
        const key = stepKeys[currentStep];
        if (key && campaignData[key]) {
            setCurrentStepData(campaignData[key]);
        } else {
            setCurrentStepData({});
        }

        console.log(`Step changed from ${previousStep} to ${currentStep}`);
    };

    // Update combination enable/disable state
    const handleToggleCombination = (id: string, enabled: boolean) => {
        console.log("toggle", id, enabled);
        setCombinationStates((prev) => ({ ...prev, [id]: enabled }));
    };

    const handleComplete = async (completedSteps: StepConfig[]) => {
        // Show confirmation dialog first
        setShowConfirmDialog(true);
    };

    const handleConfirmCreate = async () => {
        // Save final step data
        const finalData = { ...campaignData, review: currentStepData };
        setCampaignData(finalData);

        // Generate all combinations and filter by enabled
        const allCombinations = getCombinations();
        const activeCombinations = allCombinations.filter((combo) => combo.enabled);

        // Convert activeCombinations to GoogleCampaignData[] format
        const googleCampaigns: GoogleCampaignData[] | any[] = activeCombinations.map((combo, index) => {
            const campaignInfo = finalData.campaignInfo;
            const budgetConfig = combo.budgetConfig;
            const creativeList = combo.creativeList || [];

            // Convert creatives to ad groups format
            const adGroups = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true).map((creative: any, creativeIndex: number) => ({
                id: "-1",
                adGroupName: creative.adGroupName || `Ad Group ${creativeIndex + 1}`,
                status: GoogleStatus.PAUSED,
                ad: {
                    id: "-1",
                    headlines: creative.headlines.filter((headline: any) => headline !== "") || [],
                    descriptions: creative.descriptions.filter((description: any) => description !== "") || [],
                    images: creative.images.map((image: any) => image.resource_name) || [],
                    youtubeVideos: creative.videos.map((video: any) => video.resource_name) || [],
                },
            }));

            return {
                id: `-${index + 1}`, // Temporary ID for new campaigns
                name: combo.fullCampaignName,
                status: GoogleStatus.PAUSED,
                campaignBudget: {
                    id: `-${index + 1}`,
                    name: combo.fullCampaignName,
                    amountMicros: `${(Math.round(budgetConfig.budget * 1000000)).toString()}`,
                },
                appId: campaignInfo?.app || "",
                appStore: /^\d+$/.test(campaignInfo?.app) ? GoogleCampaignPlatform.APPLE : GoogleCampaignPlatform.GOOGLE,
                targetCpaMicros: `${(Math.round(budgetConfig.bidding * 1000000)).toString()}`,
                criteria: {
                    locations: combo.criteria.countryPositives?.map((item: { label: string, value: string }) => item.value) || [],
                    locationExcepts: combo.criteria.countryNegatives?.map((item: { label: string, value: string }) => item.value) || [],
                    languages: combo.criteria.languagePositives?.map((item: { label: string, value: string }) => item.value) || [],
                },
                adGroups: adGroups,
                startTime: campaignInfo?.startDate || "",
                endTime: campaignInfo?.endDateEnabled ? campaignInfo?.endDate : "",
            };
        });
        console.log("googleCampaigns", googleCampaigns);

        // Close dialog
        setShowConfirmDialog(false);

        try {
            // Send to API
            const response = await createGGCampaign(workspaceCode, {
                [adAccountId]: googleCampaigns // Using the same ad account ID as in the example
            });

            console.log("API Response:", response);
            toast.success("Campaign created successfully!");

            // Log the data for debugging
            console.log("Campaign data:", finalData);
            console.log("Active combinations:", activeCombinations);
            console.log("Google Campaigns:", googleCampaigns);

            // Start monitoring the job
            if (response?.job_id) {
                console.log('[Campaign Creator] Starting job monitoring for job_id:', response.job_id);
                startMonitoring(response.job_id, workspaceCode, adAccountId, {
                    onComplete: (job) => {
                        toast.success("Campaign created successfully!");
                    },
                    onFailed: (job) => {
                        toast.error("Failed to create campaigns. Please check the queue for details.");
                    }
                });
            } else {
            }
            setTimeout(() => {
                router.push(
                    // `/gg/queue/?workspaceCode=${workspaceCode}&action=create&adAccountId=${adAccountId}`,
                    `/gg/campaigns/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`,
                );
            }, 500);
        } catch (error) {
            console.error("Error creating campaigns:", error);
            toast.error("Failed to create campaigns. Please try again.");
        }
    };

    // Validation functions for each step
    const validateBasicInfo = () => {
        const errors: string[] = [];
        // if (!currentStepData.name) {
        //     errors.push("Campaign name");
        // }
        if (!currentStepData.criteria || currentStepData.criteria.length === 0) {
            errors.push("Criteria");
        }
        if (!currentStepData.game) {
            errors.push("Game");
        }
        if (!currentStepData.app) {
            errors.push("App");
        }
        if (currentStepData.startDate === "") {
            errors.push("Start date");
        }
        if (!currentStepData.product) {
            errors.push("Product");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const validateBudget = () => {
        const errors: string[] = [];
        if (!currentStepData.budgetBiddingList || currentStepData.budgetBiddingList.length === 0) {
            errors.push("Budget & Bidding");
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    // Helper function to validate YouTube videos
    const validateYouTubeVideos = async (creativeList: any[]): Promise<{ isValid: boolean; invalidVideos: string[] }> => {
        const invalidVideos: string[] = [];

        if (!creativeList || creativeList.length === 0) {
            return { isValid: true, invalidVideos: [] };
        }

        // Collect all video resource names from all creatives
        const allVideoResourceNames: string[] = [];
        creativeList.forEach((creative: any) => {
            if (creative.videos && creative.videos.length > 0) {
                creative.videos.forEach((video: any) => {
                    if (video.resource_name && video.resource_name.trim() !== "") {
                        allVideoResourceNames.push(video.resource_name.trim());
                    }
                });
            }
        });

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

    const validateCreative = async () => {
        const errors: string[] = [];
        if (!currentStepData.creativeList || currentStepData.creativeList.length === 0) {
            errors.push("Ad Creative");
        }

        // Check YouTube videos if creativeList exists
        if (currentStepData.creativeList && currentStepData.creativeList.length > 0) {
            const videoValidation = await validateYouTubeVideos(currentStepData.creativeList);

            if (!videoValidation.isValid) {
                toast.error(`The following YouTube videos do not exist or are not accessible: ${videoValidation.invalidVideos.join(", ")}`);
                errors.push("Invalid YouTube videos");
            }
        }
        setValidationErrors(errors);
        return errors.length === 0;
    };

    const steps: StepConfig[] = [
        {
            id: "campaign-info",
            title: "Campaign Information",
            description: "Set up campaign details, countries, and basic settings",
            component: <CampaignInformation onDataChange={handleStepDataChange} initialData={campaignData.campaignInfo} validationErrors={validationErrors} />,
            validation: validateBasicInfo
        },
        {
            id: "budget-bidding",
            title: "Budget & Bidding",
            description: "Configure budget, performance goals, and bidding strategy",
            component: <BudgetAndBidding onDataChange={handleStepDataChange} initialData={campaignData.budgetBidding} validationErrors={validationErrors} />,
            validation: validateBudget
        },
        {
            id: "ad-creative",
            title: "Ad Creative",
            description: "Create your ad content and format",
            component: <AdCreative onDataChange={handleStepDataChange} initialData={campaignData.creative} validationErrors={validationErrors} />,
            validation: validateCreative,
            validationErrors: validationErrors
        },
        {
            id: "review-confirm",
            title: "Review & Confirm",
            description: "Review all information and create campaign",
            component: <ReviewAndConfirm campaignData={campaignData} combinations={getCombinations()} onToggleCombination={handleToggleCombination} combinationStates={combinationStates} setCampaignData={setCampaignData} />
        }
    ];

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <h1 className="text-3xl font-bold">Google Ads Campaign Creator</h1>
                <p className="text-muted-foreground mt-2">
                    Create and configure your Google Ads campaign step by step
                </p>
            </div>

            <Step
                steps={steps}
                onStepChange={handleStepChange}
                onComplete={handleComplete}
                showProgress={true}
                showStepNumbers={true}
                allowBackNavigation={true}
            />

            {/* Confirmation Dialog */}
            <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm create campaign</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to create these campaigns?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmCreate}>
                            Create Campaigns
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}