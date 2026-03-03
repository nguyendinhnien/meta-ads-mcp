"use client";
import { useState } from "react";

import {
  ActivityIcon,
  AreaChartIcon,
  BarChart3Icon,
  HashIcon,
  PlusIcon,
  SaveIcon,
  SettingsIcon,
  Share2Icon,
  TableIcon,
  Trash2Icon,
  TrendingUpIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { availableMetrics, visualizationTypes } from "@/constants/dashboard-constants";

import CustomWidget from "./CustomWidget";

export interface Widget {
  id: string;
  type: "line" | "bar" | "column" | "area" | "stacked-bar" | "combo" | "kpi" | "table";
  title: string;
  metrics: string[];
  breakdown?: "geo" | "platform" | "channel" | "campaign";
  width: "half" | "full";
}

export interface DashboardPreset {
  id: string;
  name: string;
  widgets: Widget[];
  createdAt: Date;
  isShared?: boolean;
}

const DEFAULT_WIDGETS: Widget[] = [
  { id: "w2", type: "line", title: "Spending Trend", metrics: ["spending"], breakdown: "channel", width: "half" },
  { id: "w3", type: "bar", title: "CPD by Geo", metrics: ["cpd"], breakdown: "geo", width: "half" },
];

const CustomDashboard = () => {
  const [widgets, setWidgets] = useState<Widget[]>(DEFAULT_WIDGETS);
  const [presets, setPresets] = useState<DashboardPreset[]>([]);
  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);
  const [isSavePresetOpen, setIsSavePresetOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [newWidget, setNewWidget] = useState<Partial<Widget>>({
    type: "line",
    title: "",
    metrics: [],
    breakdown: "geo",
    width: "half",
  });
  const [isManagePresetsOpen, setIsManagePresetsOpen] = useState(false);

  const handleAddWidget = () => {
    if (!newWidget.title || newWidget.metrics?.length === 0) {
      toast.error("Please fill in all required fields");
      return;
    }

    const widget: Widget = {
      id: `w${Date.now()}`,
      type: newWidget.type as Widget["type"],
      title: newWidget.title,
      metrics: newWidget.metrics || [],
      breakdown: newWidget.breakdown,
      width: newWidget.width as Widget["width"],
    };

    setWidgets((prev) => [...prev, widget]);
    setIsAddWidgetOpen(false);
    setNewWidget({ type: "line", title: "", metrics: [], breakdown: "geo", width: "half" });
    toast.success("Widget added");
  };

  const handleRemoveWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
    toast.success("Widget removed");
  };

  const handleSavePreset = () => {
    if (!presetName.trim()) {
      toast.error("Please enter a preset name");
      return;
    }

    const preset: DashboardPreset = {
      id: `p${Date.now()}`,
      name: presetName,
      widgets: [...widgets],
      createdAt: new Date(),
    };

    setPresets((prev) => [...prev, preset]);
    setIsSavePresetOpen(false);
    setPresetName("");
    toast.success("Preset saved");
  };

  const handleLoadPreset = (preset: DashboardPreset) => {
    setWidgets([...preset.widgets]);
    toast.success(`Loaded preset: ${preset.name}`);
  };

  const handleSharePreset = (preset: DashboardPreset) => {
    // In a real app, this would generate a shareable link
    const shareData = btoa(JSON.stringify(preset));
    navigator.clipboard.writeText(`${window.location.origin}/dashboard?preset=${shareData}`);
    toast.success("Share link copied to clipboard");
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
    toast.success("Preset deleted");
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "line":
        return <TrendingUpIcon className="h-4 w-4" />;
      case "bar":
      case "column":
        return <BarChart3Icon className="h-4 w-4" />;
      case "area":
        return <AreaChartIcon className="h-4 w-4" />;
      case "kpi":
        return <HashIcon className="h-4 w-4" />;
      case "table":
        return <TableIcon className="h-4 w-4" />;
      case "combo":
        return <ActivityIcon className="h-4 w-4" />;
      default:
        return <BarChart3Icon className="h-4 w-4" />;
    }
  };

  const toggleMetric = (metricId: string) => {
    setNewWidget((prev) => ({
      ...prev,
      metrics: prev.metrics?.includes(metricId)
        ? prev.metrics.filter((m) => m !== metricId)
        : [...(prev.metrics || []), metricId],
    }));
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-foreground/90 text-lg font-semibold">Custom Dashboard</h2>
          <Badge variant="outline" className="text-xs">
            {widgets.length} widgets
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {/* Add Widget */}
          <Dialog open={isAddWidgetOpen} onOpenChange={setIsAddWidgetOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <PlusIcon className="h-4 w-4" />
                Add Widget
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Widget</DialogTitle>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Widget Title</label>
                  <Input
                    value={newWidget.title}
                    onChange={(e) => setNewWidget((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., ROAS by Channel"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Visualization Type</label>
                  <Select
                    value={newWidget.type}
                    onValueChange={(v) => setNewWidget((prev) => ({ ...prev, type: v as Widget["type"] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {visualizationTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          <div className="flex items-center gap-2">
                            {getTypeIcon(type.id)}
                            {type.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Metrics</label>
                  <div className="bg-secondary/20 flex max-h-[120px] flex-wrap gap-1.5 overflow-y-auto rounded-md border p-2">
                    {availableMetrics.map((metric) => (
                      <Badge
                        key={metric.id}
                        variant={newWidget.metrics?.includes(metric.id) ? "default" : "outline"}
                        className="cursor-pointer text-xs"
                        onClick={() => toggleMetric(metric.id)}
                      >
                        {metric.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Breakdown By</label>
                  <Select
                    value={newWidget.breakdown}
                    onValueChange={(v) => setNewWidget((prev) => ({ ...prev, breakdown: v as Widget["breakdown"] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="geo">Geography</SelectItem>
                      <SelectItem value="platform">Platform</SelectItem>
                      <SelectItem value="channel">Channel</SelectItem>
                      <SelectItem value="campaign">Campaign</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Width</label>
                  <Select
                    value={newWidget.width}
                    onValueChange={(v) => setNewWidget((prev) => ({ ...prev, width: v as Widget["width"] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="half">Half Width</SelectItem>
                      <SelectItem value="full">Full Width</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddWidgetOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddWidget}>Add Widget</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Save Preset */}
          <Dialog open={isSavePresetOpen} onOpenChange={setIsSavePresetOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SaveIcon className="h-4 w-4" />
                Save View
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Save Dashboard Preset</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <Input
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name..."
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsSavePresetOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSavePreset}>Save</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Manage Presets */}
          <Dialog open={isManagePresetsOpen} onOpenChange={setIsManagePresetsOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <SettingsIcon className="h-4 w-4" />
                Presets
                {presets.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {presets.length}
                  </Badge>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Saved Presets</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                {presets.length === 0 ? (
                  <div className="text-muted-foreground py-8 text-center text-sm">No saved presets yet</div>
                ) : (
                  <div className="space-y-2">
                    {presets.map((preset) => (
                      <div
                        key={preset.id}
                        className="bg-secondary/30 border-border/50 flex items-center justify-between rounded-lg border p-3"
                      >
                        <div>
                          <p className="text-sm font-medium">{preset.name}</p>
                          <p className="text-muted-foreground text-xs">
                            {preset.widgets.length} widgets • {preset.createdAt.toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              handleLoadPreset(preset);
                              setIsManagePresetsOpen(false);
                            }}
                          >
                            Load
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleSharePreset(preset)}
                          >
                            <Share2Icon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive h-8 w-8"
                            onClick={() => handleDeletePreset(preset.id)}
                          >
                            <Trash2Icon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {widgets.map((widget) => (
          <div key={widget.id} className={`${widget.width === "full" ? "lg:col-span-2" : ""}`}>
            <CustomWidget widget={widget} onRemove={() => handleRemoveWidget(widget.id)} />
          </div>
        ))}

        {widgets.length === 0 && (
          <div className="border-border bg-card rounded-lg border p-12 text-center lg:col-span-2">
            <div className="text-muted-foreground">
              <BarChart3Icon className="mx-auto mb-3 h-12 w-12 opacity-50" />
              <p className="text-sm">No widgets yet. Click &quot;Add Widget&quot; to get started.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomDashboard;
