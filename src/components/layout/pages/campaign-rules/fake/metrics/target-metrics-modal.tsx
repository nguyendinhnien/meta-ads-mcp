"use client";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { campaignMetricsToFakeMetrics, generateRandomCoreMetricValues } from "@/lib/rule-util";
import { Ad, AdMetrics, Adset, AdsetMetrics, Campaign, CampaignMetrics } from "@/lib/types-rule";
import { forwardRef, useImperativeHandle, useState } from "react";
import { toast } from "sonner";

type TargetType = Campaign | Ad | Adset;
type MetricsType = CampaignMetrics | AdMetrics | AdsetMetrics;

export interface TargetMetricsModalRef<T extends TargetType> {
    openModal: (target: T) => void;
}

interface TargetMetricsModalProps<T extends TargetType> {
    onSuccess?: () => void;
    targetType: 'campaign' | 'ad' | 'adset';
}

const TargetMetricsModal = forwardRef<TargetMetricsModalRef<TargetType>, TargetMetricsModalProps<TargetType>>(({ onSuccess, targetType }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [target, setTarget] = useState<TargetType | null>(null);
    const [metrics, setMetrics] = useState<MetricsType[]>([]);
    const { getTargetMetricsById, updateManualMetrics } = useApiRule();

    // Helper functions to get target-specific properties
    const getTargetId = (target: TargetType): string => {
        if ('campaign_id' in target && targetType === 'campaign') return target.campaign_id;
        if ('ad_id' in target && targetType === 'ad') return target.ad_id;
        if ('adset_id' in target && targetType === 'adset') return target.adset_id;
        return '';
    };

    const getTargetName = (target: TargetType): string => {
        if ('campaign_id' in target && targetType === 'campaign') return target.campaign_name || "";
        if ('ad_id' in target && targetType === 'ad') return target.ad_name;
        if ('adset_id' in target && targetType === 'adset') return target.adset_name;
        return '';
    };

    const getTargetDisplayName = (): string => {
        switch (targetType) {
            case 'campaign': return 'Campaign';
            case 'ad': return 'Ad';
            case 'adset': return 'Ad Set';
            default: return 'Target';
        }
    };

    const getMetricsDisplayName = (): string => {
        switch (targetType) {
            case 'campaign': return 'Campaign Metrics';
            case 'ad': return 'Ad Metrics';
            case 'adset': return 'Ad Set Metrics';
            default: return 'Target Metrics';
        }
    };

    const getEmptyMessage = (): string => {
        switch (targetType) {
            case 'campaign': return 'No metrics available. Click Add Metrics to add campaign metrics.';
            case 'ad': return 'No metrics available. Click Add Metrics to add ad metrics.';
            case 'adset': return 'No metrics available. Click Add Metrics to add ad set metrics.';
            default: return 'No metrics available. Click Add Metrics to add metrics.';
        }
    };

    // Default metrics data
    const randomCoreMetrics = generateRandomCoreMetricValues();
    const getDefaultMetrics = (): MetricsType => {
        const baseMetrics = {
            report_date: new Date().toISOString().split('T')[0],
            ...randomCoreMetrics,
            cpc: 0,
            cpm: 0,
            ctr: 0,
            cpi: 0,
        };

        switch (targetType) {
            case 'campaign':
                return {
                    ...baseMetrics,
                    campaign_id: '',
                    account_id: '',
                    campaign_name: '',
                    objective: '',
                } as CampaignMetrics;
            case 'ad':
                return {
                    ...baseMetrics,
                    campaign_id: '',
                    adset_id: '',
                    ad_id: '',
                    ad_name: '',
                    objective: '',
                } as AdMetrics;
            case 'adset':
                return {
                    ...baseMetrics,
                    campaign_id: '',
                    adset_id: '',
                    adset_name: '',
                    objective: '',
                } as AdsetMetrics;
            default:
                return baseMetrics as MetricsType;
        }
    };

    // Expose the openModal method to parent components
    useImperativeHandle(ref, () => ({
        openModal: (targetData: TargetType) => {
            setTarget(targetData);
            fetchMetrics(targetData);
            setIsOpen(true);
        }
    }));

    const fetchMetrics = async (target: TargetType) => {
        setIsLoading(true);
        try {
            const targetId = getTargetId(target);
            const data = await getTargetMetricsById(targetType, targetId) as MetricsType[];
            setMetrics(data);
        } catch (error) {
            console.error('Error fetching metrics:', error);
            toast.error('Failed to fetch metrics');
            // Set default metrics if fetch fails
            setMetrics([getDefaultMetrics()]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleMetricsChange = (index: number, field: keyof MetricsType, value: any) => {
        const updatedMetrics = [...metrics];
        const currentMetric = { ...updatedMetrics[index], [field]: value };

        // Recalculate derived metrics
        const spend = currentMetric.spend || 0;
        const clicks = currentMetric.clicks || 0;
        const impressions = currentMetric.impressions || 0;

        // Calculate CPC (Cost Per Click)
        currentMetric.cpc = clicks > 0 ? spend / clicks : 0;

        // Calculate CPM (Cost Per Mille/Thousand Impressions)
        currentMetric.cpm = impressions > 0 ? (spend / impressions) * 1000 : 0;

        // Calculate CTR (Click-Through Rate)
        currentMetric.ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;

        updatedMetrics[index] = currentMetric;
        setMetrics(updatedMetrics);
    };

    const addMetrics = () => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        const newMetricDate = new Date(yesterday);
        newMetricDate.setDate(yesterday.getDate() - metrics.length);

        const newMetrics = {
            ...getDefaultMetrics(),
            report_date: newMetricDate.toISOString().split('T')[0]
        };

        setMetrics([newMetrics, ...metrics]);
    };

    const removeMetrics = (index: number) => {
        const updatedMetrics = [...metrics];
        updatedMetrics.splice(index, 1);
        setMetrics(updatedMetrics);
    };

    const handleSave = async () => {
        if (!target) return;

        setIsLoading(true);
        try {
            // Prepare all metrics as an array
            const metricsArray = metrics.map(metric => ({
                report_date: metric.report_date,
                metric: campaignMetricsToFakeMetrics(metric)
            }));

            const targetId = getTargetId(target);
            // Send all metrics in a single request
            await updateManualMetrics(targetType, {
                target_id: targetId,
                metrics: metricsArray
            });

            toast.success('Metrics updated successfully');
            if (onSuccess) {
                onSuccess();
            }
            handleClose();
        } catch (error) {
            console.error('Error saving metrics:', error);
            toast.error('Failed to save metrics');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setIsOpen(false);
        setTarget(null);
        setMetrics([]);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        Metrics {getTargetDisplayName()}
                    </DialogTitle>
                    <DialogDescription>
                        View and edit metrics for this {target && getTargetId(target)}.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="py-8 text-center">Loading metrics...</div>
                ) : (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            <div>
                                <Label>ID</Label>
                                <div className="mt-1 p-2 bg-muted rounded-md">{target && getTargetId(target)}</div>
                            </div>
                            {target && getTargetName(target) && (
                                <div>
                                    <Label>Name</Label>
                                    <div className="mt-1 p-2 bg-muted rounded-md">{getTargetName(target)}</div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4 mt-4">
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-medium">{getMetricsDisplayName()}</h3>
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
                                        {/* Input Metrics */}
                                        <div className="space-y-2">
                                            <Label htmlFor={`metrics_date-${index}`}>Metrics Date</Label>
                                            <Input
                                                id={`metrics_date-${index}`}
                                                type="date"
                                                value={metric.report_date || ""}
                                                onChange={(e) => handleMetricsChange(index, "report_date", e.target.value)}
                                                placeholder="Metrics Date"
                                                max={new Date().toISOString().split('T')[0]}
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`spend-${index}`}>Spend</Label>
                                            <Input
                                                id={`spend-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.spend ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "spend", parseFloat(e.target.value))}
                                                placeholder="Spend"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`clicks-${index}`}>Clicks</Label>
                                            <Input
                                                id={`clicks-${index}`}
                                                type="number"
                                                value={metric.clicks ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "clicks", parseInt(e.target.value))}
                                                placeholder="Clicks"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`impressions-${index}`}>Impressions</Label>
                                            <Input
                                                id={`impressions-${index}`}
                                                type="number"
                                                value={metric.impressions ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "impressions", parseInt(e.target.value))}
                                                placeholder="Impressions"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`installs-${index}`}>Installs</Label>
                                            <Input
                                                id={`installs-${index}`}
                                                type="number"
                                                value={metric.mobile_app_install ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "mobile_app_install", parseInt(e.target.value))}
                                                placeholder="Installs"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`reach-${index}`}>Reach</Label>
                                            <Input
                                                id={`reach-${index}`}
                                                type="number"
                                                value={metric.reach ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "reach", parseInt(e.target.value))}
                                                placeholder="Reach"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`frequency-${index}`}>Frequency</Label>
                                            <Input
                                                id={`frequency-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.frequency ?? ''}
                                                onChange={(e) => handleMetricsChange(index, "frequency", parseFloat(e.target.value))}
                                                placeholder="Frequency"
                                            />
                                        </div>

                                        {/* Calculated Metrics (Read Only) */}
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpc-${index}`}>CPC (Calculated)</Label>
                                            <Input
                                                id={`cpc-${index}`}
                                                type="number"
                                                value={metric.cpc?.toFixed(2) || '0.00'}
                                                readOnly
                                                className="bg-muted"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpm-${index}`}>CPM (Calculated)</Label>
                                            <Input
                                                id={`cpm-${index}`}
                                                type="number"
                                                value={metric.cpm?.toFixed(2) || '0.00'}
                                                readOnly
                                                className="bg-muted"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`ctr-${index}`}>CTR % (Calculated)</Label>
                                            <Input
                                                id={`ctr-${index}`}
                                                type="number"
                                                value={metric.ctr?.toFixed(2) || '0.00'}
                                                readOnly
                                                className="bg-muted"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpi-${index}`}>CPI (Calculated)</Label>
                                            <Input
                                                id={`cpi-${index}`}
                                                type="number"
                                                value={((metric.spend || 0) / (metric.mobile_app_install || 1)).toFixed(2)}
                                                readOnly
                                                className="bg-muted"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-4 text-muted-foreground">
                                    {getEmptyMessage()}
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

TargetMetricsModal.displayName = 'TargetMetricsModal';

export default TargetMetricsModal;