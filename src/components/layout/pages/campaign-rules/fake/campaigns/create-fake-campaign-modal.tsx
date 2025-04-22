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
    cpc: 1.12,
    cpm: 18.44,
    ctr: 0.0213,
    spend: 58.03,
    clicks: 338,
    installs: 28,
    impressions: 6539,
    date: "2025-04-15"
  };

  // Default values for a new fake campaign
  const defaultCampaign: Partial<FakeCampaign> = {
    product_name: "test_product",
    product_code: "test_code",
    plan_code: "test_plan",
    platform: "facebook",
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

  // Update form data when initialData changes or when the modal is opened
  useEffect(() => {
    if (initialData) {
      const metricsArray = Array.isArray(initialData.metrics) ? initialData.metrics : [];

      // For clone mode, remove the id to create a new campaign
      if (mode === 'clone') {
        const { id, ...rest } = initialData;
        setFormData({
          ...rest,
          metrics: metricsArray
        });
      } else {
        // For edit mode, use the initialData as is
        setFormData({
          ...initialData,
          metrics: metricsArray
        });
      }
    }
  }, [initialData, mode, isOpen]);

  const handleChange = (field: keyof FakeCampaign, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMetricsChange = (index: number, field: keyof CampaignMetrics, value: any) => {
    setFormData(prev => {
      // Create a copy of the metrics array or initialize it if it doesn't exist
      const metrics = prev.metrics ? [...prev.metrics] : [];

      // Update the metrics object at the specified index or create a new one if it doesn't exist
      const updatedMetrics = metrics[index] ? { ...metrics[index], [field]: value } : { ...defaultMetrics, [field]: value };
      metrics[index] = updatedMetrics;

      return {
        ...prev,
        metrics
      };
    });
  };

  const addMetrics = () => {
    setFormData(prev => {
      const metrics = prev.metrics ? [...prev.metrics] : [];
      // Create a new metrics entry with default values but a different date
      const today = new Date();
      const newDate = new Date(today);
      // Calculate days to subtract: 1 for the first click (yesterday), 2 for the second, etc.
      const daysToSubtract = metrics.length + 1;
      newDate.setDate(today.getDate() - daysToSubtract);

      const newMetrics = {
        ...defaultMetrics,
        date: newDate.toISOString().split('T')[0]
      };

      // Add new metrics at the beginning of the array
      return {
        ...prev,
        metrics: [newMetrics, ...metrics]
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
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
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
                  <div className="space-y-2">
                    <Label htmlFor={`metrics_date-${index}`}>Metrics Date</Label>
                    <Input
                      id={`metrics_date-${index}`}
                      type="date"
                      value={metric.date}
                      onChange={(e) => handleMetricsChange(index, "date", e.target.value)}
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

                  {/* <div className="space-y-2">
                    <Label htmlFor={`cpi-${index}`}>CPI</Label>
                    <Input
                      id={`cpi-${index}`}
                      type="number"
                      step="0.01"
                      value={metric.cpi}
                      onChange={(e) => handleMetricsChange(index, "cpi", parseFloat(e.target.value))}
                      placeholder="CPI"
                    />
                  </div> */}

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
