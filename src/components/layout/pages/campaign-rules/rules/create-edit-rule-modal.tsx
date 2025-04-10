"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { Rule, RuleCreateInput, RuleCondition, RuleAction } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";
import { cn } from "@/lib/utils";

interface CreateEditRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (rule: Rule) => void;
  initialData?: Rule;
  mode: 'create' | 'edit' | 'clone';
}

export default function CreateEditRuleModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  mode,
}: CreateEditRuleModalProps) {
  const defaultValues: RuleCreateInput = useMemo(() => ({
    name: "",
    description: "",
    conditions: [{
      metric: "cpi",
      operator: ">",
      value: 0
    }],
    actions: [{
      target: "",
      type: "",
      value: 0.00
    }],
    max_change: 0.00,
    cooldown_period: 3600,
    enabled: false,
    frequency: 3600,
    execution_type: "APPROVAL",
    schedule_config: null,
    campaign_filter_mode: "MANUAL",
    campaign_filter_config: null,
    campaign_filter_include: null,
    campaign_filter_exclude: null,
  }), []);

  const defaultCampaignFilterConfig = useMemo(() => ({
    name_contains: [],
    platform_in: [],
    status_in: [],
    budget_min: 0,
    budget_max: 0,
  }), []);

  const daysOfWeek = useMemo(() => [
    { value: "0", label: "Monday" },
    { value: "1", label: "Tuesday" },
    { value: "2", label: "Wednesday" },
    { value: "3", label: "Thursday" },
    { value: "4", label: "Friday" },
    { value: "5", label: "Saturday" },
    { value: "6", label: "Sunday" },
  ], []);

  const typeSchedule = [
    { value: "DEFAULT", label: "Default" },
    { value: "CUSTOM", label: "Custom" },
  ]

  const [formData, setFormData] = useState<RuleCreateInput>(defaultValues);
  const [typeScheduleGrid, setTypeScheduleGrid] = useState(typeSchedule[0].value);;

  useEffect(() => {
    if (initialData && (mode === 'edit' || mode === 'clone')) {
      setFormData({
        name: mode === 'clone' ? `${initialData.name} (Clone)` : initialData.name,
        description: initialData.description,
        conditions: initialData.conditions,
        actions: initialData.actions,
        max_change: initialData.max_change,
        cooldown_period: initialData.cooldown_period,
        enabled: mode === 'clone' ? false : initialData.enabled,
        frequency: initialData.frequency,
        execution_type: initialData.execution_type,
        schedule_config: initialData.schedule_config,
        campaign_filter_mode: initialData.campaign_filter_mode,
        campaign_filter_config: initialData.campaign_filter_config,
        campaign_filter_include: initialData.campaign_filter_include,
        campaign_filter_exclude: initialData.campaign_filter_exclude,
      });
    } else {
      setFormData(defaultValues);
    }
  }, [initialData, mode]);

  const handleAddCondition = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, { metric: "cpi", operator: ">", value: 0 }]
    }));
  }, []);

  const handleRemoveCondition = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index)
    }));
  }, []);

  const updateCondition = useCallback((index: number, field: keyof RuleCondition, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.map((condition, i) =>
        i === index ? { ...condition, [field]: value } : condition
      )
    }));
  }, []);

  const handleAddAction = () => {
    setFormData(prev => ({
      ...prev,
      actions: [...prev.actions, { target: "", type: "", value: 0.00 }]
    }));
  };

  const handleRemoveAction = (index: number) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index)
    }));
  };

  const updateAction = (index: number, field: keyof RuleAction, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.map((action, i) =>
        i === index ? { ...action, [field]: value } : action
      )
    }));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { createRule, updateRule } = useApiRule();

  const handleCheckedChange = useCallback((day: string, hour: number, checked: boolean) => {
    setFormData(prev => {
      const newScheduleConfig = { ...(prev.schedule_config || {}) };
      if (!newScheduleConfig[day]) {
        newScheduleConfig[day] = [];
      }

      if (checked) {
        if (!newScheduleConfig[day].includes(hour)) {
          newScheduleConfig[day] = [...newScheduleConfig[day], hour];
        }
      } else {
        newScheduleConfig[day] = newScheduleConfig[day].filter(h => h !== hour);
      }

      return {
        ...prev,
        schedule_config: newScheduleConfig
      };
    });
  }, []);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    console.log("Submitting form data:", formData);
    setError(null);
    try {
      const newRule = mode === 'edit' && initialData
        ? await updateRule(initialData.id, formData)
        : await createRule(formData);
      onSuccess(newRule);
    } catch (error) {
      console.error('Failed to save rule:', error);
      setError(`Failed to ${mode} rule. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Memoize the schedule grid
  const ScheduleGridMemo = useMemo(() => {
    if (typeScheduleGrid === typeSchedule[0].value) return null;

    return (
      <div className="grid grid-cols-[auto_repeat(24,1fr)] gap-1">
        <div className="h-8" />
        {[...Array(24)].map((_, hour) => (
          <div
            key={hour}
            className="flex items-center justify-center font-semibold text-sm"
            style={{ writingMode: 'vertical-rl', textOrientation: 'mixed', height: '60px' }}
          >
            {hour.toString().padStart(2, '0')}:00
          </div>
        ))}

        {daysOfWeek.map(day => (
          <React.Fragment key={day.value}>
            <div className="flex items-center justify-end pr-2 font-semibold text-sm min-w-[100px]">
              {day.label}
            </div>

            {[...Array(24)].map((_, hour) => (
              <div key={`${day.value}-${hour}`} className="flex items-center justify-center">
                <Checkbox
                  id={`${day.value}-${hour}`}
                  checked={formData.schedule_config?.[day.value]?.includes(hour) || false}
                  onCheckedChange={(checked) => handleCheckedChange(day.value, hour, checked as boolean)}
                  className={cn(
                    "h-6 w-6 rounded-sm transition-colors",
                    formData.schedule_config?.[day.value]?.includes(hour)
                      ? "bg-primary"
                      : "hover:bg-muted"
                  )}
                />
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>
    );
  }, [daysOfWeek, formData.schedule_config, handleCheckedChange, typeScheduleGrid]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="w-full max-w-[1400px] sm:max-w-[1400px] max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-950"
        style={{ margin: 'auto' }}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl font-semibold text-gray-900 dark:text-white">
            {mode === 'edit' ? `Edit Rule: ${initialData?.name}` :
              mode === 'clone' ? `Clone Rule: ${initialData?.name}` :
                "Create Rule"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Basic Information */}

          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-semibold">Rule Name</Label>
                <Input
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter rule name"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-sm font-semibold">Description</Label>
                <Input
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter description"
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* Conditions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Conditions</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddCondition}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Condition
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.conditions.map((condition, index) => (
                <div key={index} className="flex gap-4 items-start">
                  <div className="flex-1 grid gap-4" style={{ gridTemplateColumns: "3fr 2fr 2fr" }}>
                    <Select
                      value={condition.metric}
                      onValueChange={value => updateCondition(index, "metric", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select metric" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.metrics.map(metric => (
                          <SelectItem key={metric.value} value={metric.value}>
                            {metric.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={condition.operator}
                      onValueChange={value => updateCondition(index, "operator", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select operator" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.operators.map(op => (
                          <SelectItem key={op.value} value={op.value}>
                            {op.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Input
                      type="number"
                      value={condition.value}
                      onChange={e => updateCondition(index, "value", Number(e.target.value))}
                      placeholder="Value"
                    />
                  </div>

                  {formData.conditions.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveCondition(index)}
                      className="shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Action Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Action Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Target</Label>
                    <Select
                      value={formData.actions[0].target}
                      onValueChange={value => setFormData(prev => ({
                        ...prev,
                        actions: [{
                          ...prev.actions[0],
                          target: value
                        }]
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select target" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.typeTarget.map(target => (
                          <SelectItem key={target.value} value={target.value}>
                            {target.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Action Type</Label>
                    <Select
                      value={formData.actions[0].type}
                      onValueChange={value => setFormData(prev => ({
                        ...prev,
                        actions: [{
                          ...prev.actions[0],
                          type: value
                        }]
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.actionType.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {formData.actions[0].type === 'budget_update' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Budget Change (%)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.actions[0].value * 100}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          actions: [{
                            ...prev.actions[0],
                            value: Number(e.target.value) / 100
                          }]
                        }))}
                        placeholder="Enter percentage"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Maximum Change (%)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.max_change * 100}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          max_change: Number(e.target.value) / 100
                        }))}
                        placeholder="Enter maximum percentage"
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}

                {formData.actions[0].type === 'status_budget' && (
                  <div>
                    <Label>Status</Label>
                    <Select
                      value={formData.actions[0].value ? "true" : "false"}
                      onValueChange={value => setFormData(prev => ({
                        ...prev,
                        actions: [{
                          ...prev.actions[0],
                          value: value === "true" ? 1 : 0
                        }]
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">On</SelectItem>
                        <SelectItem value="false">Off</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

            </CardContent>
          </Card>

          {/* Rule Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Rule Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>How the rule actions are executed</Label>
                <Select
                  value={formData.execution_type}
                  onValueChange={value => setFormData(prev => ({
                    ...prev,
                    execution_type: value
                  }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select execution type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CreateRuleConst.executeType.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Rule Execution Frequency (minutes)</Label>
                <Input
                  type="number"
                  value={formData.frequency}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    frequency: Number(e.target.value)
                  }))}
                  placeholder="Enter frequency in minutes"
                  className="mt-1"
                />
              </div>

              <div>
                <div className="mt-4">
                  <Label>Optional Schedule Config (day_of_week_str: [hour,...])</Label>
                  <Select
                    value={typeScheduleGrid}
                    onValueChange={(value) => {
                      setTypeScheduleGrid(value);
                      if (value === 'DEFAULT') {
                        setFormData(prev => ({ ...prev, schedule_config: null }));
                      } else {
                        const newScheduleConfig: Record<string, number[]> = {};
                        daysOfWeek.forEach(day => {
                          newScheduleConfig[day.value] = [];
                        });
                        setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select campaign filter mode" />
                    </SelectTrigger>
                    <SelectContent>
                      {typeSchedule.map(mode => (
                        <SelectItem key={mode.value} value={mode.value}>
                          {mode.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {typeScheduleGrid === 'CUSTOM' && (
                  <div className="mt-4">
                    <Card>
                      <CardContent className="p-4">
                        {ScheduleGridMemo}

                        <div className="flex justify-end gap-2 mt-4">
                          <Button
                            variant="outline"
                            onClick={() => {
                              const newScheduleConfig: Record<string, number[]> = {};
                              daysOfWeek.forEach(day => {
                                newScheduleConfig[day.value] = Array.from({ length: 24 }, (_, i) => i);
                              });
                              setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
                            }}
                          >
                            Select All
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              const newScheduleConfig: Record<string, number[]> = {};
                              daysOfWeek.forEach(day => {
                                newScheduleConfig[day.value] = [];
                              });
                              setFormData(prev => ({ ...prev, schedule_config: newScheduleConfig }));
                            }}
                          >
                            Clear All
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>

              <div>
                <Label>Delay time after trigger rule (hours)</Label>
                <Input
                  disabled={true}
                  type="number"
                  value={formData.cooldown_period / 3600}
                  onChange={e => setFormData(prev => ({
                    ...prev,
                    cooldown_period: Number(e.target.value) * 3600
                  }))}
                  placeholder="Enter hours"
                  className="mt-1"
                />
              </div>

              <div>
                {/* Filter Mode Section */}
                <div className="mt-4">
                  <Label>Target campaign selection mode</Label>
                  <Select
                    disabled={true}
                    value={formData.campaign_filter_mode}
                    onValueChange={value => setFormData(prev => ({
                      ...prev,
                      campaign_filter_mode: value
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select campaign filter mode" />
                    </SelectTrigger>
                    <SelectContent>
                      {CreateRuleConst.campaignFilterMode.map(mode => (
                        <SelectItem key={mode.value} value={mode.value}>
                          {mode.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {formData.campaign_filter_mode === 'FILTER' && (
                <div className="mt-4">
                  <Label>Filters used when mode is FILTER</Label>
                  <Card>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div>
                          <Label>Name contains</Label>
                          <Input
                            value={formData.campaign_filter_config?.name_contains?.join(', ') || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              campaign_filter_config: {
                                ...(prev.campaign_filter_config || defaultCampaignFilterConfig),
                                name_contains: e.target.value.split(',').map(s => s.trim()),
                              }
                            }))}
                            placeholder="Enter names separated by commas"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Platform in</Label>
                          <Select
                            value={formData.campaign_filter_config?.platform_in?.join(', ') || ''}
                            onValueChange={value => setFormData(prev => ({
                              ...prev,
                              campaign_filter_config: {
                                ...(prev.campaign_filter_config || defaultCampaignFilterConfig),
                                platform_in: value.split(',').map(s => s.trim())
                              }
                            }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select platforms" />
                            </SelectTrigger>
                            <SelectContent>
                              {CreateRuleConst.platformsDevice.map(platform => (
                                <SelectItem key={platform.value} value={platform.label}>
                                  {platform.value}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Status in</Label>
                          <Select
                            value={formData.campaign_filter_config?.status_in?.join(', ') || ''}
                            onValueChange={value => setFormData(prev => ({
                              ...prev,
                              campaign_filter_config: {
                                ...(prev.campaign_filter_config || defaultCampaignFilterConfig),
                                status_in: value.split(',').map(s => s.trim())
                              }
                            }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select statuses" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Budget min</Label>
                          <Input
                            type="number"
                            value={formData.campaign_filter_config?.budget_min || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              campaign_filter_config: {
                                ...(prev.campaign_filter_config || defaultCampaignFilterConfig),
                                budget_min: Number(e.target.value)
                              }
                            }))}
                            placeholder="Enter minimum budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label>Budget max</Label>
                          <Input
                            type="number"
                            value={formData.campaign_filter_config?.budget_max || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              campaign_filter_config: {
                                ...(prev.campaign_filter_config || defaultCampaignFilterConfig),
                                budget_max: Number(e.target.value)
                              }
                            }))}
                            placeholder="Enter maximum budget"
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {mode !== 'clone' && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="enabled"
                    checked={formData.enabled}
                    onCheckedChange={(checked) =>
                      setFormData(prev => ({ ...prev, enabled: checked as boolean }))
                    }
                  />
                  <Label htmlFor="enabled">Enable rule</Label>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {error && (
          <div className="px-4 py-3 mb-4 text-red-500 bg-red-50 rounded-md border border-red-200">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 mt-8 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            className="bg-blue-600 hover:bg-blue-700 text-white"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." :
              mode === 'edit' ? "Update Rule" :
                mode === 'clone' ? "Clone Rule" :
                  "Create Rule"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
