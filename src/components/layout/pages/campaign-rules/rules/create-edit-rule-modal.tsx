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
import { MultiSelect } from "@/components/ui/multi-select";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useKeys } from "@/providers/keys-provider";
import { CheckIcon } from "lucide-react";
import RuleActionsSection from "./RuleActionsSection";
import { RuleConditionsSection, RuleConditionsSectionSwitchBudget } from "./RuleConditionsSection";
import ScheduleGridSection from "./ScheduleGridSection";

interface CreateEditRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (rule: Rule) => void;
  initialData?: Rule;
  mode: "create" | "edit" | "clone";
}

export default function CreateEditRuleModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  mode,
}: CreateEditRuleModalProps) {
  const { keys } = useKeys();
  const countries = keys.countries || [];

  const { createRule, updateRule, getListAppName } = useApiRule();
  const [apps, setApps] = useState<any[]>([]);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const defaultValues: RuleCreateInput = useMemo(() => ({
    format: "standard",
    name: "",
    description: "",
    conditions: [{
      metric: "cpi",
      operator: ">",
      value: 0,
      window_days: 7,
      aggregation: "total",
    }],
    actions: [{
      type: "increase_budget",
      params: {
        method: "percentage",
        value: 10
      },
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
    app_code: [],
    country_code: [],
    budget_min: null,
    budget_max: null,
    active_day_from: null,
    active_day_to: null,
  }), []);

  const typeSchedule = [
    { value: "DEFAULT", label: "Default" },
    { value: "CUSTOM", label: "Custom" },
  ];

  const [formData, setFormData] = useState<RuleCreateInput>(defaultValues);
  const [typeScheduleGrid, setTypeScheduleGrid] = useState(typeSchedule[0].value);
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

  // Fetch apps on mount
  useEffect(() => {
    let isMounted = true;
    const fetchApps = async () => {
      try {
        const appList = await getListAppName();
        if (isMounted) setApps(appList);
      } catch (err) {
        setApps([]);
      }
    };
    fetchApps();
    return () => {
      isMounted = false;
    };
  }, [getListAppName]);

  // Reset form on open/close or mode/initialData change
  useEffect(() => {
    if (isOpen) {
      if (initialData && (mode === "edit" || mode === "clone")) {
        const initialFormData: RuleCreateInput = {
          format: initialData.format ?? "standard",
          name: mode === 'clone' ? `${initialData.name} (Clone)` : initialData.name,
          description: initialData.description ?? "",
          conditions: initialData.conditions.map((c) => ({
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
            const actionValue = a.value;
            if (a.type === "pause" || a.type === "start") {
              newParams = null;
            } else {
              newParams = existingParams ?? {};
              if (actionValue !== undefined && actionValue !== null) {
                if (newParams === null || typeof newParams !== "object") {
                  newParams = {};
                }
                newParams.value = actionValue;
              }
            }
            return {
              type: a.type,
              params: newParams,
            };
          }),
          target: initialData.target,
          enabled: mode === "clone" ? false : initialData.enabled,
          frequency: initialData.frequency,
          execution_type: initialData.execution_type,
          schedule_config: initialData.schedule_config,
          filter_mode: initialData.filter_mode,
          filter_config: initialData.filter_config,
          filter_include: initialData.filter_include,
          filter_exclude: initialData.filter_exclude,
          global_total_budget_cap: initialData.global_total_budget_cap ?? null,
          global_total_budget_floor: initialData.global_total_budget_floor ?? null,
          clone_target_from: mode === "clone" ? initialData.id ?? null : null,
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
  }, [isOpen, initialData, mode, defaultValues]);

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
          window_days: 7,
          aggregation: "avg",
          order: "desc",
        }
      },
    }] : defaultValues.actions;

    setFormData(prev => ({
      ...prev,
      format,
      target: "campaign",
      conditions: updateConditions,
      actions: updateActions,
    }));
    setRuleFormat(format);
  }, []);

  const handleClose = () => {
    setFormData(defaultValues);
    setTypeScheduleGrid("DEFAULT");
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
    setFormData((prev) => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index),
    }));
  }, []);

  const updateCondition = useCallback(
    (index: number, field: keyof RuleCondition, value: string | number | null) => {
      setFormData((prev) => {
        const newConditions = prev.conditions.map((c, i) => {
          if (i === index) {
            const updatedCondition = { ...c, [field]: value };

            // Logic to auto-adjust aggregation based on metric and operator
            const currentMetric = field === "metric" ? value as string : updatedCondition.metric;
            const currentOperator = field === "operator" ? value as string : updatedCondition.operator;

            const GROUP_COMPARISON_OPERATORS = ["%_avg_above", "%_avg_below", "%_total_above", "%_total_below"];
            const RATIO_METRICS = ["cpi", "cpm", "ctr", "cti", "cpc"];
            const VALUE_METRICS = ["spend", "clicks", "installs", "impressions"];

            if (GROUP_COMPARISON_OPERATORS.includes(currentOperator)) {
              if (RATIO_METRICS.includes(currentMetric)) {
                updatedCondition.aggregation = "total";
              } else if (VALUE_METRICS.includes(currentMetric)) {
                updatedCondition.aggregation = "avg";
              }
            }
            return updatedCondition;
          }
          return c;
        });
        return { ...prev, conditions: newConditions };
      });
    },
    []
  );

  const handleAddAction = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      actions: [
        ...prev.actions,
        {
          type: "increase_budget",
          params: { method: "percentage", value: 10 },
        },
      ],
    }));
  }, []);

  const handleRemoveAction = useCallback((index: number) => {
    setFormData((prev) => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index),
    }));
  }, []);

  const handleCheckedChange = useCallback((day: string, hour: number, checked: boolean) => {
    setFormData((prev) => {
      const newScheduleConfig = { ...(prev.schedule_config || {}) };
      if (!newScheduleConfig[day]) {
        newScheduleConfig[day] = [];
      }
      if (checked) {
        if (!newScheduleConfig[day].includes(hour)) {
          newScheduleConfig[day] = [...newScheduleConfig[day], hour];
        }
      } else {
        newScheduleConfig[day] = newScheduleConfig[day].filter((h) => h !== hour);
      }
      return {
        ...prev,
        schedule_config: newScheduleConfig,
      };
    });
  }, []);

  // RESTORED updateAction (or a compatible version)
  const updateAction = useCallback(
    (
      index: number,
      field: keyof Omit<RuleAction, "value"> | "param" | "value", // field can be 'type', or 'param' (for params object), or 'params' itself
      value: any,
      paramKey?: string // If field is 'param', paramKey is the key within the params object
    ) => {
      // Temporarily disable console.log for production if it was left for debugging
      // console.log("Updating action", index, field, value, paramKey);
      if (field === "value") {
        // This case was meant to be ignored based on original code, ensure it does not proceed.
        // It seems 'value' at the top level of RuleAction was not meant to be set directly this way.
        // Action parameters (like params.value) are handled by field 'param' and paramKey 'value'.
        return;
      }

      setFormData((prev) => {
        const actions = [...prev.actions];
        // Deep clone the specific action to avoid direct state mutation issues
        const currentAction = JSON.parse(JSON.stringify(actions[index]));

        if (field === "type") {
          currentAction.type = value;
          // Reset params based on new type, similar to original logic
          switch (value) {
            case "increase_budget":
            case "decrease_budget":
            case "set_budget":
              currentAction.params = { method: "percentage", value: 10 };
              break;
            case "pause":
            case "start":
              currentAction.params = null; // Or {} as per cleanedActions in handleSubmit
              break;
            case "status_budget": // Assuming this was a valid type from original
              currentAction.params = { value: 1 };
              break;
            case "rebalance_budget": // From handleFormatChange
              currentAction.params = {
                method: "percentage",
                value: 10,
                dst_split_mode: "equal",
                dst_split_sort: {
                  metric: "cpi", // Default, consider if this should be dynamic
                  window_days: 7,
                  aggregation: "avg",
                  order: "desc",
                }
              };
              break;
            default:
              currentAction.params = {}; // Default for unknown or new types
          }
        } else if (field === "param" && paramKey) {
          if (currentAction.params === null || typeof currentAction.params !== "object") {
            currentAction.params = {};
          }
          let parsedParamValue: any = value;
          // Number conversion for specific paramKeys
          if (
            paramKey === "value" ||
            paramKey === "cap" ||
            paramKey === "floor" ||
            paramKey === "limit_change_value" ||
            paramKey === "limit_change_percentage"
          ) {
            if (currentAction.type === "status_budget" && paramKey === "value") {
              parsedParamValue = value ? 1 : 0; // Boolean to 1/0 for status_budget
            } else {
              const num = Number(value);
              parsedParamValue = (value === "" || value === null || isNaN(num)) ? null : num;
            }
          }

          if (paramKey.includes('.')) {
            const parts = paramKey.split('.');
            let currentParamObject = currentAction.params;
            for (let i = 0; i < parts.length - 1; i++) {
              if (!currentParamObject[parts[i]] || typeof currentParamObject[parts[i]] !== 'object') {
                currentParamObject[parts[i]] = {};
              }
              currentParamObject = currentParamObject[parts[i]];
            }
            currentParamObject[parts[parts.length - 1]] = parsedParamValue;
          } else {
            (currentAction.params as Record<string, any>)[paramKey] = parsedParamValue;
            // Special case from original logic for 'shift' method
            if (paramKey === "method" && value === "shift" && (currentAction.type === "increase_budget" || currentAction.type === "decrease_budget" || currentAction.type === "rebalance_budget")) {
              (currentAction.params as Record<string, any>)["value"] = 100;
            }
          }
        } else if (field === "params") { // To directly set the whole params object if needed
          currentAction.params = value;
        }

        actions[index] = currentAction;
        return { ...prev, actions };
      });
    },
    []
  );

  // --- Validation ---
  const validateForm = (): { valid: boolean; errors: Record<string, string> } => {
    const errors: Record<string, string> = {};
    // Define these or import from a shared constants file if they grow more complex
    const RATIO_METRICS = ["cpi", "cpm", "ctr", "cti", "cpc"];
    const VALUE_METRICS = ["spend", "clicks", "installs", "impressions"];
    const GROUP_COMPARISON_OPERATORS = ["%_avg_above", "%_avg_below", "%_total_above", "%_total_below"];
    const GROUP_COMPARISON_TOTAL_OPERATORS = ["%_total_above", "%_total_below"];
    const GROUP_COMPARISON_AVERAGE_OPERATORS = ["%_avg_above", "%_avg_below"];

    if (!formData.name.trim()) {
      errors.name = "Rule name is required.";
    } else if (formData.name.length > 255) {
      errors.name = "Rule name cannot exceed 255 characters.";
    }
    if (!formData.description?.trim()) {
      // Allow empty description based on current logic in handleSubmit (sets to null)
      // errors.description = "Description is required."; 
    }
    if (!formData.target?.trim()) {
      errors.target = "Target is required.";
    }
    if (formData.conditions.length === 0) {
      errors.conditions = "At least one condition is required.";
    } else {
      //if any action is rebalance
      const hasRebalanceAction = formData.actions.some(action => action.type === "rebalance_budget");
      if (hasRebalanceAction) {
        const srcConditionLength = formData.conditions.filter(c => c.group === "src").length;
        const dstConditionLength = formData.conditions.filter(c => c.group === "dst").length;
        if (srcConditionLength < 1) {
          errors.conditions = (errors.conditions ? errors.conditions + " " : "") + "At least one source condition is required for rebalance action.";
        }
        if (dstConditionLength < 1) {
          errors.conditions = (errors.conditions ? errors.conditions + " " : "") + "At least one destination condition is required for rebalance action.";
        }
      }

      for (let i = 0; i < formData.conditions.length; i++) {
        const condition = formData.conditions[i];
        const metric = condition.metric;
        const aggregation = condition.aggregation;
        const operator = condition.operator;

        // Group comparison operators must use specific aggregations.
        if (GROUP_COMPARISON_OPERATORS.includes(operator)) {
          if (RATIO_METRICS.includes(metric) && aggregation !== "total") {
            errors.conditions = (errors.conditions ? errors.conditions + " " : "") + `For operator ${operator}, metric ${metric} must use 'total' aggregation.`;
          } else if (VALUE_METRICS.includes(metric) && aggregation !== "avg") {
            errors.conditions = (errors.conditions ? errors.conditions + " " : "") + `For operator ${operator}, metric ${metric} must use 'avg' aggregation.`;
          }
          if (GROUP_COMPARISON_TOTAL_OPERATORS.includes(operator)) {
            if (aggregation !== "total") {
              errors.conditions = (errors.conditions ? errors.conditions + " " : "") + `For operator ${operator}, must use 'total' aggregation.`;
            }
          }
          if (GROUP_COMPARISON_AVERAGE_OPERATORS.includes(operator)) {
            if (aggregation !== "avg") {
              errors.conditions = (errors.conditions ? errors.conditions + " " : "") + `For operator ${operator}, must use 'avg' aggregation.`;
            }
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

      if (action.params) {
        const params = action.params as Record<string, any>;
        if (params.method === 'percentage' && params.value > 100) {
          errors[`action_${index}_value`] = "Percentage value cannot exceed 100%";
        }
        if (params.method === 'percentage' && params.value <= 0) {
          errors[`action_${index}_value`] = "Value must be greater than 0%";
        }
        if (params.method === 'value' && params.value <= 0) {
          errors[`action_${index}_value`] = "Value must be greater than $0";
        }
      }

      if (action.type === 'increase_budget' && action.params) {
        const params = action.params as Record<string, any>;
        if (params.method === 'percentage' && params.value > 50) {
          errors[`action_${index}_value`] = "Increase budget cannot exceed 50%";
        }
        if (params.method === 'value' && params.value > 200) {
          errors[`action_${index}_value`] = "Increase budget cannot exceed $200";
        }
      }
      if (action.type === 'set_budget' && action.params) {
        const params = action.params as Record<string, any>;
        if (params.value > 500) {
          errors[`action_${index}_value`] = "Set budget cannot exceed $500";
        }
      }

      if (action.type === 'rebalance_budget' && action.params) {
        const params = action.params as Record<string, any>;
        if (params.dst_split_mode === 'weight') {
          if (!params.dst_split_weight_map || Object.keys(params.dst_split_weight_map).length === 0) {
            errors[`action_${index}_weight_map`] = "Destination split weight map is required for rebalance action.";
          }
          // all value in weights must be greater than 0 and less than or equal to 100
          for (const key in params.dst_split_weight_map) {
            const weight = params.dst_split_weight_map[key];
            if (parseInt(key) > 0 && (weight <= 0 || weight > 100)) {
              errors[`action_${index}_weight_map`] = "All weights must be greater than 0 and less than or equal to 100.";
            }
          }
          // total value in weights must be equal to 100
          const totalWeight = Object.values(params.dst_split_weight_map).reduce((sum, weight) => Number(sum) + Number(weight), 0);
          if (totalWeight !== 100) {
            errors[`action_${index}_weight_map`] = "Total weight must equal 100% for rebalance action.";
          }
        }
      }

    });

    setValidationErrors(errors);
    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  };

  const handleSubmit = async () => {
    const { valid, errors: validationCheckErrors } = validateForm();
    if (!valid) {
      setValidationErrors(validationCheckErrors);
      return;
    }

    // Clean up actions before sending to API
    const cleanedActions = formData.actions.map((action): RuleAction => {
      let cleanedParams: Record<string, any> | null = null;
      const originalParams = action.params as Record<string, any> | null;
      if (action.type === "pause" || action.type === "start") {
        cleanedParams = {};
      } else if (originalParams) {
        cleanedParams = {};
        for (const key in originalParams) {
          const originalValue = originalParams[key];
          if (key === "method" && typeof originalValue === "string") {
            cleanedParams[key] = originalValue;
          } else if (key === "value") {
            if (action.type === "status_budget") {
              cleanedParams[key] = originalValue ? 1 : 0;
            } else {
              const numValue = Number(originalValue);
              cleanedParams[key] = originalValue !== null && !isNaN(numValue) ? numValue : null;
            }
          } else if (
            ["cap", "floor", "limit_change_value", "limit_change_percentage"].includes(key)
          ) {
            const numValue = Number(originalValue);
            cleanedParams[key] = originalValue !== null && !isNaN(numValue) ? numValue : null;
          } else {
            cleanedParams[key] = originalValue;
          }
        }
      }
      return {
        type: action.type,
        params: cleanedParams,
      };
    });

    const payload: RuleCreateInput = {
      ...formData,
      actions: cleanedActions,
      schedule_config: typeScheduleGrid === "DEFAULT" ? null : formData.schedule_config,
      filter_config: formData.filter_mode === "MANUAL" ? null : formData.filter_config,
    };

    payload.global_total_budget_cap =
      formData.global_total_budget_cap === null || isNaN(Number(formData.global_total_budget_cap))
        ? null
        : Number(formData.global_total_budget_cap);
    payload.global_total_budget_floor =
      formData.global_total_budget_floor === null || isNaN(Number(formData.global_total_budget_floor))
        ? null
        : Number(formData.global_total_budget_floor);

    if (payload.filter_mode === "MANUAL") {
      payload.filter_include = null;
      payload.filter_exclude = null;
    }

    if (payload.filter_config) {
      const budget_min_num = Number(payload.filter_config.budget_min);
      const budget_max_num = Number(payload.filter_config.budget_max);
      payload.filter_config.budget_min = isNaN(budget_min_num) ? null : budget_min_num;
      payload.filter_config.budget_max = isNaN(budget_max_num) ? null : budget_max_num;
    }

    if (payload.description === "") {
      payload.description = null;
    }

    if (mode === 'clone') {
      payload.clone_target_from = formData.clone_target_from || null;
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
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent
        className="w-full max-w-[1400px] sm:max-w-[1400px] max-h-[90vh] bg-white dark:bg-gray-950 flex flex-col"
        style={{ margin: 'auto' }}
      >
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">

            <DialogTitle className="text-2xl font-semibold text-gray-900 dark:text-white truncate">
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

        <div className="space-y-4 py-4 flex-1 overflow-y-auto">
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
                  onValueChange={value => {
                    // Filter out actions that are not allowed for the new target type
                    let allowedActions = formData.actions.filter(action => {
                      const actionDef = CreateRuleConst.actionType
                        .flatMap(group => group.options)
                        .find(opt => opt.value === action.type);
                      return actionDef?.allowedTargetTypes?.includes(value) ?? true;
                    });

                    // If no actions remain, add a default valid action for this target
                    if (allowedActions.length === 0) {
                      // Find the first valid action for this target type
                      const validActionDef = CreateRuleConst.actionType
                        .flatMap(group => group.options)
                        .find(opt => opt.allowedTargetTypes?.includes(value) && !opt.disabled);

                      if (validActionDef) {
                        const defaultAction = {
                          type: validActionDef.value,
                          params: null,
                        };
                        allowedActions = [defaultAction];
                      }
                    }

                    setFormData(prev => ({
                      ...prev,
                      target: value,
                      actions: allowedActions
                    }));
                  }}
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
                    {CreateRuleConst.typeTarget
                      .filter(target => target.disabled !== true)
                      //filter if type switch budget then can not select ad
                      .filter(target => ruleFormat === "standard" || target.value !== 'ad')
                      .map(target => (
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

          {
            renderSections.showStandardConditions && (
              <RuleConditionsSection
                appList={apps.map((app: any) => app.app_name)}
                formData={formData}
                handleAddCondition={handleAddCondition}
                handleRemoveCondition={handleRemoveCondition}
                updateCondition={updateCondition}
                validationErrors={validationErrors}
              />
            )
          }

          {
            renderSections.showSwitchBudgetConditions && (
              <RuleConditionsSectionSwitchBudget
                appList={apps.map((app: any) => app.app_name)}
                formData={formData}
                handleAddCondition={handleAddCondition}
                handleRemoveCondition={handleRemoveCondition}
                updateCondition={updateCondition}
                validationErrors={validationErrors} />
            )
          }

          <RuleActionsSection
            appList={apps.map((app: any) => app.app_name)}
            formData={formData}
            handleAddAction={handleAddAction}
            handleRemoveAction={handleRemoveAction}
            updateAction={updateAction}
            validationErrors={validationErrors}
            mode={mode}
          />

          {
            renderSections.showGlobalBudgetLimits && (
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
            )
          }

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
                  disabled={formData.schedule_config !== null}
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

              {mode === 'clone' && (
                <div className="flex items-center space-x-2 mt-2">
                  <Checkbox
                    id="clone-targets"
                    checked={!!formData.clone_target_from}
                    onCheckedChange={(checked) => {
                      const clone_target_from = checked ? (initialData?.id || null) : null
                      const filter_mode = checked ? (initialData?.filter_mode || 'MANUAL') : formData.filter_mode
                      const filter_config = checked ? initialData?.filter_config || null : formData.filter_config
                      setFormData(prev => ({
                        ...prev,
                        filter_mode: filter_mode,
                        filter_config: filter_config,
                        clone_target_from: clone_target_from,
                      }));
                    }
                    }
                  />
                  <Label htmlFor="clone-targets" className="text-sm font-medium">
                    Clone Targets
                  </Label>
                </div>
              )}
              <div>
                <div className="mt-4">
                  <Label>Target campaign selection mode</Label>
                  <Select
                    value={formData.filter_mode}
                    disabled={Boolean(mode === 'clone' && formData.clone_target_from)}
                    onValueChange={value => setFormData(prev => ({
                      ...prev,
                      filter_mode: value,
                      filter_config: value === "MANUAL" ? null : prev.filter_config,
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select campaign filter mode" />
                    </SelectTrigger>
                    <SelectContent>
                      {getEnabledOptions("campaignFilterMode").map(mode => (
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
                  <Label>Campaign Filters</Label>
                  <Card>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 items-start">
                        <div className="flex flex-col gap-4">
                          <div>
                            <Label>Name contains</Label>
                            <Input
                              value={formData.filter_config?.name_contains?.join(", ") || ""}
                              disabled={Boolean(mode === 'clone' && formData.clone_target_from)}
                              onChange={e =>
                                setFormData(prev => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    name_contains: e.target.value
                                      .split(",")
                                      .map(s => s.trim())
                                      .filter(Boolean),
                                  },
                                }))
                              }
                              placeholder="e.g., summer, promo"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Platform in</Label>
                            <MultiSelect
                              options={CreateRuleConst.platformsDevice.map(platform => ({
                                label: platform.label,
                                value: platform.value,
                              }))}
                              values={formData.filter_config?.platform_in || []}
                              onChange={selected =>
                                setFormData(prev => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    platform_in: selected,
                                  },
                                }))
                              }
                              placeholder="Select platforms"
                              className={Boolean(mode === 'clone' && formData.clone_target_from) ? "disabled w-full" : "w-full"}
                              renderValue={selected =>
                                selected.length
                                  ? CreateRuleConst.platformsDevice
                                    .filter(platform => selected.includes(platform.value))
                                    .map(platform => platform.label)
                                    .join(", ")
                                  : "Select platforms"
                              }
                              dropdownClassName="max-h-60 overflow-y-auto"
                              optionRender={({ option, checked }) => (
                                <div className="flex items-center gap-2">
                                  <span className="flex-1">{option.label}</span>
                                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                                </div>
                              )}
                              searchPlaceholder="Search platforms..."
                            />
                          </div>
                          <div>
                            <Label>Status in</Label>
                            <MultiSelect
                              options={[
                                { label: "Active", value: "active" },
                                { label: "Inactive", value: "inactive" },
                              ]}
                              values={formData.filter_config?.status_in || []}
                              onChange={selected =>
                                setFormData(prev => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    status_in: selected,
                                  },
                                }))
                              }
                              placeholder="Select statuses"
                              className={Boolean(mode === 'clone' && formData.clone_target_from) ? "disabled w-full" : "w-full"}
                              renderValue={selected =>
                                selected.length
                                  ? [
                                    { label: "Active", value: "active" },
                                    { label: "Inactive", value: "inactive" },
                                  ]
                                    .filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ")
                                  : "Select statuses"
                              }
                              dropdownClassName="max-h-60 overflow-y-auto"
                              optionRender={({ option, checked }) => (
                                <div className="flex items-center gap-2">
                                  <span className="flex-1">{option.label}</span>
                                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                                </div>
                              )}
                              searchPlaceholder="Search statuses..."
                            />
                          </div>
                          <div>
                            <Label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Games
                            </Label>
                            <MultiSelect
                              options={apps.map(
                                (app: { app_name: string; app_name_id: string }) => ({
                                  label: `${app.app_name_id} (${app.app_name})`,
                                  value: app.app_name_id,
                                })
                              )}
                              values={formData.filter_config?.app_code || []}
                              onChange={(selected: string[]) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    app_code: selected,
                                  },
                                }))
                              }
                              placeholder="Select games" className={Boolean(mode === 'clone' && formData.clone_target_from) ? "disabled w-full" : "w-full"}
                              renderValue={(selected: string[]) =>
                                selected.length
                                  ? apps
                                    .filter((app: { app_name_id: string }) =>
                                      selected.includes(app.app_name_id)
                                    )
                                    .map(
                                      (app: { app_name: string; app_name_id: string }) =>
                                        `${app.app_name}`
                                    )
                                    .join(", ")
                                  : "Select games"
                              }
                              dropdownClassName="max-h-60 overflow-y-auto"
                              optionRender={({
                                option,
                                checked,
                              }: {
                                option: { label: string; value: string };
                                checked: boolean;
                              }) => (
                                <div className="flex items-center gap-2">
                                  <span className="flex-1">{option.label}</span>
                                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                                </div>
                              )}
                              searchPlaceholder="Search games..."
                            />
                          </div>
                        </div>
                        <div className="flex flex-col gap-4">
                          <div>
                            <Label className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Countries
                            </Label>
                            <MultiSelect
                              options={countries.map(
                                (country: { name: string; code: string }) => ({
                                  label: `${country.code.toUpperCase()} - ${country.name}`,
                                  value: country.code,
                                })
                              )}
                              values={formData.filter_config?.country_code || []}
                              onChange={(selected: string[]) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    country_code: selected,
                                  },
                                }))
                              }
                              placeholder="Select countries"
                              className={Boolean(mode === 'clone' && formData.clone_target_from) ? "disabled w-full" : "w-full"}
                              renderValue={(selected: string[]) =>
                                selected.length
                                  ? countries
                                    .filter((country: { code: string }) =>
                                      selected.includes(country.code)
                                    )
                                    .map((country: { name: string }) => country.name)
                                    .join(", ")
                                  : "Select countries"
                              }
                              dropdownClassName="max-h-60 overflow-y-auto"
                              optionRender={({
                                option,
                                checked,
                              }: {
                                option: { label: string; value: string };
                                checked: boolean;
                              }) => (
                                <div className="flex items-center gap-2">
                                  <span className="flex-1">{option.label}</span>
                                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                                </div>
                              )}
                              searchPlaceholder="Search countries..."
                            />
                          </div>
                          <div>
                            <Label htmlFor="budget-min" className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Budget min
                            </Label>
                            <Input
                              id="budget-min"
                              type="number"
                              value={formData.filter_config?.budget_min ?? ""}
                              disabled={Boolean(mode === 'clone' && formData.clone_target_from)}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    budget_min: e.target.value === "" ? null : Number(e.target.value),
                                  },
                                }))
                              }
                              placeholder="e.g., 50"
                              className="mt-0"
                              min="0"
                            />
                          </div>
                          <div>
                            <Label htmlFor="budget-max" className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                              Budget max
                            </Label>
                            <Input
                              id="budget-max"
                              type="number"
                              value={formData.filter_config?.budget_max ?? ""}
                              disabled={Boolean(mode === 'clone' && formData.clone_target_from)}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  filter_config: {
                                    ...(prev.filter_config || defaultCampaignFilterConfig),
                                    budget_max: e.target.value === "" ? null : Number(e.target.value),
                                  },
                                }))
                              }
                              placeholder="e.g., 500"
                              className="mt-0"
                              min="0"
                            />
                          </div>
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
        </div >

        <div className="flex justify-end gap-2 pt-2 border-t">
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
      </DialogContent >
    </Dialog >
  );
}
