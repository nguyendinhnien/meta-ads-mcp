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
import { toast } from "sonner";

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
      value: 0,
      window_days: 7,
      aggregation: "avg",
    }],
    actions: [{
      type: "budget_update",
      value: 10, // Default to 10% increase for budget_update
      params: null,
      action_frequency: 60 // Default to 60 minutes
    }],
    target: "campaign",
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

  const daysOfWeek = [
    { value: "0", label: "Monday" },
    { value: "1", label: "Tuesday" },
    { value: "2", label: "Wednesday" },
    { value: "3", label: "Thursday" },
    { value: "4", label: "Friday" },
    { value: "5", label: "Saturday" },
    { value: "6", label: "Sunday" },
  ];

  const typeSchedule = [
    { value: "DEFAULT", label: "Default" },
    { value: "CUSTOM", label: "Custom" },
  ]

  const [formData, setFormData] = useState<RuleCreateInput>(defaultValues);
  const [typeScheduleGrid, setTypeScheduleGrid] = useState(typeSchedule[0].value);;
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData && (mode === 'edit' || mode === 'clone')) {
      const initialFormData: RuleCreateInput = {
        name: mode === 'clone' ? `${initialData.name} (Clone)` : initialData.name,
        description: initialData.description ?? "",
        conditions: initialData.conditions.map(c => ({
          metric: c.metric,
          operator: c.operator,
          value: c.value,
          window_days: c.window_days,
          aggregation: c.aggregation,
        })),
        actions: initialData.actions.map(a => ({
          type: a.type,
          value: a.value,
          params: a.params,
          action_frequency: a.action_frequency,
        })),
        target: initialData.target,
        enabled: mode === 'clone' ? false : initialData.enabled,
        frequency: initialData.frequency,
        execution_type: initialData.execution_type,
        schedule_config: initialData.schedule_config,
        campaign_filter_mode: initialData.campaign_filter_mode,
        campaign_filter_config: initialData.campaign_filter_config,
        campaign_filter_include: initialData.campaign_filter_include,
        campaign_filter_exclude: initialData.campaign_filter_exclude,
      };
      setFormData(initialFormData);
      setTypeScheduleGrid(initialData.schedule_config ? 'CUSTOM' : 'DEFAULT');
    } else {
      setFormData(defaultValues);
      setTypeScheduleGrid('DEFAULT');
    }
    setValidationErrors({});
  }, [initialData, mode, defaultValues]);

  const handleAddCondition = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, {
        metric: "cpi",
        operator: ">",
        value: 0,
        window_days: 7,
        aggregation: "avg"
      }]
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

  const handleAddAction = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      actions: [...prev.actions, {
        type: "budget_update",
        value: 10, // Default to 10% increase for budget_update
        params: null,
        action_frequency: 60 // Default to 60 minutes
      }]
    }));
  }, []);

  const handleRemoveAction = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index)
    }));
  }, []);

  const updateAction = useCallback((index: number, field: keyof RuleAction, value: any) => {
    setFormData(prev => {
      const actions = [...prev.actions];
      const currentAction = { ...actions[index] };

      // Handle special case when action type changes
      if (field === 'type') {
        // Set appropriate default values based on the new action type
        if (value === 'budget_update') {
          currentAction.type = value;
          currentAction.value = 10; // Default to 10% increase
        } else if (value === 'status_budget') {
          currentAction.type = value;
          currentAction.value = 1; // Default to ON (1)
        } else {
          currentAction.type = value;
        }
        actions[index] = currentAction;
        return { ...prev, actions };
      }

      // Handle other field updates
      let updatedValue = value;
      if (field === 'value' || field === 'action_frequency') {
        if (field === 'value' && currentAction.type === 'status_budget') {
          // For status_budget, value should be 0 or 1 (boolean representation)
          updatedValue = value ? 1 : 0;
        } else {
          // For other action types or action_frequency
          updatedValue = value === '' ? null : Number(value);
          if (isNaN(updatedValue as number)) {
            updatedValue = null;
          }
        }
      } else if (field === 'params') {
        let paramsValue = null;
        if (value && typeof value === 'string' && value.trim()) {
          try {
            paramsValue = JSON.parse(value);
          } catch (e) {
            // Set to null on error
            paramsValue = null;
            console.warn("Invalid JSON entered for params", e);
          }
        } else if (value === null || (typeof value === 'string' && !value.trim())) {
          paramsValue = null;
        } else if (typeof value === 'object') {
          paramsValue = value;
        }
        updatedValue = paramsValue;
      }

      currentAction[field] = updatedValue;
      actions[index] = currentAction;
      return { ...prev, actions };
    });
  }, []);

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

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = "Rule name is required.";
    } else if (formData.name.length > 255) {
      errors.name = "Rule name cannot exceed 255 characters.";
    }
    if (!formData.description?.trim()) {
      errors.description = "Description is required.";
    }
    if (!formData.target?.trim()) {
      errors.target = "Target is required.";
    }
    if (formData.conditions.length === 0) {
      errors.form = "At least one condition is required.";
    }
    if (formData.actions.length === 0) {
      errors.form = (errors.form ? errors.form + " " : "") + "At least one action is required.";
    }
    if (formData.frequency === null || isNaN(formData.frequency) || formData.frequency < 1) {
      errors.frequency = "Frequency must be a number greater than or equal to 1.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    setError(null);
    setValidationErrors({});
    if (!validateForm()) {
      toast.error("Please correct the errors in the form before submitting.");
      return;
    }

    setIsSubmitting(true);
    try {
      const rulePayload: RuleCreateInput = {
        name: formData.name,
        description: formData.description,
        conditions: formData.conditions.map(c => ({
          metric: c.metric,
          operator: c.operator,
          value: c.value,
          ...(c.window_days !== undefined && c.window_days !== null && { window_days: c.window_days }),
          ...(c.aggregation !== undefined && c.aggregation !== null && c.aggregation !== '' && { aggregation: c.aggregation }),
        })),
        actions: formData.actions.map(a => ({
          type: a.type,
          value: a.value,
          params: a.params,
          action_frequency: a.action_frequency,
        })),
        enabled: formData.enabled,
        frequency: formData.frequency,
        target: formData.target,
        execution_type: formData.execution_type,
        schedule_config: formData.schedule_config,
        campaign_filter_mode: formData.campaign_filter_mode,
        campaign_filter_config: formData.campaign_filter_config ? {
          ...(formData.campaign_filter_config.name_contains && formData.campaign_filter_config.name_contains.length > 0 && { name_contains: formData.campaign_filter_config.name_contains }),
          ...(formData.campaign_filter_config.platform_in && formData.campaign_filter_config.platform_in.length > 0 && { platform_in: formData.campaign_filter_config.platform_in }),
          ...(formData.campaign_filter_config.status_in && formData.campaign_filter_config.status_in.length > 0 && { status_in: formData.campaign_filter_config.status_in }),
          ...(formData.campaign_filter_config.budget_min !== undefined && formData.campaign_filter_config.budget_min !== null && { budget_min: formData.campaign_filter_config.budget_min }),
          ...(formData.campaign_filter_config.budget_max !== undefined && formData.campaign_filter_config.budget_max !== null && { budget_max: formData.campaign_filter_config.budget_max }),
        } : null,
        campaign_filter_include: formData.campaign_filter_include,
        campaign_filter_exclude: formData.campaign_filter_exclude,
      };

      if (rulePayload.campaign_filter_config && Object.keys(rulePayload.campaign_filter_config).length === 0) {
        rulePayload.campaign_filter_config = null;
      }

      const newRule = mode === 'edit' && initialData
        ? await updateRule(initialData.id, rulePayload)
        : await createRule(rulePayload);
      onSuccess(newRule);
    } catch (error: any) {
      console.error('Failed to save rule:', error);

      let errorMessage = `Failed to ${mode} rule. Please try again.`;
      if (error.response?.data) {
        try {
          errorMessage = `Failed to ${mode} rule: ${JSON.stringify(error.response.data)}`;
        } catch (jsonError) {
          errorMessage = `Failed to ${mode} rule: Backend returned an error (could not stringify details).`;
        }
      } else if (error.message) {
        errorMessage = `Failed to ${mode} rule: ${error.message}`;
      }

      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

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
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="rule-name" className="text-sm font-semibold">Rule Name</Label>
                <Input
                  id="rule-name"
                  value={formData.name}
                  onChange={e => {
                    setFormData(prev => ({ ...prev, name: e.target.value }));
                    if (validationErrors.name) {
                      setValidationErrors(prev => ({ ...prev, name: '' }));
                    }
                  }}
                  placeholder="Enter rule name"
                  className={cn("mt-1", validationErrors.name && "border-red-500 focus:border-red-500")}
                  aria-invalid={!!validationErrors.name}
                  aria-describedby={validationErrors.name ? "rule-name-error" : undefined}
                />
                {validationErrors.name && (
                  <p id="rule-name-error" className="text-red-500 text-sm mt-1">{validationErrors.name}</p>
                )}
              </div>

              <div>
                <Label htmlFor="rule-description" className="text-sm font-semibold">Description</Label>
                <Input
                  id="rule-description"
                  value={formData.description ?? ''}
                  onChange={e => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, description: value || null }));
                    if (validationErrors.description) {
                      setValidationErrors(prev => ({ ...prev, description: '' }));
                    }
                  }}
                  placeholder="Enter description"
                  className={cn("mt-1", validationErrors.description && "border-red-500 focus:border-red-500")}
                  aria-invalid={!!validationErrors.description}
                  aria-describedby={validationErrors.description ? "rule-description-error" : undefined}
                />
                {validationErrors.description && (
                  <p id="rule-description-error" className="text-red-500 text-sm mt-1">{validationErrors.description}</p>
                )}
              </div>

              <div>
                <Label htmlFor="rule-target" className="text-sm font-semibold">Target</Label>
                <Select
                  value={formData.target}
                  onValueChange={value => setFormData(prev => ({ ...prev, target: value }))}
                >
                  <SelectTrigger
                    id="rule-target"
                    className={cn("mt-1", validationErrors.target && "border-red-500 focus:border-red-500")}
                    aria-invalid={!!validationErrors.target}
                    aria-describedby={validationErrors.target ? "rule-target-error" : undefined}
                  >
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
                {validationErrors.target && (
                  <p id="rule-target-error" className="text-red-500 text-sm mt-1">{validationErrors.target}</p>
                )}
              </div>
            </CardContent>
          </Card>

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
                <div key={index} className="border p-4 rounded-md relative space-y-3">
                  {formData.conditions.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveCondition(index)}
                      className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                      aria-label="Remove condition"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                  <div className="flex-1 space-y-4 grid grid-cols-1 gap-4">
                    {formData.conditions.length >= 1 && (<Label>Condition #{index + 1}</Label>)}
                    {/* First row: Metric, Operator, Value */}
                    <div className="grid grid-cols-3 gap-4">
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

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={condition.value}
                          onChange={e => updateCondition(index, "value", Number(e.target.value))}
                          placeholder="Value"
                          className="flex-1"
                        />
                      </div>
                    </div>

                    {/* Second row: Window Days and Aggregation */}
                    <div className="grid grid-cols-6 gap-4">
                      <div>
                        <Select
                          value={condition.window_days?.toString() || "7"}
                          onValueChange={value => updateCondition(index, "window_days", Number(value))}
                        >
                          <SelectTrigger id={`window-days-${index}`}>
                            <SelectValue placeholder="Select window days" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.windowDays.map(option => (
                              <SelectItem key={option.value} value={option.value.toString()}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Select
                          value={condition.aggregation || "avg"}
                          onValueChange={value => updateCondition(index, "aggregation", value)}
                        >
                          <SelectTrigger id={`aggregation-${index}`}>
                            <SelectValue placeholder="Select aggregation" />
                          </SelectTrigger>
                          <SelectContent>
                            {CreateRuleConst.aggregation.map(option => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Actions</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddAction}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add Action
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {formData.actions.map((action, index) => (
                <div key={index} className="border p-4 rounded-md relative space-y-3">
                  {formData.actions.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveAction(index)}
                      className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                      aria-label="Remove action"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor={`action-type-${index}`}>Action Type</Label>
                      <Select
                        value={action.type}
                        onValueChange={value => updateAction(index, "type", value)}
                      >
                        <SelectTrigger id={`action-type-${index}`} className="mt-1">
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

                    <div>
                      <Label htmlFor={`action-value-${index}`}>
                        {action.type === "budget_update" ? "Budget Change (%)" : "Status"}
                      </Label>
                      {action.type === "budget_update" ? (
                        <div className="relative mt-1">
                          <Input
                            id={`action-value-${index}`}
                            type="number"
                            step="1"
                            value={((action.value ?? 0) as number) * 100}
                            onChange={e => updateAction(index, "value", Number(e.target.value) / 100)}
                            placeholder="Enter percentage"
                            className="pr-8"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                        </div>
                      ) : action.type === "status_budget" ? (
                        <div className="flex items-center space-x-2 mt-2">
                          <Checkbox
                            id={`action-value-toggle-${index}`}
                            checked={action.value === 1}
                            onCheckedChange={(checked) =>
                              updateAction(index, "value", checked ? 1 : 0)
                            }
                            className="w-8 h-8"
                          />
                          <Label htmlFor={`action-value-toggle-${index}`} className="text-sm">
                            {action.value === 1 ? "On" : "Off"}
                          </Label>
                        </div>
                      ) : (
                        <Input
                          id={`action-value-${index}`}
                          type="number"
                          step="any"
                          value={action.value ?? ''}
                          onChange={e => updateAction(index, "value", e.target.value)}
                          placeholder="Enter value (optional)"
                          className="mt-1"
                        />
                      )}
                    </div>

                    <div>
                      <Label htmlFor={`action-frequency-${index}`}>Action Frequency (minutes)</Label>
                      <Input
                        id={`action-frequency-${index}`}
                        type="number"
                        step="1"
                        min="0"
                        value={action.action_frequency ?? ''}
                        onChange={e => updateAction(index, "action_frequency", e.target.value)}
                        placeholder="Minutes (optional)"
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor={`action-params-${index}`}>Params (JSON format or leave empty)</Label>
                    <Input
                      id={`action-params-${index}`}
                      value={action.params ? JSON.stringify(action.params) : ''}
                      onChange={e => {
                        let paramsValue = null;
                        try {
                          if (e.target.value.trim()) {
                            paramsValue = JSON.parse(e.target.value);
                          }
                        } catch (err) {
                          console.warn("Invalid JSON entered for params");
                          updateAction(index, "params", null);
                          return;
                        }
                        updateAction(index, "params", paramsValue);
                      }}
                      placeholder='e.g., {"method": "SET", "cap": 500} or leave empty'
                      className="mt-1 font-mono text-sm"
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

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
                <Label htmlFor="rule-frequency" className="text-sm font-semibold">Rule Execution Frequency (minutes)</Label>
                <Input
                  id="rule-frequency"
                  type="number"
                  value={formData.frequency}
                  onChange={e => {
                    setFormData(prev => ({ ...prev, frequency: Number(e.target.value) }));
                    if (validationErrors.frequency) {
                      setValidationErrors(prev => ({ ...prev, frequency: '' }));
                    }
                  }}
                  placeholder="Enter frequency in minutes"
                  className={cn("mt-1", validationErrors.frequency && "border-red-500 focus:border-red-500")}
                  min="1"
                  aria-invalid={!!validationErrors.frequency}
                  aria-describedby={validationErrors.frequency ? "rule-frequency-error" : undefined}
                />
                {validationErrors.frequency && (
                  <p id="rule-frequency-error" className="text-red-500 text-sm mt-1">{validationErrors.frequency}</p>
                )}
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
                            placeholder="name1, name2, ..."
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
                            placeholder="e.g., 50"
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
                            placeholder="e.g., 500"
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="enabled"
                  checked={formData.enabled}
                  onCheckedChange={(checked) =>
                    setFormData(prev => ({ ...prev, enabled: checked as boolean }))
                  }
                />
                <Label htmlFor="enabled">Enable rule</Label>
                {validationErrors.form && (
                  <p className="text-red-500 text-sm mt-2 col-span-full">{validationErrors.form}</p>
                )}
              </div>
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
