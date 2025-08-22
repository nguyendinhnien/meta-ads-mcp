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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { calculateDerivedMetrics, generateRandomTargetMetrics } from "@/lib/rule-util";
import { FakeAd, FakeAdset, TargetMetrics } from "@/lib/types-rule";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ExternalToast, toast } from "sonner";

const toastOptions: ExternalToast = { position: "bottom-left" };

export interface CreateFakeAdModalRef {
  openModal: () => void;
}

interface CreateFakeAdModalProps {
  onSuccess?: () => void;
  initialData?: FakeAd;
  mode?: 'create' | 'edit' | 'clone';
  showButton?: boolean;
  workspaceId?: string;
  adAccountId?: string;
}

export const CreateFakeAdModal = forwardRef<CreateFakeAdModalRef, CreateFakeAdModalProps>(
  ({ onSuccess, initialData = null, mode = 'create', showButton = true, workspaceId = 'default-workspace-id', adAccountId = 'default-ad-account-id' }, ref) => {
    const { createFakeTarget, updateFakeTarget, getFakeAdsets } = useApiRule();
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // State for adsets dropdown
    const [adsets, setAdsets] = useState<FakeAdset[]>([]);
    const [adsetsPage, setAdsetsPage] = useState(1);
    const [hasMoreAdsets, setHasMoreAdsets] = useState(true);
    const [isLoadingAdsets, setIsLoadingAdsets] = useState(false);
    const adsetsContainerRef = useRef<HTMLDivElement>(null);

    // Default metrics data
    const defaultMetrics: TargetMetrics = generateRandomTargetMetrics();

    // Default values for a new fake ad
    const defaultAd: Partial<FakeAd> = {
      workspace_id: workspaceId,
      ad_account_id: adAccountId,
      ad_name: "Test_ad",
      adset_id: "Test_adset",
      status: "ACTIVE",
      metrics: [defaultMetrics],
    };

    // Initialize form data with initialData if provided (for edit/clone) or default values (for create)
    const [formData, setFormData] = useState<Partial<FakeAd>>(() => {
      if (initialData) {
        // For clone mode, remove the id to create a new ad
        if (mode === 'clone') {
          const { ad_id, ...rest } = initialData;
          return rest;
        }
        // For edit mode, use the initialData as is
        return initialData;
      }
      // For create mode, use the default ad
      return defaultAd;
    });

    // Expose the openModal method to parent components
    useImperativeHandle(ref, () => ({
      openModal: () => {
        // If it's the create modal, reset the form data to defaults
        if (mode === 'create') {
          setFormData(defaultAd);
        }
        setIsOpen(true);
      }
    }));

    // Update form data when initialData changes or when the modal is opened
    useEffect(() => {
      if (initialData) {
        // Deep copy metrics and calculate derived values
        const initialMetrics = (Array.isArray(initialData.metrics) ? initialData.metrics : []).map(m => ({
          ...m,
          ...calculateDerivedMetrics(m)
        }));

        // For clone mode, remove the id to create a new ad
        if (mode === 'clone') {
          const { ad_id, ...rest } = initialData;
          setFormData({
            ...rest,
            metrics: initialMetrics
          });
        } else {
          // For edit mode, use the initialData as is but with calculated metrics
          setFormData({
            ...initialData,
            metrics: initialMetrics
          });
        }
      } else if (mode === 'create') {
        // Calculate initial derived metrics for default ad
        const calculatedDefaultMetrics = calculateDerivedMetrics(defaultMetrics);
        const initialDefaultAd = {
          ...defaultAd,
          metrics: [{ ...defaultMetrics, ...calculatedDefaultMetrics }],
        };
        setFormData(initialDefaultAd);
      }
    }, [initialData, mode, isOpen]); // Add isOpen dependency

    const handleSubmit = async () => {
      setIsLoading(true);
      try {
        console.log("handleSubmit", formData);
        // Add required fields if they're missing
        const now = new Date().toISOString();
        const adData = {
          ...formData
        } as FakeAd;

        // For create and clone modes, add created_at
        if (mode === 'create' || mode === 'clone') {
          adData.created_at = now;
        }

        // Remove empty metrics array
        if (adData.metrics?.length === 0) {
          delete adData.metrics;
        }

        let successMessage;

        if (mode === 'edit' && initialData?.ad_id) {
          // Update existing ad
          await updateFakeTarget('ad', initialData.ad_id, adData);
          successMessage = "Fake ad updated successfully";
        } else {
          // Create new ad (for both create and clone modes)
          await createFakeTarget('ad', adData, workspaceId, adAccountId);
          successMessage = mode === 'clone'
            ? "Fake ad cloned successfully"
            : "Fake ad created successfully";
        }

        toast.success(successMessage, toastOptions);
        setIsOpen(false);
        setFormData(defaultAd);
        onSuccess?.();
      } catch (error) {
        console.error(`Error ${mode === 'edit' ? 'updating' : mode === 'clone' ? 'cloning' : 'creating'} fake ad:`, error);
        toast.error(`Failed to ${mode === 'edit' ? 'update' : mode === 'clone' ? 'clone' : 'create'} fake ad`, toastOptions);
      } finally {
        setIsLoading(false);
      }
    };

    const handleChange = (field: keyof FakeAd, value: any) => {
      setFormData(prev => ({
        ...prev,
        [field]: value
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
          toast.error('Invalid date format. Please use YYYY-MM-DD', toastOptions);
          return;
        }

        // Parse the date to validate it's a real date
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          toast.error('Invalid date. Please enter a valid date', toastOptions);
          return;
        }

        // Check if date is in the future
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (date > today) {
          toast.error('Cannot set metrics date in the future', toastOptions);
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
        toast.error('Failed to set metrics date', toastOptions);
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

    // Fetch adsets for the dropdown
    const fetchAdsets = async (page: number = 1, append: boolean = false) => {
      if (isLoadingAdsets) return;

      setIsLoadingAdsets(true);
      try {
        const response = await getFakeAdsets({
          page,
          page_size: 20,
          sort_by: "created_at",
          sort_order: "desc"
        });

        const newAdsets = response.items;
        setAdsets(prev => append ? [...prev, ...newAdsets] : newAdsets);
        setHasMoreAdsets(response.metadata.has_next);
        setAdsetsPage(page);
      } catch (error) {
        console.error('Failed to fetch adsets:', error);
        toast.error('Failed to load adsets', toastOptions);
      } finally {
        setIsLoadingAdsets(false);
      }
    };

    // Load adsets when modal opens
    useEffect(() => {
      if (isOpen) {
        fetchAdsets(1, false);
      }
    }, [isOpen]);

    // Handle scroll for infinite loading
    const handleAdsetsScroll = () => {
      if (!adsetsContainerRef.current || isLoadingAdsets || !hasMoreAdsets) return;

      const { scrollTop, scrollHeight, clientHeight } = adsetsContainerRef.current;
      if (scrollHeight - scrollTop <= clientHeight * 1.5) {
        fetchAdsets(adsetsPage + 1, true);
      }
    };

    return (
      <>
        {showButton && (
          <Button ref={buttonRef} onClick={() => setIsOpen(true)}>
            Create Ad
          </Button>
        )}

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {mode === 'create' ? 'Create Ad' : mode === 'edit' ? 'Edit Ad' : 'Clone Ad'}
              </DialogTitle>
              <DialogDescription>
                {mode === 'create'
                  ? 'Create a new ad with the following details.'
                  : mode === 'edit'
                    ? 'Edit the ad details below.'
                    : 'Clone the ad with the following details.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Ad Name</Label>
                  <Input
                    id="name"
                    value={formData.ad_name || ""}
                    onChange={(e) => handleChange("ad_name", e.target.value)}
                    placeholder="Enter ad name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adset_id">Ad Set</Label>
                  <Select
                    value={formData.adset_id || ''}
                    onValueChange={(value) => handleChange("adset_id", value)}
                  >
                    <SelectTrigger id="adset_id" className="w-full">
                      <SelectValue placeholder="Select an ad set" />
                    </SelectTrigger>
                    <SelectContent
                      ref={adsetsContainerRef}
                      onScroll={handleAdsetsScroll}
                      className="max-h-[300px]"
                    >
                      {adsets.map((adset) => (
                        <SelectItem key={adset.adset_id} value={adset.adset_id}>
                          {adset.adset_name + " - " + adset.adset_id}
                        </SelectItem>
                      ))}
                      {isLoadingAdsets && (
                        <div className="py-2 text-center text-sm text-muted-foreground">
                          Loading more ad sets...
                        </div>
                      )}
                      {!isLoadingAdsets && adsets.length === 0 && (
                        <div className="py-2 text-center text-sm text-muted-foreground">
                          No ad sets found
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
                    onValueChange={(value) => handleChange("status", value)}
                  >
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="PAUSED">Paused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Ad Metrics</h3>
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
                    No metrics added yet. Click Add Metrics to add ad metrics.
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit} disabled={isLoading}>
                  {isLoading
                    ? (mode === 'edit' ? "Updating..." : mode === 'clone' ? "Cloning..." : "Creating...")
                    : (mode === 'edit' ? "Update Ad" : mode === 'clone' ? "Clone Ad" : "Create Ad")
                  }
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
);

CreateFakeAdModal.displayName = 'CreateFakeAdModal';