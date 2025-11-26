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
import type {
  CreateOrUpdateReportRequest,
  ReportResponse,
  BudgetMetadata,
} from "@/components/layout/pages/budget-report/types-budget-report";
import { useEffect, useState } from "react";

interface BudgetReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: CreateOrUpdateReportRequest) => Promise<void>;
  metadata: BudgetMetadata | null;
  editingReport?: ReportResponse | null;
  defaultReportMonth: string;
}

export function BudgetReportDialog({
  open,
  onOpenChange,
  onSave,
  metadata,
  editingReport,
  defaultReportMonth,
}: BudgetReportDialogProps) {
  const [formData, setFormData] = useState<CreateOrUpdateReportRequest>({
    portal: "",
    platform: "",
    report_month: defaultReportMonth,
    gross_rev: 0,
    net_rev: 0,
    fb_app_install: 0,
    fb_boost_post: 0,
    google: 0,
    apple: 0,
    avow: 0,
    apploving: 0,
  });
  const [saving, setSaving] = useState(false);

  // Update form data when editing a report
  useEffect(() => {
    if (editingReport) {
      setFormData({
        portal: editingReport.portal,
        platform: editingReport.platform,
        report_month: `${editingReport.report_year}-${String(editingReport.report_month).padStart(2, "0")}`,
        gross_rev: editingReport.gross_rev,
        net_rev: editingReport.net_rev,
        fb_app_install: editingReport.fb_app_install,
        fb_boost_post: editingReport.fb_boost_post,
        google: editingReport.google,
        apple: editingReport.apple,
        avow: editingReport.avow,
        apploving: editingReport.apploving,
      });
    } else {
      setFormData({
        portal: "",
        platform: "",
        report_month: defaultReportMonth,
        gross_rev: 0,
        net_rev: 0,
        fb_app_install: 0,
        fb_boost_post: 0,
        google: 0,
        apple: 0,
        avow: 0,
        apploving: 0,
      });
    }
  }, [editingReport, defaultReportMonth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(formData);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to save report:", error);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof CreateOrUpdateReportRequest, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingReport ? "Edit Budget Report" : "Create Budget Report"}
          </DialogTitle>
          <DialogDescription>
            {editingReport
              ? "Update the budget report details below."
              : "Fill in the details to create a new budget report."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Portal and Platform */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="portal">Portal *</Label>
                <Select
                  value={formData.portal}
                  onValueChange={(value) => updateField("portal", value)}
                  disabled={!!editingReport}
                >
                  <SelectTrigger id="portal">
                    <SelectValue placeholder="Select portal" />
                  </SelectTrigger>
                  <SelectContent>
                    {metadata?.portals.map((portal) => (
                      <SelectItem key={portal} value={portal}>
                        {portal}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="platform">Platform *</Label>
                <Select
                  value={formData.platform}
                  onValueChange={(value) => updateField("platform", value)}
                  disabled={!!editingReport}
                >
                  <SelectTrigger id="platform">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {metadata?.platforms.map((platform) => (
                      <SelectItem key={platform.key} value={platform.key}>
                        {platform.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Report Month */}
            <div className="space-y-2">
              <Label htmlFor="report_month">Report Month (YYYY-MM) *</Label>
              <Input
                id="report_month"
                type="text"
                placeholder="2025-11"
                value={formData.report_month}
                onChange={(e) => updateField("report_month", e.target.value)}
                pattern="\d{4}-\d{2}"
                disabled={!!editingReport}
                required
              />
            </div>

            {/* Revenue Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gross_rev">Gross Revenue *</Label>
                <Input
                  id="gross_rev"
                  type="number"
                  step="0.01"
                  value={formData.gross_rev}
                  onChange={(e) => updateField("gross_rev", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="net_rev">Net Revenue *</Label>
                <Input
                  id="net_rev"
                  type="number"
                  step="0.01"
                  value={formData.net_rev}
                  onChange={(e) => updateField("net_rev", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>

            {/* Marketing Spend Fields */}
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Marketing Spend</h4>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fb_app_install">FB - App Install *</Label>
                <Input
                  id="fb_app_install"
                  type="number"
                  step="0.01"
                  value={formData.fb_app_install}
                  onChange={(e) => updateField("fb_app_install", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fb_boost_post">FB - Boost Post *</Label>
                <Input
                  id="fb_boost_post"
                  type="number"
                  step="0.01"
                  value={formData.fb_boost_post}
                  onChange={(e) => updateField("fb_boost_post", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="google">Google *</Label>
                <Input
                  id="google"
                  type="number"
                  step="0.01"
                  value={formData.google}
                  onChange={(e) => updateField("google", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apple">Apple *</Label>
                <Input
                  id="apple"
                  type="number"
                  step="0.01"
                  value={formData.apple}
                  onChange={(e) => updateField("apple", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="avow">Avow *</Label>
                <Input
                  id="avow"
                  type="number"
                  step="0.01"
                  value={formData.avow}
                  onChange={(e) => updateField("avow", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apploving">Apploving *</Label>
                <Input
                  id="apploving"
                  type="number"
                  step="0.01"
                  value={formData.apploving}
                  onChange={(e) => updateField("apploving", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !formData.portal || !formData.platform}>
              {saving ? "Saving..." : editingReport ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
