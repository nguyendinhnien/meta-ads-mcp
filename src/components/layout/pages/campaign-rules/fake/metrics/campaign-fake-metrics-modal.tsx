"use client";
import { useState, forwardRef, useImperativeHandle, useEffect } from "react";
import { Campaign, AdSet, Metrics } from "@/lib/types-rule";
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

export interface TargetMetricsModalRef {
    openModal: (target: Campaign | AdSet) => void;
}

interface TargetMetricsModalProps {
    onSuccess?: () => void;
    targetType: string;
}

const TargetMetricsModal = forwardRef<TargetMetricsModalRef, TargetMetricsModalProps>(({ onSuccess, targetType }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [target, setTarget] = useState<Campaign | AdSet | null>(null);
    const [metrics, setMetrics] = useState<Metrics[]>([]);
    const [originalMetrics, setOriginalMetrics] = useState<Metrics[]>([]);
    const { getTargetMetricsById, updateManualMetrics } = useApiRule();

    // Default metrics data
    const defaultMetrics: Metrics = {
        report_date: new Date().toISOString().split('T')[0],
        metrics: {
            cpc: 0,
            cpm: 0,
            ctr: 0,
            spend: 0,
            clicks: 0,
            installs: 0,
            impressions: 0
        }
    };

    // Expose the openModal method to parent components
    useImperativeHandle(ref, () => ({
        openModal: (targetData: Campaign | AdSet) => {
            setTarget(targetData);
            fetchMetrics(targetData);
            setIsOpen(true);
        }
    }));

    const fetchMetrics = async (target: Campaign | AdSet) => {
        setIsLoading(true);
        try {
            // Use the targetType prop instead of determining it
            const data = await getTargetMetricsById(targetType, target.id);

            // Parse metrics data if it's a string
            let parsedMetrics: Metrics[] = [];
            if (Array.isArray(data)) {
                parsedMetrics = data.map(metric => {
                    // If metrics is a string, try to parse it
                    if (typeof metric === 'string') {
                        try {
                            metric = JSON.parse(metric);
                        } catch (e) {
                            console.error('Error parsing metric string:', e);
                            return metric;
                        }
                    }
                    if (typeof metric.metrics === 'string') {
                        try {
                            metric.metrics = JSON.parse(metric.metrics);
                            if (typeof metric.metrics === 'string') {
                                metric.metrics = JSON.parse(metric.metrics);
                            }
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
                report_date: metric.report_date || new Date().toISOString().split('T')[0],
                metrics: {
                    cpc: metric.metrics?.cpc || 0,
                    cpm: metric.metrics?.cpm || 0,
                    ctr: metric.metrics?.ctr || 0,
                    spend: metric.metrics?.spend || 0,
                    clicks: metric.metrics?.clicks || 0,
                    installs: metric.metrics?.installs || 0,
                    impressions: metric.metrics?.impressions || 0
                }
            }));

            setMetrics(parsedMetrics);
            setOriginalMetrics(JSON.parse(JSON.stringify(parsedMetrics)));
        } catch (error) {
            console.error('Error fetching metrics:', error);
            toast.error('Failed to fetch metrics');
            // Set default metrics if fetch fails
            setMetrics([defaultMetrics]);
            setOriginalMetrics([JSON.parse(JSON.stringify(defaultMetrics))]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleMetricsChange = (index: number, field: keyof Metrics['metrics'], value: any) => {
        const updatedMetrics = [...metrics];
        updatedMetrics[index] = {
            ...updatedMetrics[index],
            metrics: {
                ...updatedMetrics[index].metrics,
                [field]: value
            }
        };
        setMetrics(updatedMetrics);
    };

    const handleDateChange = (index: number, value: string) => {
        const updatedMetrics = [...metrics];
        updatedMetrics[index] = {
            ...updatedMetrics[index],
            report_date: value
        };
        setMetrics(updatedMetrics);
    };

    const addMetrics = () => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        const newMetricDate = new Date(yesterday);
        newMetricDate.setDate(yesterday.getDate() - metrics.length);

        const newMetrics = {
            ...defaultMetrics,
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
            // Save each metric
            for (const metric of metrics) {
                await updateManualMetrics(targetType, {
                    campaign_id: target.id,
                    report_date: metric.report_date,
                    metrics: metric.metrics
                });
            }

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
        setOriginalMetrics([]);
    };

    // Helper function to determine if target is a Campaign
    const isCampaign = (target: Campaign | AdSet): target is Campaign => {
        return 'campaign_id' in target;
    };

    // Helper function to get the display name based on target type
    const getDisplayName = (target: Campaign | AdSet | null): string => {
        if (!target) return '';
        return isCampaign(target) ? target.product_name : target.name;
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {target ? (
                            <div>
                                <span className="font-bold">
                                    {getDisplayName(target)}
                                </span>
                                <span className="text-sm text-muted-foreground ml-2">
                                    ({target.id})
                                </span>
                            </div>
                        ) : (
                            'Metrics'
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        View and edit metrics for this {target && (isCampaign(target) ? 'campaign' : 'ad set')}.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="py-8 text-center">Loading metrics...</div>
                ) : (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            <div>
                                <Label>ID</Label>
                                <div className="mt-1 p-2 bg-muted rounded-md">{target?.id}</div>
                            </div>
                            <div>
                                <Label>{target && (isCampaign(target) ? 'Product Name' : 'Name')}</Label>
                                <div className="mt-1 p-2 bg-muted rounded-md">
                                    {getDisplayName(target)}
                                </div>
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
                                                onChange={(e) => handleDateChange(index, e.target.value)}
                                                placeholder="Metrics Date"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`cpc-${index}`}>CPC</Label>
                                            <Input
                                                id={`cpc-${index}`}
                                                type="number"
                                                step="0.01"
                                                value={metric.metrics.cpc}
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
                                                value={metric.metrics.cpm}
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
                                                value={metric.metrics.ctr}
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
                                                value={metric.metrics.spend}
                                                onChange={(e) => handleMetricsChange(index, "spend", parseFloat(e.target.value))}
                                                placeholder="Spend"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`clicks-${index}`}>Clicks</Label>
                                            <Input
                                                id={`clicks-${index}`}
                                                type="number"
                                                value={metric.metrics.clicks}
                                                onChange={(e) => handleMetricsChange(index, "clicks", parseInt(e.target.value))}
                                                placeholder="Clicks"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`installs-${index}`}>Installs</Label>
                                            <Input
                                                id={`installs-${index}`}
                                                type="number"
                                                value={metric.metrics.installs}
                                                onChange={(e) => handleMetricsChange(index, "installs", parseInt(e.target.value))}
                                                placeholder="Installs"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor={`impressions-${index}`}>Impressions</Label>
                                            <Input
                                                id={`impressions-${index}`}
                                                type="number"
                                                value={metric.metrics.impressions}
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

TargetMetricsModal.displayName = 'TargetMetricsModal';

export default TargetMetricsModal; 