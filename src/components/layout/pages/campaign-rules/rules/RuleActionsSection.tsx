"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreateRuleConst } from "@/constants/rules-constants";
import { RuleAction, RuleCreateInput } from "@/lib/types-rule";
import { Plus, X } from "lucide-react";
import { useCallback } from "react";

type UpdateActionParam = <K extends keyof Omit<RuleAction, 'value'> | 'param' | 'params'>(index: number, field: K, value: any, paramKey?: string) => void;

interface RuleActionsSectionProps {
  formData: RuleCreateInput;
  handleAddAction: () => void;
  handleRemoveAction: (index: number) => void;
  updateAction: UpdateActionParam;
  validationErrors?: Record<string, string>;
}

const advancedParamKeys: string[] = [
  'cap', 'floor', 'limit_change_percentage', 'limit_change_value'
];

export default function RuleActionsSection({
  formData,
  handleAddAction,
  handleRemoveAction,
  updateAction,
  validationErrors,
}: RuleActionsSectionProps) {

  const budgetActionTypes = ["increase_budget", "decrease_budget", "set_budget", "rebalance_budget"];
  const showValueInput = (type: string) => budgetActionTypes.includes(type);
  const showFrequency = (type: string) => budgetActionTypes.includes(type);
  const showUnitSelector = (type: string) => ["increase_budget", "decrease_budget", "rebalance_budget"].includes(type);
  const showAdvancedParams = (type: string) => ["increase_budget", "decrease_budget", "rebalance_budget"].includes(type);
  const showGroupCondition = (type: string) => ["rebalance_budget"].includes(type);

  const getParams = useCallback((action: RuleAction): Record<string, any> | null => {
    return (typeof action.params === 'object' && action.params !== null) ? action.params : null;
  }, []);

  const getParamValue = useCallback((action: RuleAction, key: string, defaultValue: any = '') => {
    const params = getParams(action);
    if (key === 'value' && params && params['method'] === 'shift') {
      return 100;
    } else if (key === 'value' && params && (params[key] === null || params[key] === undefined)) {
      return 10;
    } else if (key === 'value' && !params) {
      return 10;
    }
    return params?.[key] ?? defaultValue;
  }, [getParams]);

  return (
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
            aria-label="Add new action"
          >
            <Plus className="h-4 w-4" />
            Add Action
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {formData.actions.map((action, index) => {
          const isIncrease = action.type === 'increase_budget';
          const isDecrease = action.type === 'decrease_budget';
          const isRebalance = action.type === 'rebalance_budget';
          const isSet = action.type === 'set_budget';

          const currentParams = getParams(action);
          const isAdvancedToggled = !!currentParams && advancedParamKeys.some((key: string) =>
            Object.prototype.hasOwnProperty.call(currentParams, key) &&
            currentParams[key as keyof typeof currentParams] !== null &&
            currentParams[key as keyof typeof currentParams] !== undefined &&
            currentParams[key as keyof typeof currentParams] !== ''
          );

          return (
            <div key={index} className="border p-4 rounded-md relative space-y-4">
              {formData.actions.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveAction(index)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove action ${index + 1}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
              <div className="flex-1 space-y-3">
                {formData.actions.length >= 1 && (<Label className="font-medium">Action #{index + 1}</Label>)}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div>
                    <Label htmlFor={`action-type-${index}`}>Action Type</Label>
                    <Select
                      value={action.type}
                      onValueChange={(value) => updateAction(index, "type", value)}
                    >
                      <SelectTrigger id={`action-type-${index}`} className="mt-1">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CreateRuleConst.actionType.map((group, groupIndex) => (
                          <SelectGroup key={groupIndex}>
                            <SelectLabel>{group.label}</SelectLabel>
                            {group.options.map(option => (
                              <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {showValueInput(action.type) && (
                    <div>
                      <Label htmlFor={`action-value-${index}`}>Value</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          id={`action-value-${index}`}
                          type="number"
                          step={getParamValue(action, 'method') === 'percentage' ? "1" : "any"}
                          value={getParamValue(action, 'value')}
                          onChange={e => updateAction(index, "param", e.target.value, 'value')}
                          placeholder={isSet ? "Enter budget" : "Enter value"}
                          disabled={getParamValue(action, 'method') === 'shift'}
                          className={`flex-grow ${validationErrors?.[`action_${index}_value`] ? 'border-red-500 focus:border-red-500' : ''}`}
                        />
                        {showUnitSelector(action.type) && (
                          <Select
                            value={getParamValue(action, 'method', 'percentage')}
                            onValueChange={(value) => updateAction(index, 'param', value, 'method')}
                          >
                            <SelectTrigger className="w-[80px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percentage">%</SelectItem>
                              <SelectItem value="value">Value</SelectItem>
                              {isRebalance && <SelectItem value="shift">Shift</SelectItem>}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                      {validationErrors?.[`action_${index}_value`] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors[`action_${index}_value`]}</p>
                      )}
                    </div>
                  )}

                  {showFrequency(action.type) && (
                    <div>
                      <Label htmlFor={`action-frequency-${index}`}>Action Frequency (minutes)</Label>
                      <Input
                        id={`action-frequency-${index}`}
                        type="number"
                        min="1"
                        value={action.action_frequency ?? ''}
                        onChange={e => updateAction(index, "action_frequency", e.target.value)}
                        placeholder="e.g., 60"
                        className="mt-1"
                      />
                    </div>
                  )}
                </div>

                {showGroupCondition(action.type) && (
                  <div className="pt-4 border-t mt-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Source Conditions */}
                      <div>
                        <Label className="mb-2 block">Source Conditions</Label>
                        <div className="border rounded-md p-3 max-h-[200px] overflow-y-auto">
                          {formData.conditions.map((condition, conditionIndex) => {
                            // Get the current selected source condition indices
                            const sourceIndices = getParamValue(action, 'src_conditions_index', []);
                            const isSelected = Array.isArray(sourceIndices) &&
                              sourceIndices.includes(conditionIndex.toString());

                            return (
                              <div key={conditionIndex} className="flex items-center space-x-2 py-1">
                                <input
                                  type="checkbox"
                                  id={`source-condition-checkbox-${index}-${conditionIndex}`}
                                  checked={isSelected}
                                  onChange={(e) => {
                                    const currentIndices = Array.isArray(sourceIndices) ? [...sourceIndices] : [];
                                    if (e.target.checked) {
                                      if (!currentIndices.includes(conditionIndex.toString())) {
                                        currentIndices.push(conditionIndex.toString());
                                      }
                                    } else {
                                      const indexPos = currentIndices.indexOf(conditionIndex.toString());
                                      if (indexPos !== -1) {
                                        currentIndices.splice(indexPos, 1);
                                      }
                                    }
                                    updateAction(index, 'param', currentIndices, 'src_conditions_index');
                                  }}
                                  className="rounded border-gray-300"
                                />
                                <Label
                                  htmlFor={`source-condition-checkbox-${index}-${conditionIndex}`}
                                  className="text-sm font-normal cursor-pointer"
                                >
                                  Condition #{conditionIndex + 1}: {condition.metric} {condition.operator} {condition.value}
                                </Label>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Select source conditions (budget will be taken from these)
                        </p>
                      </div>

                      {/* Destination Conditions */}
                      <div>
                        <Label className="mb-2 block">Destination Conditions</Label>
                        <div className="border rounded-md p-3 max-h-[200px] overflow-y-auto">
                          {formData.conditions.map((condition, conditionIndex) => {
                            // Get the current selected destination condition indices
                            const destIndices = getParamValue(action, 'dst_conditions_index', []);
                            const isSelected = Array.isArray(destIndices) &&
                              destIndices.includes(conditionIndex.toString());

                            return (
                              <div key={conditionIndex} className="flex items-center space-x-2 py-1">
                                <input
                                  type="checkbox"
                                  id={`destination-condition-checkbox-${index}-${conditionIndex}`}
                                  checked={isSelected}
                                  onChange={(e) => {
                                    const currentIndices = Array.isArray(destIndices) ? [...destIndices] : [];
                                    if (e.target.checked) {
                                      if (!currentIndices.includes(conditionIndex.toString())) {
                                        currentIndices.push(conditionIndex.toString());
                                      }
                                    } else {
                                      const indexPos = currentIndices.indexOf(conditionIndex.toString());
                                      if (indexPos !== -1) {
                                        currentIndices.splice(indexPos, 1);
                                      }
                                    }
                                    updateAction(index, 'param', currentIndices, 'dst_conditions_index');
                                  }}
                                  className="rounded border-gray-300"
                                />
                                <Label
                                  htmlFor={`destination-condition-checkbox-${index}-${conditionIndex}`}
                                  className="text-sm font-normal cursor-pointer"
                                >
                                  Condition #{conditionIndex + 1}: {condition.metric} {condition.operator} {condition.value}
                                </Label>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Select destination conditions (budget will be added to these)
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {showAdvancedParams(action.type) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t mt-4">
                    {(
                      <>
                        <div>
                          <Label htmlFor={`action-params-cap-${index}`}>Cap (Max Budget)</Label>
                          <Input
                            id={`action-params-cap-${index}`}
                            type="number"
                            value={getParamValue(action, 'cap')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'cap')}
                            placeholder="Optional max budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-limit-change-percent-${index}`}>Limit Change - Max allowed change %</Label>
                          <Input
                            id={`action-params-limit-change-percent-${index}`}
                            type="number"
                            value={getParamValue(action, 'limit_change_percentage')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'limit_change_percentage')}
                            placeholder="Optional limit change %"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-limit-change-value-${index}`}>Limit Change - Max allowed change value</Label>
                          <Input
                            id={`action-params-limit-change-value-${index}`}
                            type="number"
                            value={getParamValue(action, 'limit_change_value')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'limit_change_value')}
                            placeholder="Optional limit change value"
                            className="mt-1"
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {validationErrors?.form && (
          <p className="text-red-500 text-sm mt-1">{validationErrors.form}</p>
        )}
      </CardContent>
    </Card>
  );
}
