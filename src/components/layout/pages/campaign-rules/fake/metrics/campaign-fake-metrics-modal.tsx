"use client";
import { useState, forwardRef, useImperativeHandle, useEffect } from "react";
import { Campaign, Metrics } from "@/lib/types-rule";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Input } from "@/components/ui/input";

export interface CampaignMetricsModalRef {
    openModal: (campaign: Campaign) => void;
}

interface CampaignMetricsModalProps {
    onSuccess?: () => void;
}

const CampaignMetricsModal = forwardRef<CampaignMetricsModalRef, CampaignMetricsModalProps>(({ onSuccess }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [metrics, setMetrics] = useState<Metrics[]>([]);
    const [originalMetrics, setOriginalMetrics] = useState<Metrics[]>([]);
    const { getCampaignMetricsById, updateManualMetrics } = useApiRule();

    // Default metrics data
    const defaultMetrics: Metrics = {
        cpc: 1.12,
        cpm: 18.44,
        ctr: 0.0213,
        spend: 58.03,
        clicks: 338,
        installs: 28,
        impressions: 6539,
        report_date: new Date().toISOString().split('T')[0]
    };

    // Expose the openModal method to parent components
    useImperativeHandle(ref, () => ({
        openModal: (campaignData: Campaign) => {
            setCampaign(campaignData);
            fetchMetrics(campaignData.id);
            setIsOpen(true);
        }
    }));

    const fetchMetrics = async (campaignId: string) => {
        setIsLoading(true);
        try {
            // Fetch metrics data
            const data = await getCampaignMetricsById(campaignId);

            // Parse metrics data if it's a string
            let parsedMetrics: Metrics[] = [];

            if (Array.isArray(data)) {
                parsedMetrics = data.map(metric => {
                    // If metrics is a string, try to parse it
                    if (typeof metric === 'string') {
                        try {
                            return JSON.parse(metric);
                        } catch (e) {
                            console.error('Error parsing metric string:', e);
                            return metric;
                        }
                    }
                    return metric;
                });
            } else if (typeof data === 'string') {
                try {
                    parsedMetrics = JSON.parse(data);
                } catch (e) {
                    console.error('Error parsing metrics string:', e);
                    parsedMetrics = [];
                }
            } else {
                parsedMetrics = data;
            }

            // Ensure all metrics have the required properties
            parsedMetrics = parsedMetrics.map(metric => ({
                ...defaultMetrics,
                ...metric,
                report_date: metric.report_date || new Date().toISOString().split('T')[0],
                cpc: typeof metric.cpc === 'number' ? metric.cpc : defaultMetrics.cpc,
                cpm: typeof metric.cpm === 'number' ? metric.cpm : defaultMetrics.cpm,
                ctr: typeof metric.ctr === 'number' ? metric.ctr : defaultMetrics.ctr,
                spend: typeof metric.spend === 'number' ? metric.spend : defaultMetrics.spend,
                clicks: typeof metric.clicks === 'number' ? metric.clicks : defaultMetrics.clicks,
                installs: typeof metric.installs === 'number' ? metric.installs : defaultMetrics.installs,
                impressions: typeof metric.impressions === 'number' ? metric.impressions : defaultMetrics.impressions
            }));

            setMetrics(parsedMetrics);
            // Store original metrics for comparison
            setOriginalMetrics(JSON.parse(JSON.stringify(parsedMetrics)));
        } catch (error) {
            console.error('Error fetching campaign metrics:', error);
            toast.error('Failed to fetch campaign metrics');
            // Set some default metrics for demonstration
            setMetrics([]);
            setOriginalMetrics([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleMetricsChange = (index: number, field: keyof Metrics, value: any) => {
        const updatedMetrics = [...metrics];
        updatedMetrics[index] = { ...updatedMetrics[index], [field]: value };
        setMetrics(updatedMetrics);
    };

    const addMetrics = () => {
        const newDate = new Date();
        newDate.setDate(newDate.getDate() + metrics.length); // Add days equal to the current length

        const newMetrics = {
            ...defaultMetrics,
            report_date: newDate.toISOString().split('T')[0]
        };

        // Add new metrics at the beginning of the array
        setMetrics([newMetrics, ...metrics]);
    };

    const removeMetrics = (index: number) => {
        const updatedMetrics = [...metrics];
        updatedMetrics.splice(index, 1);
        setMetrics(updatedMetrics);
    };

    const handleSave = async () => {
        if (!campaign) return;

        setIsLoading(true);
        try {
            // Find metrics that have been changed
            const changedMetrics = metrics.filter((metric, index) => {
                // If this is a new metric (not in original metrics), it's changed
                if (index >= originalMetrics.length) return true;

                // Compare with original metric
                const originalMetric = originalMetrics[index];
                return (
                    metric.report_date !== originalMetric.report_date ||
                    metric.cpc !== originalMetric.cpc ||
                    metric.cpm !== originalMetric.cpm ||
                    metric.ctr !== originalMetric.ctr ||
                    metric.spend !== originalMetric.spend ||
                    metric.clicks !== originalMetric.clicks ||
                    metric.installs !== originalMetric.installs ||
                    metric.impressions !== originalMetric.impressions
                );
            });

            // Update each changed metric individually
            for (const metric of changedMetrics) {
                // Format the metrics data according to the API requirements
                const metricsData = {
                    cpc: metric.cpc,
                    cpm: metric.cpm,
                    ctr: metric.ctr,
                    spend: metric.spend,
                    clicks: metric.clicks,
                    installs: metric.installs,
                    impressions: metric.impressions
                };

                await updateManualMetrics({
                    campaign_id: campaign.id,
                    report_date: metric.report_date,
                    metrics: metricsData
                });
            }

            toast.success('Campaign metrics updated successfully');
            if (onSuccess) onSuccess();
            setIsOpen(false);
        } catch (error) {
            console.error('Error updating campaign metrics:', error);
            toast.error('Failed to update campaign metrics');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setIsOpen(false);
        setCampaign(null);
        setMetrics([]);
        setOriginalMetrics([]);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Campaign Metrics</DialogTitle>
                    <DialogDescription>
                        View and edit metrics for campaign: {campaign?.product_name} ({campaign?.id})
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="py-8 text-center">Loading metrics...</div>
                ) : (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Campaign ID</Label>
                                <div className="mt-1 p-2 bg-muted rounded-md">{campaign?.id}</div>
                            </div>
                            <div>
                                <Label>Product Name</Label>
                                <div className="mt-1 p-2 bg-muted rounded-md">{campaign?.product_name}</div>
                            </div>
                        </div>

                        <div className="space-y-4 mt-4">
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-medium">Campaign Metrics</h3>
                                <Button type="button" variant="outline" size="sm" onClick={addMetrics}>
                                    Add Metrics
                                </Button>
                            </div>

                            {/* Render metrics if available */}
                            {metrics.length > 0 ? metrics.map((metric, index) => (
                                <div key={index} className="border p-4 rounded-md mb-4">
                                    <div className="flex justify-between items-center mb-4">
                                        <h4 className="font-medium">Metrics #{index + 1}</h4>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => removeMetrics(index)}
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor={`metrics_date-${index}`}>Metrics Date</Label>
                                            <Input
                                                id={`metrics_date-${index}`}
                                                type="date"
                                                value={metric.report_date}
                                                onChange={(e) => handleMetricsChange(index, "report_date", e.target.value)}
                                                placeholder="Metrics Date"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpc-${index}`}>CPC</Label>
                                            <Input
                                                id={`cpc-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.cpc}
                                                onChange={(e) => handleMetricsChange(index, "cpc", parseFloat(e.target.value))}
                                                placeholder="CPC"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpm-${index}`}>CPM</Label>
                                            <Input
                                                id={`cpm-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.cpm}
                                                onChange={(e) => handleMetricsChange(index, "cpm", parseFloat(e.target.value))}
                                                placeholder="CPM"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`ctr-${index}`}>CTR</Label>
                                            <Input
                                                id={`ctr-${index}`}
                                                type="number"
                                                step="0.0001"
                                                value={metric.ctr}
                                                onChange={(e) => handleMetricsChange(index, "ctr", parseFloat(e.target.value))}
                                                placeholder="CTR"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`spend-${index}`}>Spend</Label>
                                            <Input
                                                id={`spend-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.spend}
                                                onChange={(e) => handleMetricsChange(index, "spend", parseFloat(e.target.value))}
                                                placeholder="Spend"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`clicks-${index}`}>Clicks</Label>
                                            <Input
                                                id={`clicks-${index}`}
                                                type="number"
                                                value={metric.clicks}
                                                onChange={(e) => handleMetricsChange(index, "clicks", parseInt(e.target.value))}
                                                placeholder="Clicks"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`installs-${index}`}>Installs</Label>
                                            <Input
                                                id={`installs-${index}`}
                                                type="number"
                                                value={metric.installs}
                                                onChange={(e) => handleMetricsChange(index, "installs", parseInt(e.target.value))}
                                                placeholder="Installs"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`impressions-${index}`}>Impressions</Label>
                                            <Input
                                                id={`impressions-${index}`}
                                                type="number"
                                                value={metric.impressions}
                                                onChange={(e) => handleMetricsChange(index, "impressions", parseInt(e.target.value))}
                                                placeholder="Impressions"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-4 text-muted-foreground">
                                    No metrics available. Click Add Metrics to add campaign metrics.
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={isLoading}>
                        {isLoading ? "Saving..." : "Save Metrics"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
});

CampaignMetricsModal.displayName = "CampaignMetricsModal";

export default CampaignMetricsModal; 