"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateRuleConst } from "@/constants/rules-constants";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { Rule, RuleAction, RuleCondition, RuleCreateInput } from "@/lib/types-rule";
import { cn } from "@/lib/utils";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

// Import the extracted components
import RuleActionsSection from "./RuleActionsSection";
import { RuleConditionsSection, RuleConditionsSectionSwitchBudget } from "./RuleConditionsSection";
import ScheduleGridSection from "./ScheduleGridSection";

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
    format: "standard",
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
      type: "increase_budget",
      params: {
        method: "percentage",
        value: 10
      },
      action_frequency: 60
    }],
    target: "campaign",
    enabled: false,
    frequency: 3600,
    execution_type: "APPROVAL",
    schedule_config: null,
    filter_mode: "MANUAL",
    filter_config: null,
    filter_include: null,
    filter_exclude: null,
    global_total_budget_cap: null,
    global_total_budget_floor: null,
  }), []);

  const defaultCampaignFilterConfig = useMemo(() => ({
    name_contains: [],
    platform_in: [],
    status_in: [],
    budget_min: 0,
    budget_max: 0,
  }), []);

  // These constants are now moved to the ScheduleGridSection component
  const typeSchedule = [
    { value: "DEFAULT", label: "Default" },
    { value: "CUSTOM", label: "Custom" },
  ]

  const [formData, setFormData] = useState<RuleCreateInput>(defaultValues);
  const [typeScheduleGrid, setTypeScheduleGrid] = useState(typeSchedule[0].value);;
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [appList, setAppList] = useState<string[]>([]);
  const { createRule, updateRule, getListAppName } = useApiRule();
  const [ruleFormat, setRuleFormat] = useState<string>("standard");
  const renderSections = useMemo(() => ({
    showBasicInfo: true,
    showStandardConditions: ruleFormat === "standard",
    showSwitchBudgetConditions: ruleFormat === "switch_budget",
    showSingleAction: ruleFormat === "switch_budget",
    showGlobalBudgetLimits: ruleFormat !== "switch_budget",
    showRuleSettings: true,
    showFilterSettings: true,
  }), [ruleFormat]);

  const fetchAppList = useCallback(async () => {
    try {
      const apps = await getListAppName();
      if (apps && apps.length > 0) {
        const appNames = apps.map((app) => app.app_name);
        setAppList(appNames);
      } else {
        //fake data if API returns nothing or empty array
        setAppList(["App 1", "App 2", "App 3"]);
      }
    } catch (fetchError) {
      console.error("Failed to fetch app list:", fetchError);
      toast.error("Failed to fetch app list");
      // Optionally, set a user-facing error state here if needed
      // For now, just using a toast as before
      setAppList(["App 1 (fallback)", "App 2 (fallback)", "App 3 (fallback)"]); // Provide fallback data
    }
  }, [getListAppName]);

  useEffect(() => {
    if (isOpen) {
      fetchAppList();
      if (initialData && (mode === 'edit' || mode === 'clone')) {
        const initialFormData: RuleCreateInput = {
          format: initialData.format ?? "standard",
          name: mode === 'clone' ? `${initialData.name} (Clone)` : initialData.name,
          description: initialData.description ?? "",
          conditions: initialData.conditions.map(c => ({
            metric: c.metric,
            operator: c.operator,
            value: c.value,
            window_days: c.window_days,
            aggregation: c.aggregation,
            game: c.game,
            group: c.group,
          })),
          actions: initialData.actions.map((a: any): RuleAction => {
            let newParams: Record<string, any> | null = null;
            const existingParams = a.params;
            const actionValue = a.value; // Access value via 'any' type

            if (a.type === 'pause' || a.type === 'start') {
              newParams = null;
            } else {
              newParams = existingParams ?? {}; // Start with existing or empty
              // Add value if it exists and is relevant
              if (actionValue !== undefined && actionValue !== null) {
                if (newParams === null || typeof newParams !== 'object') {
                  newParams = {};
                }
                newParams.value = actionValue;
              }
              // Ensure object isn't empty if it shouldn't be (optional)
              if (newParams !== null && Object.keys(newParams).length === 0 && a.type !== 'pause' && a.type !== 'start') {
                // Decide if an empty params object {} is valid or should be null
                // Keeping it as {} for now, adjust if backend expects null
                // Example: If backend expects null instead of {}, uncomment below
                // newParams = null;
              }
            }

            // Explicitly return type RuleAction
            return {
              type: a.type,
              params: newParams,
              action_frequency: a.action_frequency,
            };
          }),
          target: initialData.target,
          enabled: mode === 'clone' ? false : initialData.enabled,
          frequency: initialData.frequency,
          execution_type: initialData.execution_type,
          schedule_config: initialData.schedule_config,
          filter_mode: initialData.filter_mode,
          filter_config: initialData.filter_config,
          filter_include: initialData.filter_include,
          filter_exclude: initialData.filter_exclude,
          global_total_budget_cap: initialData.global_total_budget_cap ?? null,
          global_total_budget_floor: initialData.global_total_budget_floor ?? null,
        };
        setFormData(initialFormData);
        setTypeScheduleGrid(initialData.schedule_config ? 'CUSTOM' : 'DEFAULT');
        setRuleFormat(initialFormData.format);
      } else {
        setFormData(defaultValues);
        setTypeScheduleGrid('DEFAULT');
        setRuleFormat("standard");
      }
      setValidationErrors({});
    }
  }, [isOpen, initialData, mode, defaultValues, fetchAppList]);

  const handleFormatChange = useCallback((format: string) => {
    const updateConditions = (format === "switch_budget" ? [{
      metric: "cpi",
      operator: ">",
      value: 0,
      window_days: 7,
      aggregation: "avg",
      group: "src",
    }, {
      metric: "cpi",
      operator: ">",
      value: 0,
      window_days: 7,
      aggregation: "avg",
      group: "dst",
    }] : defaultValues.conditions);

    const updateActions = format === "switch_budget" ? [{
      type: "rebalance_budget",
      params: {
        method: "percentage",
        value: 10,
        dst_split_mode: "equal",
        dst_split_sort: {
          metric: "cpi",
          limit: null,
          window_days: 7,
          aggregation: "avg",
          order: "desc",
        }
      },
      action_frequency: 60
    }] : defaultValues.actions;

    setFormData(prev => ({
      ...prev,
      format,
      conditions: updateConditions,
      actions: updateActions,
    }));
    setRuleFormat(format);
  }, []);

  const handleClose = () => {
    setFormData(defaultValues);
    setTypeScheduleGrid('DEFAULT');
    setValidationErrors({});
    onClose();
  };

  const handleAddCondition = useCallback((group: string = "") => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, {
        metric: "cpi",
        operator: ">",
        value: 0,
        window_days: 7,
        aggregation: "avg",
        game: null,
        group: group,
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
        type: "increase_budget",
        params: { method: 'percentage', value: 10 },
        action_frequency: 60
      }]
    }));
  }, []);

  const handleRemoveAction = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index)
    }));
  }, []);

  const updateAction = useCallback((index: number, field: keyof Omit<RuleAction, 'value'> | 'param' | 'value', value: any, paramKey?: string) => {
    // Temporary check to ignore calls with field === 'value' until RuleActionsSection is updated
    if (field === 'value') {
      console.warn("updateAction called with deprecated field 'value'. Ignoring.");
      return;
    }

    setFormData(prev => {
      const actions = [...prev.actions];
      // Ensure we have a deep copy to avoid mutation issues
      const currentAction = JSON.parse(JSON.stringify(actions[index]));

      if (field === 'type') {
        currentAction.type = value;
        // Reset params based on new type
        switch (value) {
          case 'increase_budget':
          case 'decrease_budget':
          case 'rebalance_budget':
          case 'set_budget':
            currentAction.params = { method: 'percentage', value: 10 };
            break;
          case 'pause':
          case 'start':
            currentAction.params = null;
            break;
          case 'status_budget':
            currentAction.params = { value: 1 };
            break;
          default:
            currentAction.params = {};
        }
      } else if (field === 'action_frequency') {
        const freqValue = value === '' ? null : Number(value);
        currentAction.action_frequency = isNaN(freqValue as number) ? null : freqValue;
      } else if (field === 'param' && paramKey) {
        // Ensure params is initialized as an object if it was null
        if (currentAction.params === null || typeof currentAction.params !== 'object') {
          currentAction.params = {};
        }

        let parsedParamValue: any = value; // Start with original value

        // Specific parsing logic for known param keys
        if (paramKey === 'value' || paramKey === 'cap' || paramKey === 'floor' || paramKey === 'limit_change_value' || paramKey === 'limit_change_percentage') {
          if (currentAction.type === 'status_budget' && paramKey === 'value') {
            parsedParamValue = value ? 1 : 0;
          } else {
            const num = Number(value);
            parsedParamValue = (value === '' || value === null || isNaN(num)) ? null : num;
          }
        }
        // Note: 'method' is expected to be a string, no parsing needed here.

        // Handle nested parameter paths (e.g., 'dst_split_sort.aggregation')
        if (paramKey.includes('.')) {
          const parts = paramKey.split('.');
          let current = currentAction.params;

          // Create nested objects as needed for all parts except the last one
          for (let i = 0; i < parts.length - 1; i++) {
            if (!current[parts[i]] || typeof current[parts[i]] !== 'object') {
              current[parts[i]] = {};
            }
            current = current[parts[i]];
          }

          // Set the value at the final nested level
          current[parts[parts.length - 1]] = parsedParamValue;
        } else {
          // Original behavior for non-nested params
          (currentAction.params as Record<string, any>)[paramKey] = parsedParamValue;
        }

      } else if (field === 'params') {
        // Replace the entire params object
        currentAction.params = value;
      }

      actions[index] = currentAction;
      return { ...prev, actions };
    });
  }, []);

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

  const validateForm = (): { valid: boolean; errors: Record<string, string> } => {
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
    } else {
      for (let i = 0; i < formData.conditions.length; i++) {
        const condition = formData.conditions[i];
        const metric = condition.metric;
        const aggregation = condition.aggregation;
        if (["cpc", "cpi", "cpm", "ctr"].includes(metric)) {
          if (aggregation === "sum") {
            errors.aggregation = (errors.aggregation ? errors.aggregation + " " : "") + "Only use avg for " + metric;
          }
        }
      }
    }
    if (formData.actions.length === 0) {
      errors.form = (errors.form ? errors.form + " " : "") + "At least one action is required.";
    }
    if (formData.frequency === null || isNaN(formData.frequency) || formData.frequency < 1) {
      errors.frequency = "Frequency must be a number greater than or equal to 1.";
    }

    // Safety Limits Check
    formData.actions.forEach((action, index) => {
      if (action.type === 'increase_budget' && action.params) {
        const params = action.params as Record<string, any>;

        // Check percentage limit
        if (params.method === 'percentage' && params.value > 30) {
          errors[`action_${index}_value`] = "Increase budget cannot exceed 30%";
        }

        // Check absolute dollar limit
        if (params.method === 'value' && params.value > 100) {
          errors[`action_${index}_value`] = "Increase budget cannot exceed $100";
        }
      }

      if (action.type === 'set_budget' && action.params) {
        const params = action.params as Record<string, any>;

        // Check set budget limit
        if (params.value > 200) {
          errors[`action_${index}_value`] = "Set budget cannot exceed $200";
        }
      }
    });

    // Update validationErrors state
    setValidationErrors(errors);

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  };

  const handleSubmit = async () => {
    const { valid, errors: validationCheckErrors } = validateForm();
    if (!valid) {
      console.error("Validation errors:", validationCheckErrors);
      setValidationErrors(validationCheckErrors);
      return;
    }

    // Clean up actions before sending to API
    const cleanedActions = formData.actions.map((action): RuleAction => {
      let cleanedParams: Record<string, any> | null = null;
      const originalParams = action.params as Record<string, any> | null;

      if (action.type === 'pause' || action.type === 'start') {
        cleanedParams = {};
      } else if (originalParams) {
        cleanedParams = {};

        // Iterate over keys in the original params
        for (const key in originalParams) {
          const originalValue = originalParams[key];

          if (key === 'method' && typeof originalValue === 'string') {
            cleanedParams[key] = originalValue;
          } else if (key === 'value') {
            if (action.type === 'status_budget') {
              cleanedParams[key] = originalValue ? 1 : 0;
            } else {
              const numValue = Number(originalValue);
              cleanedParams[key] = (originalValue !== null && !isNaN(numValue)) ? numValue : null;
            }
          } else if (['cap', 'floor', 'limit_change_value', 'limit_change_percentage'].includes(key)) {
            const numValue = Number(originalValue);
            cleanedParams[key] = (originalValue !== null && !isNaN(numValue)) ? numValue : null;
          } else {
            cleanedParams[key] = originalValue;
          }
        }
      }

      // Clean frequency
      const cleanedFrequency = action.action_frequency === null ? null : Number(action.action_frequency);
      const finalFrequency = (typeof cleanedFrequency === 'number' && !isNaN(cleanedFrequency)) ? cleanedFrequency : null;

      return {
        type: action.type,
        params: cleanedParams,
        action_frequency: finalFrequency,
      };
    });

    const payload: RuleCreateInput = {
      ...formData,
      actions: cleanedActions,
      schedule_config: typeScheduleGrid === 'DEFAULT' ? null : formData.schedule_config,
      filter_config: formData.filter_mode === 'MANUAL' ? null : formData.filter_config,
    };

    // Ensure cap/floor are numbers or null (already handled by onChange, but extra safe)
    payload.global_total_budget_cap = formData.global_total_budget_cap === null || isNaN(Number(formData.global_total_budget_cap)) ? null : Number(formData.global_total_budget_cap);
    payload.global_total_budget_floor = formData.global_total_budget_floor === null || isNaN(Number(formData.global_total_budget_floor)) ? null : Number(formData.global_total_budget_floor);

    // Remove null or empty campaign filter arrays if mode is MANUAL
    if (payload.filter_mode === 'MANUAL') {
      payload.filter_include = null;
      payload.filter_exclude = null;
    }

    // Clean campaign filter config: ensure budget min/max are numbers or null
    if (payload.filter_config) {
      const budget_min_num = Number(payload.filter_config.budget_min);
      const budget_max_num = Number(payload.filter_config.budget_max);
      payload.filter_config.budget_min = isNaN(budget_min_num) ? null : budget_min_num;
      payload.filter_config.budget_max = isNaN(budget_max_num) ? null : budget_max_num;
    }

    // Remove description if it's empty string
    if (payload.description === "") {
      payload.description = null;
    }

    try {
      let response: Rule;
      if (mode === 'edit' && initialData) {
        response = await updateRule(initialData.id, payload);
        toast.success("Rule updated successfully!");
      } else {
        response = await createRule(payload);
        toast.success(mode === 'clone' ? "Rule cloned successfully!" : "Rule created successfully!");
      }
      onSuccess(response);
      handleClose();
    } catch (submitError: any) {
      console.error("Failed to save rule:", submitError);
      toast.error(submitError.message || "Failed to save rule.");
      // Consider setting a user-facing error state here if desired
      // setError(submitError.message || "Failed to save rule."); // Example if setError was kept
    }
  };

  // The ScheduleGridMemo has been moved to the ScheduleGridSection component


  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="w-full max-w-[1400px] sm:max-w-[1400px] max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-950"
        style={{ margin: 'auto' }}
      >
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">

            <DialogTitle className="text-2xl font-semibold text-gray-900 dark:text-white">
              {mode === 'edit' ? `Edit Rule: ${initialData?.name}` :
                mode === 'clone' ? `Clone Rule: ${initialData?.name}` :
                  "Create Rule"}
            </DialogTitle>

            <div className="w-full sm:w-64">
              <Label htmlFor="rule-format" className="text-sm font-medium mb-1 block">Rule Format</Label>
              <Select
                value={ruleFormat}
                onValueChange={handleFormatChange}
                disabled={mode === 'edit'}
              >
                <SelectTrigger id="rule-format" className="h-9">
                  <SelectValue placeholder="Select rule format" />
                </SelectTrigger>
                <SelectContent>
                  {CreateRuleConst.ruleFormat.map(format => (
                    <SelectItem key={format.value} value={format.value}>
                      {format.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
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

          {renderSections.showStandardConditions && (
            <RuleConditionsSection
              appList={appList}
              formData={formData}
              handleAddCondition={handleAddCondition}
              handleRemoveCondition={handleRemoveCondition}
              updateCondition={updateCondition}
              validationErrors={validationErrors}
            />
          )}

          {renderSections.showSwitchBudgetConditions && (
            <RuleConditionsSectionSwitchBudget
              appList={appList}
              formData={formData}
              handleAddCondition={handleAddCondition}
              handleRemoveCondition={handleRemoveCondition}
              updateCondition={updateCondition}
              validationErrors={validationErrors} />
          )}

          <RuleActionsSection
            appList={appList}
            formData={formData}
            handleAddAction={handleAddAction}
            handleRemoveAction={handleRemoveAction}
            updateAction={updateAction}
            validationErrors={validationErrors}
          />

          {renderSections.showGlobalBudgetLimits && (
            <Card>
              <CardHeader>
                <CardTitle>Global Budget Limits (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="global-budget-cap" className="text-sm font-semibold">Global Budget Cap</Label>
                  <Input
                    id="global-budget-cap"
                    type="number"
                    value={formData.global_total_budget_cap ?? ''}
                    onChange={e => {
                      const value = e.target.value === '' ? null : Number(e.target.value);
                      setFormData(prev => ({ ...prev, global_total_budget_cap: (value === null || isNaN(value)) ? null : value }));
                    }}
                    placeholder="e.g., 1000"
                    className="mt-1"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Maximum total budget allowed across all targeted campaigns.</p>
                </div>
                <div>
                  <Label htmlFor="global-budget-floor" className="text-sm font-semibold">Global Budget Floor</Label>
                  <Input
                    id="global-budget-floor"
                    type="number"
                    value={formData.global_total_budget_floor ?? ''}
                    onChange={e => {
                      const value = e.target.value === '' ? null : Number(e.target.value);
                      setFormData(prev => ({ ...prev, global_total_budget_floor: (value === null || isNaN(value)) ? null : value }));
                    }}
                    placeholder="e.g., 100"
                    className="mt-1"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Minimum total budget required across all targeted campaigns.</p>
                </div>
              </CardContent>
            </Card>
          )}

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
                      <SelectItem key={type.value} value={type.value} disabled={type.value !== 'APPROVAL' && type.value !== 'ALERT_ONLY'}>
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

              <ScheduleGridSection
                formData={formData}
                typeScheduleGrid={typeScheduleGrid}
                setTypeScheduleGrid={setTypeScheduleGrid}
                handleCheckedChange={handleCheckedChange}
                setFormData={setFormData}
                validationErrors={validationErrors}
              />

              <div>
                <div className="mt-4">
                  <Label>Target campaign selection mode</Label>
                  <Select
                    disabled={true}
                    value={formData.filter_mode}
                    onValueChange={value => setFormData(prev => ({
                      ...prev,
                      filter_mode: value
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
              {formData.filter_mode === 'FILTER' && (
                <div className="mt-4">
                  <Label>Filters used when mode is FILTER</Label>
                  <Card>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div>
                          <Label>Name contains</Label>
                          <Input
                            value={formData.filter_config?.name_contains?.join(', ') || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              filter_config: {
                                ...(prev.filter_config || defaultCampaignFilterConfig),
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
                            value={formData.filter_config?.platform_in?.join(', ') || ''}
                            onValueChange={value => setFormData(prev => ({
                              ...prev,
                              filter_config: {
                                ...(prev.filter_config || defaultCampaignFilterConfig),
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
                            value={formData.filter_config?.status_in?.join(', ') || ''}
                            onValueChange={value => setFormData(prev => ({
                              ...prev,
                              filter_config: {
                                ...(prev.filter_config || defaultCampaignFilterConfig),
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
                            value={formData.filter_config?.budget_min || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              filter_config: {
                                ...(prev.filter_config || defaultCampaignFilterConfig),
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
                            value={formData.filter_config?.budget_max || ''}
                            onChange={e => setFormData(prev => ({
                              ...prev,
                              filter_config: {
                                ...(prev.filter_config || defaultCampaignFilterConfig),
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

        <div className="flex justify-end gap-2 mt-8 pt-4 border-t">
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {mode === 'edit' ? "Update Rule" :
              mode === 'clone' ? "Clone Rule" :
                "Create Rule"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
