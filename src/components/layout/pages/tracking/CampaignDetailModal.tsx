import React, { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface CampaignDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaign: any;
}

// Main component for displaying campaign details in a modal
export const CampaignDetailModal = React.memo(({ isOpen, onClose, campaign }: CampaignDetailModalProps) => {

    // Helper function to format status string
    const formatStatus = (status: string) => {
        if (!status) return "N/A";
        return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    };

    // Helper function to format date
    const formatDate = (dateString: string) => {
        if (!dateString) return "N/A";
        try {
            return new Date(dateString).toLocaleDateString();
        } catch {
            console.warn(`Could not format date: ${dateString}`);
            return dateString;
        }
    };

    // Get appropriate color for status badges
    const getStatusColor = (status: string) => {
        const statusLower = status?.toLowerCase() || ''; // Add null check
        if (statusLower === 'active') return 'bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-100';
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-100';
    };

    // Prepare campaign data with useMemo - moved before the conditional return
    const displayData = useMemo(() => {
        if (!campaign) return {}; // Return empty object if no campaign
        return {
            campaign_name: campaign.product_name || "N/A",
            campaign_id: campaign.id || campaign.product_code || "N/A",
            status: formatStatus(campaign.status),
            campaign_type: campaign.campaign_type || "N/A",
            platform: campaign.platform === "AND" ? "Android" : campaign.platform || "N/A",
            country: campaign.country_code || "N/A",
            budget: campaign.budget_remaining || 0,
            created_at: formatDate(campaign.created_at || campaign.date_created),
            objective: campaign.objective?.replace(/_/g, ' ') || "N/A",
            buying_type: campaign.buying_type || "N/A",
            is_active: campaign.is_active || campaign.enabled || false,
            note: campaign.note || "N/A",
            plan_code: campaign.plan_code || "N/A",
            app_code: campaign.app_code || "N/A",
            target_code: campaign.target_code || "N/A",
            is_youtube: campaign.is_youtube === true ? "Yes" : "No",
            is_appsflyer: campaign.is_appsflyer === true ? "Yes" : "No",
            is_campaign_budget: campaign.is_campaign_budget === true ? "Yes" : "No",
            primary_attribution: campaign.primary_attribution || "N/A",
        }
    }, [campaign]);

    // Conditionally return null after hooks
    if (!campaign) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="w-full max-w-[90vw] lg:max-w-[80vw] max-h-[85vh] overflow-y-auto p-6 dark:border-gray-500"
                style={{ margin: 'auto' }}>
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <DialogTitle className="text-xl font-bold flex items-center gap-3">
                                {displayData.campaign_name}
                                {displayData.status && (
                                    <Badge className={getStatusColor(displayData.status)}>
                                        {displayData.status}
                                    </Badge>
                                )}
                            </DialogTitle>
                        </div>
                    </div>
                </DialogHeader>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    {/* Basic Information Card */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-md flex items-center gap-2">
                                Basic Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 gap-3">
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Campaign ID</div>
                                    <div className="mt-1">{displayData.campaign_id}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Status</div>
                                    <div className="mt-1">
                                        {displayData.status && (
                                            <Badge className={getStatusColor(displayData.status)}>
                                                {displayData.status}
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Campaign Type</div>
                                    <div className="mt-1">{displayData.campaign_type}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Platform</div>
                                    <div className="mt-1">{displayData.platform}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Country</div>
                                    <div className="mt-1">{displayData.country}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Budget</div>
                                    <div className="mt-1">{formatCurrency(displayData.budget)}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Created</div>
                                    <div className="mt-1">{displayData.created_at}</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Additional Information Card */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-md flex items-center gap-2">
                                Additional Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 gap-3">
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Objective</div>
                                    <div className="mt-1">{displayData.objective}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Buying Type</div>
                                    <div className="mt-1">{displayData.buying_type}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Plan Code</div>
                                    <div className="mt-1">{displayData.plan_code}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">App Code</div>
                                    <div className="mt-1">{displayData.app_code}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Target Code</div>
                                    <div className="mt-1">{displayData.target_code}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-muted-foreground">Primary Attribution</div>
                                    <div className="mt-1">{displayData.primary_attribution}</div>
                                </div>
                            </div>

                            <Separator className="my-4" />

                            {/* Integrations section */}
                            <div>
                                <div className="text-sm font-medium text-muted-foreground mb-2">Integrations</div>
                                <div className="flex flex-wrap gap-2">
                                    <Badge variant={displayData.is_youtube === "Yes" ? "default" : "outline"}>
                                        YouTube: {displayData.is_youtube}
                                    </Badge>
                                    <Badge variant={displayData.is_appsflyer === "Yes" ? "default" : "outline"}>
                                        AppsFlyer: {displayData.is_appsflyer}
                                    </Badge>
                                    <Badge variant={displayData.is_campaign_budget === "Yes" ? "default" : "outline"}>
                                        Campaign Budget: {displayData.is_campaign_budget}
                                    </Badge>
                                </div>
                            </div>

                            {/* Notes section if available */}
                            {displayData.note !== "N/A" && (
                                <>
                                    <Separator className="my-4" />
                                    <div>
                                        <div className="text-sm font-medium text-muted-foreground mb-2">Note</div>
                                        <div className="p-3 bg-muted rounded-md text-sm">{displayData.note}</div>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="mt-6 flex justify-end">
                    <Button onClick={onClose}>Close</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
});

CampaignDetailModal.displayName = 'CampaignDetailModal';