"use client";
import { useState } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { FakeCampaign } from "@/lib/types-rule";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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

interface CreateFakeCampaignModalProps {
  onSuccess: () => void;
}

export default function CreateFakeCampaignModal({ onSuccess }: CreateFakeCampaignModalProps) {
  const { createFakeCampaigns } = useApiRule();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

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
    enabled: true
  };

  const [formData, setFormData] = useState<Partial<FakeCampaign>>(defaultCampaign);

  const handleChange = (field: keyof FakeCampaign, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      // Add required fields if they're missing
      const campaignData = {
        ...formData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as FakeCampaign;

      await createFakeCampaigns(campaignData);
      toast.success("Fake campaign created successfully");
      setIsOpen(false);
      setFormData(defaultCampaign);
      onSuccess();
    } catch (error) {
      console.error("Error creating fake campaign:", error);
      toast.error("Failed to create fake campaign");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>Create Fake Campaign</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Fake Campaign</DialogTitle>
          <DialogDescription>
            Fill in the details to create a new fake campaign.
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Creating..." : "Create Campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
