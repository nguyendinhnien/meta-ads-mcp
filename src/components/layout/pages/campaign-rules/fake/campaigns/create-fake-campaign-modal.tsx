"use client";
import { useState, forwardRef, useImperativeHandle, useEffect } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { FakeCampaign, CampaignMetrics } from "@/lib/types-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export interface CreateFakeCampaignModalRef {
  openModal: () => void;
}

interface CreateFakeCampaignModalProps {
  onSuccess: () => void;
  initialData?: FakeCampaign;
  mode?: 'create' | 'edit' | 'clone';
  showButton?: boolean; // Whether to show the trigger button
}

const CreateFakeCampaignModal = forwardRef<CreateFakeCampaignModalRef, CreateFakeCampaignModalProps>(({ onSuccess, initialData, mode = 'create', showButton = true }, ref) => {
  const { createFakeCampaigns, updateFakeCampaign } = useApiRule();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Expose the openModal method to parent components
  useImperativeHandle(ref, () => ({
    openModal: () => {
      // If it's the create modal, reset the form data to defaults
      if (mode === 'create') {
        setFormData(defaultCampaign);
      }
      setIsOpen(true);
    }
  }));

  // Determine button text and dialog title based on mode
  const buttonText = {
    create: 'Create Fake Campaign',
    edit: 'Edit',
    clone: 'Clone'
  }[mode];

  const dialogTitle = {
    create: 'Create Fake Campaign',
    edit: 'Edit Fake Campaign',
    clone: 'Clone Fake Campaign'
  }[mode];

  // Default metrics data
  const defaultMetrics: CampaignMetrics = {
    cpc: 0, // Calculated
    cpm: 0, // Calculated
    ctr: 0, // Calculated
    cpi: 0, // Calculated
    spend: 0,
    clicks: 0,
    installs: 0,
    impressions: 0,
    reach: 0,
    frequency: 0,
    date: "2025-04-15"
  };

  // Default values for a new fake campaign
  const defaultCampaign: Partial<FakeCampaign> = {
    product_name: "test_product",
    product_code: "test_code",
    plan_code: "test_plan",
    platform: "AND",
    campaign_type: "test_type",
    app_code: "test_app",
    target_code: "test_taget",
    date_created: new Date().toISOString().split('T')[0],
    is_youtube: false,
    country_code: "VN",
    is_appsflyer: false,
    is_active: true,
    is_campaign_budget: true,
    note: "",
    objective: "REACH",
    primary_attribution: "",
    budget_remaining: 1000,
    buying_type: "AUCTION",
    status: "ACTIVE",
    enabled: true,
    metrics: [],
    daily_budget: 10.0,
  };

  // Initialize form data with initialData if provided (for edit/clone) or default values (for create)
  const [formData, setFormData] = useState<Partial<FakeCampaign>>(() => {
    if (initialData) {
      // For clone mode, remove the id to create a new campaign
      if (mode === 'clone') {
        const { id, ...rest } = initialData;
        return rest;
      }
      // For edit mode, use the initialData as is
      return initialData;
    }
    // For create mode, use the default campaign
    return defaultCampaign;
  });

  // Helper function to calculate derived metrics
  const calculateDerivedMetrics = (metric: CampaignMetrics): Partial<CampaignMetrics> => {
    const spend = Number(metric.spend) || 0;
    const clicks = Number(metric.clicks) || 0;
    const impressions = Number(metric.impressions) || 0;
    const installs = Number(metric.installs) || 0;

    const cpc = clicks > 0 ? spend / clicks : 0;
    const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0;
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0; // Percentage
    const cpi = installs > 0 ? spend / installs : 0;

    return { cpc, cpm, ctr, cpi };
  };

  // Update form data when initialData changes or when the modal is opened
  useEffect(() => {
    if (initialData) {
      // Deep copy metrics and calculate derived values
      const initialMetrics = (Array.isArray(initialData.metrics) ? initialData.metrics : []).map(m => ({
        ...m,
        ...calculateDerivedMetrics(m)
      }));

      // For clone mode, remove the id to create a new campaign
      if (mode === 'clone') {
        const { id, ...rest } = initialData;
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
      // Calculate initial derived metrics for default campaign
      const calculatedDefaultMetrics = calculateDerivedMetrics(defaultMetrics);
      const initialDefaultCampaign = {
        ...defaultCampaign,
        metrics: [{ ...defaultMetrics, ...calculatedDefaultMetrics }],
      };
      setFormData(initialDefaultCampaign);
    }
  }, [initialData, mode, isOpen]); // Add isOpen dependency

  const handleChange = (field: keyof FakeCampaign, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMetricsChange = (index: number, field: keyof CampaignMetrics, value: any) => {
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

        const derived = calculateDerivedMetrics(metricForCalc as CampaignMetrics); // Cast needed as we temporarily use 0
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

      // Calculate derived metrics for the new default entry
      const calculatedDefaults = calculateDerivedMetrics(defaultMetrics);

      const newMetrics = {
        ...defaultMetrics,
        ...calculatedDefaults, // Include calculated values
        date: newDate.toISOString().split('T')[0]
      };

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

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      console.log("handleSubmit", formData);
      // Add required fields if they're missing
      const now = new Date().toISOString();
      const campaignData = {
        ...formData,
        updated_at: now
      } as FakeCampaign;

      // For create and clone modes, add created_at and set note = product_name
      if (mode === 'create' || mode === 'clone') {
        campaignData.created_at = now;
        campaignData.note = campaignData.product_name;
      }

      if (campaignData.metrics?.length === 0) {
        campaignData.metrics = undefined;
      }

      let successMessage;

      if (mode === 'edit' && initialData?.id) {
        // Update existing campaign
        await updateFakeCampaign(initialData.id, campaignData);
        successMessage = "Fake campaign updated successfully";
      } else {
        // Create new campaign (for both create and clone modes)
        await createFakeCampaigns(campaignData);
        successMessage = mode === 'clone'
          ? "Fake campaign cloned successfully"
          : "Fake campaign created successfully";
      }

      toast.success(successMessage);
      setIsOpen(false);
      setFormData(defaultCampaign);
      onSuccess();
    } catch (error) {
      console.error(`Error ${mode === 'edit' ? 'updating' : mode === 'clone' ? 'cloning' : 'creating'} fake campaign:`, error);
      toast.error(`Failed to ${mode === 'edit' ? 'update' : mode === 'clone' ? 'clone' : 'create'} fake campaign`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {showButton && (
        <DialogTrigger asChild>
          <Button>{buttonText}</Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            {mode === 'edit' ? 'Edit the details of this fake campaign.' :
              mode === 'clone' ? 'Create a new campaign based on an existing one.' :
                'Fill in the details to create a new fake campaign.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="product_name">Campaign Name</Label>
              <Input
                id="product_name"
                value={formData.product_name || ""}
                onChange={(e) => handleChange("product_name", e.target.value)}
                placeholder="Campaign Name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product_code">Product Code</Label>
              <Input
                id="product_code"
                value={formData.product_code || ""}
                onChange={(e) => handleChange("product_code", e.target.value)}
                placeholder="Product Code"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="platform">Platform</Label>
              <Select
                value={formData.platform || ""}
                onValueChange={(value) => handleChange("platform", value)}
              >
                <SelectTrigger id="platform">
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AND">Android</SelectItem>
                  <SelectItem value="ios">IOS</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="campaign_type">Campaign Type</Label>
              <Input
                id="campaign_type"
                value={formData.campaign_type || ""}
                onChange={(e) => handleChange("campaign_type", e.target.value)}
                placeholder="Campaign Type"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="country_code">Country</Label>
              <Input
                id="country_code"
                value={formData.country_code || ""}
                onChange={(e) => handleChange("country_code", e.target.value)}
                placeholder="Country code"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="objective">Objective</Label>
              <Input
                id="objective"
                value={formData.objective || ""}
                onChange={(e) => handleChange("objective", e.target.value)}
                placeholder="Objective"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status || ""}
                onValueChange={(value) => handleChange("status", value)}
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
              <Label htmlFor="budget_remaining">Budget Remaining</Label>
              <Input
                id="budget_remaining"
                type="number"
                value={formData.budget_remaining || 0}
                onChange={(e) => handleChange("budget_remaining", parseFloat(e.target.value))}
                placeholder="Budget Remaining"
              />
            </div>
          </div>

          {/* Daily Budget - Placed outside the 2-column grid */}
          <div className="space-y-2 mt-4"> {/* Added mt-4 for spacing */}
            <Label htmlFor="daily_budget">Daily Budget</Label>
            <Input
              id="daily_budget"
              type="number"
              step="0.01"
              value={formData.daily_budget || 0}
              onChange={(e) => handleChange("daily_budget", parseFloat(e.target.value))}
              placeholder="Daily Budget"
            />
          </div>

          <div className="space-y-4 mt-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Campaign Metrics</h3>
              <Button type="button" variant="outline" size="sm" onClick={addMetrics}>
                Add Metrics
              </Button>
            </div>

            {/* Render metrics if available */}
            {formData.metrics && formData.metrics.length > 0 ? formData.metrics.map((metric, index) => (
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
                      className="bg-muted" // Style as read-only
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
                      value={metric.ctr?.toFixed(2) || '0.00'} // Display as percentage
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

                  {/* Commented out old direct inputs for CPC, CPM, CTR */}
                  {/*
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
                   */}

                </div>
              </div>
            )) : (
              <div className="text-center py-4 text-muted-foreground">
                No metrics added yet. Click Add Metrics to add campaign metrics.
              </div>
            )
            }
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading
              ? (mode === 'edit' ? "Updating..." : mode === 'clone' ? "Cloning..." : "Creating...")
              : (mode === 'edit' ? "Update Campaign" : mode === 'clone' ? "Clone Campaign" : "Create Campaign")
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

CreateFakeCampaignModal.displayName = 'CreateFakeCampaignModal';

export default CreateFakeCampaignModal;
