"use client";
import { forwardRef, useImperativeHandle, useState, useRef, useEffect } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { FakeAdset, TargetMetrics, FakeCampaign, PaginatedResponse } from "@/lib/types-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { calculateDerivedMetrics, generateRandomTargetMetrics } from "@/lib/rule-util";

export interface CreateFakeAdsetModalRef {
    openModal: () => void;
}

interface CreateFakeAdsetModalProps {
    onSuccess?: () => void;
    initialData?: FakeAdset | null;
    mode?: 'create' | 'edit' | 'clone';
    showButton?: boolean;
}

export const CreateFakeAdsetModal = forwardRef<CreateFakeAdsetModalRef, CreateFakeAdsetModalProps>(
    ({ onSuccess, initialData = null, mode = 'create', showButton = true }, ref) => {
        const { createFakeAdsets, updateFakeAdset, getFakeCampaigns } = useApiRule();
        const [isOpen, setIsOpen] = useState(false);
        const [isLoading, setIsLoading] = useState(false);
        const buttonRef = useRef<HTMLButtonElement>(null);

        // State for campaigns dropdown
        const [campaigns, setCampaigns] = useState<FakeCampaign[]>([]);
        const [campaignsPage, setCampaignsPage] = useState(1);
        const [hasMoreCampaigns, setHasMoreCampaigns] = useState(true);
        const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);
        const campaignsContainerRef = useRef<HTMLDivElement>(null);

        // Default metrics data
        const defaultMetrics: TargetMetrics = generateRandomTargetMetrics();

        const [formData, setFormData] = useState<Partial<FakeAdset>>({
            name: "Test_adset",
            campaign_id: "Test_campaign",
            status: "ACTIVE",
            daily_budget: 100,
            lifetime_budget: 10,
            billing_event: "IMPRESSIONS",
            optimization_goal: "REACH",
            targeting: {
                platform: "facebook",
                age_min: 18,
                age_max: 65,
                genders: ["male", "female"],
                locations: [],
                interests: [],
                behaviors: [],
                custom_audiences: [],
                excluded_custom_audiences: [],
                lookalike_audiences: [],
                excluded_lookalike_audiences: [],
            },
            metrics: [defaultMetrics],
            start_time: new Date().toISOString().slice(0, 16), // Current date and time in YYYY-MM-DDThh:mm format
            end_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16) // 7 days from now
        });

        useImperativeHandle(ref, () => ({
            openModal: () => {
                if (initialData) {
                    // For clone mode, remove the id to create a new ad set
                    if (mode === 'clone') {
                        const { id, ...rest } = initialData;
                        setFormData({
                            ...rest,
                            metrics: rest.metrics && rest.metrics.length > 0
                                ? rest.metrics.map((metric: any) => ({
                                    ...defaultMetrics,
                                    ...metric
                                }))
                                : [defaultMetrics]
                        });
                    } else {
                        // For edit mode, use the initialData as is
                        setFormData({
                            ...initialData,
                            metrics: initialData.metrics && initialData.metrics.length > 0
                                ? initialData.metrics.map((metric: any) => ({
                                    ...defaultMetrics,
                                    ...metric
                                }))
                                : [defaultMetrics]
                        });
                    }
                } else {
                    setFormData({
                        name: "Test_adset",
                        campaign_id: "Test_campaign",
                        status: "ACTIVE",
                        daily_budget: 100,
                        lifetime_budget: 10,
                        billing_event: "IMPRESSIONS",
                        optimization_goal: "REACH",
                        targeting: {
                            platform: "facebook",
                            age_min: 18,
                            age_max: 65,
                            genders: ["male", "female"],
                            locations: [],
                            interests: [],
                            behaviors: [],
                            custom_audiences: [],
                            excluded_custom_audiences: [],
                            lookalike_audiences: [],
                            excluded_lookalike_audiences: [],
                        },
                        metrics: [defaultMetrics]
                    });
                }
                setIsOpen(true);
            }
        }));

        const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            setIsLoading(true);

            try {
                // Calculate derived metrics for all metrics entries
                const updatedFormData = {
                    ...formData,
                    metrics: formData.metrics?.map((metric: any) => ({
                        ...metric,
                        ...calculateDerivedMetrics(metric as TargetMetrics)
                    }))
                };

                if (mode === 'create' || mode === 'clone') {
                    await createFakeAdsets(updatedFormData as FakeAdset);
                    toast.success('Ad set created successfully');
                } else {
                    if (!formData.id) {
                        throw new Error('Ad set ID is required for editing');
                    }
                    await updateFakeAdset(formData.id, updatedFormData as FakeAdset);
                    toast.success('Ad set updated successfully');
                }
                setIsOpen(false);
                onSuccess?.();
            } catch (error) {
                console.error('Failed to save ad set:', error);
                toast.error('Failed to save ad set');
            } finally {
                setIsLoading(false);
            }
        };

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const { name, value } = e.target;
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        };

        const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const { name, value } = e.target;
            setFormData(prev => ({
                ...prev,
                [name]: parseFloat(value) || 0
            }));
        };

        const handleSelectChange = (name: string, value: string) => {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        };

        const handleMetricsChange = (index: number, field: keyof TargetMetrics, value: any) => {
            setFormData(prev => {
                const metrics = prev.metrics ? [...prev.metrics] : [];
                if (!metrics[index]) {
                    metrics[index] = { ...defaultMetrics };
                }

                // Parse the input value, defaulting to null if empty or invalid
                let parsedValue: number | null;
                if (value === '') {
                    parsedValue = null; // Allow empty input field
                } else {
                    const num = (field === 'spend' || field === 'frequency' || field === 'cpc' || field === 'cpm' || field === 'ctr' || field === 'cpi')
                        ? parseFloat(value)
                        : parseInt(value, 10);
                    parsedValue = isNaN(num) ? null : num; // Keep null if parsing fails
                }

                // Create the updated metric object with the parsed value (or null)
                const updatedMetric = { ...metrics[index], [field]: parsedValue };

                // Recalculate derived metrics using 0 for null/invalid inputs
                if (['spend', 'clicks', 'impressions', 'installs'].includes(field)) {
                    // Pass a temporary object with 0 for null values to the calculation function
                    const metricForCalc = { ...updatedMetric };
                    if (metricForCalc.spend === null) metricForCalc.spend = 0;
                    if (metricForCalc.clicks === null) metricForCalc.clicks = 0;
                    if (metricForCalc.impressions === null) metricForCalc.impressions = 0;
                    if (metricForCalc.installs === null) metricForCalc.installs = 0;

                    const derived = calculateDerivedMetrics(metricForCalc as TargetMetrics);
                    Object.assign(updatedMetric, derived);
                }

                // Update the metrics array in the state
                metrics[index] = updatedMetric;

                return {
                    ...prev,
                    metrics
                };
            });
        };

        const handleChangeMetricsDate = (index: number, value: string) => {
            try {
                // Validate date format (YYYY-MM-DD)
                const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
                if (!dateRegex.test(value)) {
                    toast.error('Invalid date format. Please use YYYY-MM-DD');
                    return;
                }

                // Parse the date to validate it's a real date
                const date = new Date(value);
                if (isNaN(date.getTime())) {
                    toast.error('Invalid date. Please enter a valid date');
                    return;
                }

                // Check if date is in the future
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                if (date > today) {
                    toast.error('Cannot set metrics date in the future');
                    return;
                }

                // Format date to YYYY-MM-DD
                const formattedDate = date.toISOString().split('T')[0];

                // Update metrics with new date
                setFormData(prev => {
                    const metrics = prev.metrics ? [...prev.metrics] : [];
                    if (!metrics[index]) {
                        metrics[index] = { ...defaultMetrics };
                    }

                    metrics[index] = {
                        ...metrics[index],
                        date: formattedDate
                    };

                    return {
                        ...prev,
                        metrics
                    };
                });
            } catch (error) {
                toast.error('Failed to set metrics date');
            }
        };

        const addMetrics = () => {
            setFormData(prev => {
                const metrics = prev.metrics ? [...prev.metrics] : [];
                const today = new Date();
                const newDate = new Date(today);
                const daysToSubtract = metrics.length + 1;
                newDate.setDate(today.getDate() - daysToSubtract);

                // Generate random metrics for the new entry
                const newMetrics = generateRandomTargetMetrics();

                return {
                    ...prev,
                    metrics: [newMetrics, ...metrics] // Add new metrics at the beginning
                };
            });
        };

        const removeMetrics = (index: number) => {
            setFormData(prev => {
                const metrics = prev.metrics ? [...prev.metrics] : [];
                metrics.splice(index, 1);

                return {
                    ...prev,
                    metrics
                };
            });
        };

        // Fetch campaigns for the dropdown
        const fetchCampaigns = async (page: number = 1, append: boolean = false) => {
            if (isLoadingCampaigns) return;

            setIsLoadingCampaigns(true);
            try {
                const response = await getFakeCampaigns({
                    page,
                    page_size: 20,
                    sort_by: "created_at",
                    sort_order: "desc"
                });

                const newCampaigns = response.items;
                setCampaigns(prev => append ? [...prev, ...newCampaigns] : newCampaigns);
                setHasMoreCampaigns(response.metadata.has_next);
                setCampaignsPage(page);
            } catch (error) {
                console.error('Failed to fetch campaigns:', error);
                toast.error('Failed to load campaigns');
            } finally {
                setIsLoadingCampaigns(false);
            }
        };

        // Load campaigns when modal opens
        useEffect(() => {
            if (isOpen) {
                fetchCampaigns(1, false);
            }
        }, [isOpen]);

        // Handle scroll for infinite loading
        const handleCampaignsScroll = () => {
            if (!campaignsContainerRef.current || isLoadingCampaigns || !hasMoreCampaigns) return;

            const { scrollTop, scrollHeight, clientHeight } = campaignsContainerRef.current;
            if (scrollHeight - scrollTop <= clientHeight * 1.5) {
                fetchCampaigns(campaignsPage + 1, true);
            }
        };

        return (
            <>
                {showButton && (
                    <Button ref={buttonRef} onClick={() => setIsOpen(true)}>
                        Create Ad Set
                    </Button>
                )}

                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {mode === 'create' ? 'Create Ad Set' : mode === 'edit' ? 'Edit Ad Set' : 'Clone Ad Set'}
                            </DialogTitle>
                            <DialogDescription>
                                {mode === 'create'
                                    ? 'Create a new ad set with the following details.'
                                    : mode === 'edit'
                                        ? 'Edit the ad set details below.'
                                        : 'Clone the ad set with the following details.'}
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Ad Set Name</Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        value={formData.name || ''}
                                        onChange={handleChange}
                                        placeholder="Enter ad set name"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="campaign_id">Campaign</Label>
                                    <Select
                                        value={formData.campaign_id || ''}
                                        onValueChange={(value) => handleSelectChange("campaign_id", value)}
                                    >
                                        <SelectTrigger id="campaign_id" className="w-full">
                                            <SelectValue placeholder="Select a campaign" />
                                        </SelectTrigger>
                                        <SelectContent
                                            ref={campaignsContainerRef}
                                            onScroll={handleCampaignsScroll}
                                            className="max-h-[300px]"
                                        >
                                            {campaigns.map((campaign) => (
                                                <SelectItem key={campaign.id} value={campaign.id}>
                                                    {campaign.product_name + " - " + campaign.id}
                                                </SelectItem>
                                            ))}
                                            {isLoadingCampaigns && (
                                                <div className="py-2 text-center text-sm text-muted-foreground">
                                                    Loading more campaigns...
                                                </div>
                                            )}
                                            {!isLoadingCampaigns && campaigns.length === 0 && (
                                                <div className="py-2 text-center text-sm text-muted-foreground">
                                                    No campaigns found
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="status">Status</Label>
                                    <Select
                                        value={formData.status || "ACTIVE"}
                                        onValueChange={(value) => handleSelectChange("status", value)}
                                    >
                                        <SelectTrigger id="status">
                                            <SelectValue placeholder="Select status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ACTIVE">Active</SelectItem>
                                            <SelectItem value="PAUSED">Paused</SelectItem>
                                            <SelectItem value="DELETED">Deleted</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="billing_event">Billing Event</Label>
                                    <Select
                                        value={formData.billing_event || "IMPRESSIONS"}
                                        onValueChange={(value) => handleSelectChange("billing_event", value)}
                                    >
                                        <SelectTrigger id="billing_event">
                                            <SelectValue placeholder="Select billing event" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="IMPRESSIONS">Impressions</SelectItem>
                                            <SelectItem value="LINK_CLICKS">Link Clicks</SelectItem>
                                            <SelectItem value="REACH">Reach</SelectItem>
                                            <SelectItem value="VIDEO_VIEWS">Video Views</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="optimization_goal">Optimization Goal</Label>
                                    <Select
                                        value={formData.optimization_goal || "REACH"}
                                        onValueChange={(value) => handleSelectChange("optimization_goal", value)}
                                    >
                                        <SelectTrigger id="optimization_goal">
                                            <SelectValue placeholder="Select optimization goal" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="REACH">Reach</SelectItem>
                                            <SelectItem value="LINK_CLICKS">Link Clicks</SelectItem>
                                            <SelectItem value="VIDEO_VIEWS">Video Views</SelectItem>
                                            <SelectItem value="APP_INSTALLS">App Installs</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="daily_budget">Daily Budget</Label>
                                    <Input
                                        id="daily_budget"
                                        name="daily_budget"
                                        type="number"
                                        value={formData.daily_budget || 0}
                                        onChange={handleNumberChange}
                                        placeholder="Enter daily budget"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="lifetime_budget">Lifetime Budget</Label>
                                    <Input
                                        id="lifetime_budget"
                                        name="lifetime_budget"
                                        type="number"
                                        value={formData.lifetime_budget || 0}
                                        onChange={handleNumberChange}
                                        placeholder="Enter lifetime budget"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="start_time">Start Time</Label>
                                    <Input
                                        id="start_time"
                                        name="start_time"
                                        type="datetime-local"
                                        value={formData.start_time || ''}
                                        onChange={handleChange}
                                        placeholder="Select start time"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="end_time">End Time</Label>
                                    <Input
                                        id="end_time"
                                        name="end_time"
                                        type="datetime-local"
                                        value={formData.end_time || ''}
                                        onChange={handleChange}
                                        placeholder="Select end time"
                                    />
                                </div>
                            </div>

                            <div className="space-y-4 mt-4">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-lg font-medium">Ad Set Metrics</h3>
                                    <Button type="button" variant="outline" size="sm" onClick={addMetrics}>
                                        Add Metrics
                                    </Button>
                                </div>

                                {/* Render metrics if available */}
                                {formData.metrics && formData.metrics.length > 0 ? formData.metrics.map((metric: any, index: number) => (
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
                                                    value={metric.date || ""}
                                                    onChange={(e) => handleChangeMetricsDate(index, e.target.value)}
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
                                                    onChange={(e) => handleMetricsChange(index, "spend", e.target.value)}
                                                    placeholder="Spend"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor={`clicks-${index}`}>Clicks</Label>
                                                <Input
                                                    id={`clicks-${index}`}
                                                    type="number"
                                                    value={metric.clicks ?? ''}
                                                    onChange={(e) => handleMetricsChange(index, "clicks", e.target.value)}
                                                    placeholder="Clicks"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor={`impressions-${index}`}>Impressions</Label>
                                                <Input
                                                    id={`impressions-${index}`}
                                                    type="number"
                                                    value={metric.impressions ?? ''}
                                                    onChange={(e) => handleMetricsChange(index, "impressions", e.target.value)}
                                                    placeholder="Impressions"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor={`installs-${index}`}>Installs</Label>
                                                <Input
                                                    id={`installs-${index}`}
                                                    type="number"
                                                    value={metric.installs ?? ''}
                                                    onChange={(e) => handleMetricsChange(index, "installs", e.target.value)}
                                                    placeholder="Installs"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor={`reach-${index}`}>Reach</Label>
                                                <Input
                                                    id={`reach-${index}`}
                                                    type="number"
                                                    value={metric.reach ?? ''}
                                                    onChange={(e) => handleMetricsChange(index, "reach", e.target.value)}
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
                                                    onChange={(e) => handleMetricsChange(index, "frequency", e.target.value)}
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
                                                    value={metric.cpi?.toFixed(2) || '0.00'}
                                                    readOnly
                                                    className="bg-muted"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-4 text-muted-foreground">
                                        No metrics added yet. Click Add Metrics to add ad set metrics.
                                    </div>
                                )}
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsOpen(false)}
                                    disabled={isLoading}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? 'Saving...' : mode === 'create' ? 'Create' : mode === 'edit' ? 'Save Changes' : 'Clone'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </>
        );
    }
);

// Add displayName here
CreateFakeAdsetModal.displayName = 'CreateFakeAdsetModal';

// Removed default export if this is the intended named export
// export default CreateFakeAdsetModal; // Remove or comment out if not needed 