"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { ImageIcon } from "lucide-react";
import { getAppNameById } from '@/lib/gg-constants';
import { formatCurrencyUSD } from "@/lib/utils";

// Step 4: Review and Confirm
export const ReviewAndConfirm: React.FC<{ campaignData: any; combinations: any[]; onToggleCombination: (id: string, enabled: boolean) => void; combinationStates: { [key: string]: boolean }; setCampaignData: (data: any) => void }> = ({ campaignData, combinations, onToggleCombination, combinationStates, setCampaignData }) => {
    // Helper function to convert values to display labels (reusing from Budget & Bidding)
    const getDisplayLabel = (value: string, type: string) => {
        switch (type) {
            case 'performanceGoal':
                switch (value) {
                    case 'install': return 'Install';
                    case 'in_app_actions': return 'In-app actions';
                    case 'in_app_action_value': return 'In-app action value';
                    default: return value;
                }
            case 'installVolumeTracking':
                switch (value) {
                    case 'google_play': return 'Google Play';
                    case 'firebase': return 'Firebase';
                    case 'appsflyer': return 'Appsflyer';
                    default: return value;
                }
            case 'userTarget':
                switch (value) {
                    case 'all_users': return 'All Users';
                    case 'inapp_actions': return 'User likely to perform an in-app action';
                    default: return value;
                }
            default:
                return value;
        }
    };

    const isLastCreativeSetActive = (creativeList: any[], creative: any, combo: any) => {
        const res = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true).length === 1;
        console.log(res);
        return res;
    };

    const updateComboEnabled = React.useCallback((creativeList: any[], combo: any) => {
        const enabledCreatives = creativeList.filter((cr: any) => cr.enabled?.[combo.id] ?? true);
        const hasEnabledCreatives = enabledCreatives.length > 0;

        // If no creatives are enabled for this combo, disable the combo
        if (!hasEnabledCreatives) {
            console.log("No enabled creatives for combo, disabling combo:", combo.id);
            onToggleCombination(combo.id, false);
        } else {
            // If there are enabled creatives, ensure the combo is enabled
            console.log("Enabled creatives found for combo, enabling combo:", combo.id);
            onToggleCombination(combo.id, true);
        }
    }, [onToggleCombination]);

    return (
        <div className="space-y-6">
            {/* Summary Stats */}
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <Badge variant="outline">
                            languages & locations | {campaignData.campaignInfo?.criteria?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            budgets | {campaignData.budgetBidding?.budgetBiddingList?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            creatives | {campaignData.creative?.creativeList?.length || 0}
                        </Badge>
                        <Badge variant="outline">
                            game | {campaignData.campaignInfo?.game || "N/A"}
                        </Badge>
                        <Badge variant="outline">
                            app | {campaignData.campaignInfo?.app || "N/A"}
                        </Badge>
                    </div>

                    {/* Campaign Combinations Table */}
                    <div className="mt-6">
                        <h4 className="text-sm font-medium mb-3">Campaign Combinations</h4>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Enable</TableHead>
                                    <TableHead>Campaign Name</TableHead>
                                    <TableHead>Language & Location</TableHead>
                                    <TableHead>Budget Config</TableHead>
                                    <TableHead>Creative Set</TableHead>
                                    {/* <TableHead>Creative</TableHead> */}
                                    {/* <TableHead>Description</TableHead> */}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {combinations.map((combo) => (
                                    <TableRow key={combo.id}>
                                        <TableCell>
                                            <Switch
                                                checked={combinationStates[combo.id] ?? true}
                                                onCheckedChange={(checked) => onToggleCombination(combo.id, checked)}
                                            />
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {combo.fullCampaignName || `Campaign #${combo.id}`}
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {/* <div className="font-medium">Criteria {combo.criteriaIndex}</div> */}
                                                <div className="text-xs text-muted-foreground">
                                                    {combo.criteria.countryPositives?.length > 0 && (
                                                        <div>Include: {combo.criteria.countryPositives.slice(0, 2).map((item: { label: string, value: string }) => item.label).join(", ")}
                                                            {combo.criteria.countryPositives.length > 2 && ` +${combo.criteria.countryPositives.length - 2}`}
                                                        </div>
                                                    )}
                                                    {combo.criteria.countryNegatives?.length > 0 && (
                                                        <div>Exclude: {combo.criteria.countryNegatives.slice(0, 2).map((item: { label: string, value: string }) => item.label).join(", ")}
                                                            {combo.criteria.countryNegatives.length > 2 && ` +${combo.criteria.countryNegatives.length - 2}`}
                                                        </div>
                                                    )}
                                                    {combo.criteria.languagePositives?.length > 0 && (
                                                        <div>Lang: {combo.criteria.languagePositives.slice(0, 2).map((item: { label: string, value: string }) => item.label).join(", ")}
                                                            {combo.criteria.languagePositives.length > 2 && ` +${combo.criteria.languagePositives.length - 2}`}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">
                                                {/* <div className="font-medium">Config {combo.budgetIndex}</div> */}
                                                <div className="text-xs text-muted-foreground">
                                                    <div>Budget: {combo.budgetConfig.budget}</div>
                                                    <div>Bidding: {combo.budgetConfig.bidding}</div>
                                                    <div>Performance Goal : {combo.budgetConfig.performanceGoal}</div>
                                                    <div>Install Volume Tracking: {combo.budgetConfig.installVolumeTracking}</div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {/* <div className="text-sm"> */}
                                            {(campaignData.creative?.creativeList ?? []).map((creative: any) => {
                                                return (
                                                    <div key={creative.id} className="flex items-center gap-2 mb-2">
                                                        <Switch
                                                            checked={creative.enabled?.[combo.id] ?? true}
                                                            onCheckedChange={(checked) => {
                                                                // Create a new creative object with updated enabled state
                                                                const updatedCreative = {
                                                                    ...creative,
                                                                    enabled: { ...(creative.enabled ?? {}), [combo.id]: checked }
                                                                };

                                                                // Update the creative list with the new creative
                                                                const updatedCreativeList = campaignData.creative.creativeList.map((cr: any) =>
                                                                    cr.id === creative.id ? updatedCreative : cr
                                                                );

                                                                // Update campaign data
                                                                setCampaignData((prev: any) => ({
                                                                    ...prev,
                                                                    creative: {
                                                                        ...prev.creative,
                                                                        creativeList: updatedCreativeList
                                                                    }
                                                                }));

                                                                // Check if combo should be disabled when all creatives are disabled
                                                                updateComboEnabled(updatedCreativeList, combo);
                                                            }}
                                                        />
                                                        {creative.adGroupName}
                                                    </div>
                                                )
                                            })}
                                            {/* </div> */}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
            {/* Campaign Information */}
            <Card>
                <CardHeader>
                    <CardTitle>Campaign Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">Campaign Name:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.name || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">Game:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.game || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">App:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.app ? getAppNameById(campaignData.campaignInfo.app) : "Not set"}
                            </p>
                        </div>
                        <div>
                            <span className="font-medium">Start Date:</span>
                            <p className="text-muted-foreground">{campaignData.campaignInfo?.startDate || "Not set"}</p>
                        </div>
                        <div>
                            <span className="font-medium">End Date:</span>
                            <p className="text-muted-foreground">
                                {campaignData.campaignInfo?.endDateEnabled ? (campaignData.campaignInfo?.endDate || "Not set") : "Not set"}
                            </p>
                        </div>
                    </div>

                    {/* Campaign Criteria */}
                    {campaignData.campaignInfo?.criteria && campaignData.campaignInfo.criteria.length > 0 && (
                        <div>
                            <span className="font-medium">Campaign Criteria:</span>
                            <div className="mt-2 space-y-2">
                                {campaignData.campaignInfo.criteria.map((criteria: any, index: number) => (
                                    <div key={index} className="p-3 border rounded-lg bg-muted/50">
                                        <div className="text-sm font-medium mb-2">Criteria {index + 1}</div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                            <div>
                                                <span className="font-medium">Include Countries:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.countryPositives?.length > 0 ? criteria.countryPositives.map((item: { label: string, value: string }) => item.label).join(", ") : "None"}
                                                </p>
                                            </div>
                                            <div>
                                                <span className="font-medium">Exclude Countries:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.countryNegatives?.length > 0 ? criteria.countryNegatives.map((item: { label: string, value: string }) => item.label).join(", ") : "None"}
                                                </p>
                                            </div>
                                            <div>
                                                <span className="font-medium">Languages:</span>
                                                <p className="text-muted-foreground">
                                                    {criteria.languagePositives?.length > 0 ? criteria.languagePositives.map((item: { label: string, value: string }) => item.label).join(", ") : "None"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Budget & Bidding */}
            <Card>
                <CardHeader>
                    <CardTitle>Budget & Bidding</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {campaignData.budgetBidding?.budgetBiddingList && campaignData.budgetBidding.budgetBiddingList.length > 0 ? (
                        <div className="space-y-3">
                            {campaignData.budgetBidding.budgetBiddingList.map((item: any, index: number) => (
                                <div key={item.id} className="p-3 border rounded-lg bg-muted/50">
                                    <div className="text-sm font-medium mb-2">Configuration {index + 1}</div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="font-medium">Budget:</span>
                                            <p className="text-muted-foreground">
                                                {formatCurrencyUSD(item.budget, true, "en-US", item.currencyCode)}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Bidding:</span>
                                            <p className="text-muted-foreground">
                                                {formatCurrencyUSD(item.bidding, true, "en-US", item.currencyCode)}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Performance Goal:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.performanceGoal, 'performanceGoal') || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">Install Volume Tracking:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.installVolumeTracking, 'installVolumeTracking') || "Not set"}</p>
                                        </div>
                                        <div>
                                            <span className="font-medium">User Target:</span>
                                            <p className="text-muted-foreground">{getDisplayLabel(item.userTarget, 'userTarget') || "Not set"}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No budget & bidding configurations added</p>
                    )}
                </CardContent>
            </Card>

            {/* Ad Creative */}
            <Card>
                <CardHeader>
                    <CardTitle>Ad Creative</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {campaignData.creative?.creativeList && campaignData.creative.creativeList.length > 0 ? (
                        <div className="space-y-3">
                            {campaignData.creative.creativeList.map((item: any, index: number) => (
                                <div key={item.id} className="p-3 border rounded-lg bg-muted/50">
                                    <div className="text-xs font-semibold mb-1">Ad Group Name: {item.adGroupName}</div>

                                    {/* Headlines */}
                                    <div className="mb-3">
                                        <span className="font-medium text-xs">Headlines ({item.headlines?.length || 0}):</span>
                                        <div className="mt-1 space-y-1">
                                            {item.headlines?.map((headline: string, i: number) => (
                                                <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded">
                                                    {headline}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Descriptions */}
                                    <div className="mb-3">
                                        <span className="font-medium text-xs">Descriptions ({item.descriptions?.length || 0}):</span>
                                        <div className="mt-1 space-y-1">
                                            {item.descriptions?.map((desc: string, i: number) => (
                                                <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded">
                                                    {desc}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Images and Videos */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div>
                                            <span className="font-medium text-xs">Images ({item.images?.length || 0}):</span>
                                            <div className="mt-1 flex flex-wrap gap-1">
                                                {item.images?.length > 0 ? (
                                                    item.images.slice(0, 5).map((imageData: any, imgIndex: number) => {
                                                        // Handle both old and new format
                                                        const resourceName = typeof imageData === 'string' ? imageData : imageData.resource_name;
                                                        const imageUrl = typeof imageData === 'string' ? null : imageData.url;

                                                        return (
                                                            <TooltipProvider key={imgIndex}>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <div className="w-8 h-8 bg-gray-100 rounded border flex items-center justify-center cursor-help overflow-hidden">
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
                                                                            <div className={`w-full h-full flex items-center justify-center text-center text-[6px] text-gray-500 ${imageUrl ? 'hidden' : ''}`}>
                                                                                <div>
                                                                                    <ImageIcon className="w-2 h-2" />
                                                                                    <span className="leading-none">
                                                                                        {resourceName && resourceName.length > 6 ? resourceName.substring(0, 6) + '...' : resourceName || 'No name'}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent side="top" className="max-w-xs bg-white">
                                                                        <div className="text-center">
                                                                            {/* <div className="font-medium mb-1">Image {imgIndex + 1}</div>
                                                                            <div className="text-xs text-muted-foreground break-all">
                                                                                {resourceName || 'No resource name'}
                                                                            </div> */}
                                                                            {imageUrl && (
                                                                                <div className="mt-2">
                                                                                    <img
                                                                                        src={imageUrl}
                                                                                        alt={`Preview ${imgIndex + 1}`}
                                                                                        className="max-w-[500px] max-h-[500px] object-cover rounded border"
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
                                                    <div className="text-xs text-muted-foreground">No images</div>
                                                )}
                                                {item.images?.length > 5 && (
                                                    <div className="w-8 h-8 bg-gray-200 rounded border flex items-center justify-center">
                                                        <span className="text-[6px] font-medium text-gray-600">
                                                            +{item.images.length - 5}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="font-medium text-xs">Videos ({item.videos?.length || 0}):</span>
                                            <div className="mt-1 space-y-1">
                                                {item.videos?.slice(0, 3).map((video: any, i: number) => {
                                                    // Handle both old and new format
                                                    const videoTitle = typeof video === 'string' ? video : video.youtube_video_title;
                                                    const videoId = typeof video === 'string' ? video : video.youtube_video_id;

                                                    return (
                                                        <div key={i} className="text-xs text-muted-foreground bg-background p-2 rounded truncate">
                                                            {videoTitle || videoId || 'Unknown video'}
                                                        </div>
                                                    );
                                                })}
                                                {item.videos?.length > 3 && (
                                                    <div className="text-xs text-muted-foreground">
                                                        +{item.videos.length - 3} more videos
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No creative configurations added</p>
                    )}
                </CardContent>
            </Card>

            <div className="text-center text-sm text-muted-foreground">
                Please review all information before completing the campaign creation.
            </div>
        </div>
    );
};
