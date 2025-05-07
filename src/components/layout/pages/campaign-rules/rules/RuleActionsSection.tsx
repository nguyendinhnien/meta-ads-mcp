"use client";
import React, { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { RuleAction, RuleCreateInput } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";

type UpdateActionParam = <K extends keyof Omit<RuleAction, 'value'> | 'param' | 'params'>(index: number, field: K, value: any, paramKey?: string) => void;

interface RuleActionsSectionProps {
  formData: RuleCreateInput;
  handleAddAction: () => void;
  handleRemoveAction: (index: number) => void;
  updateAction: UpdateActionParam;
  validationErrors?: Record<string, string>;
}

const advancedParamKeys: string[] = [
  'cap', 'max_change_percent', 'max_change_value', 'floor', 'min_change_percent', 'min_change_value'
];

export default function RuleActionsSection({
  formData,
  handleAddAction,
  handleRemoveAction,
  updateAction,
  validationErrors,
}: RuleActionsSectionProps) {

  const budgetActionTypes = ["increase_budget", "decrease_budget", "set_budget"];
  const showValueInput = (type: string) => budgetActionTypes.includes(type);
  const showFrequency = (type: string) => budgetActionTypes.includes(type);
  const showUnitSelector = (type: string) => ["increase_budget", "decrease_budget"].includes(type);
  const showAdvancedParams = (type: string) => ["increase_budget", "decrease_budget"].includes(type);

  const getParams = useCallback((action: RuleAction): Record<string, any> | null => {
    return (typeof action.params === 'object' && action.params !== null) ? action.params : null;
  }, []);

  const getParamValue = useCallback((action: RuleAction, key: string, defaultValue: any = '') => {
    const params = getParams(action);
    if (key === 'value' && params && (params[key] === null || params[key] === undefined)) {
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
                          className="flex-grow"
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
                            </SelectContent>
                          </Select>
                        )}
                      </div>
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

                {showAdvancedParams(action.type) && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t mt-4">
                    {isIncrease && (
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
                          <Label htmlFor={`action-params-max-change-percent-${index}`}>Max Change (%)</Label>
                          <Input
                            id={`action-params-max-change-percent-${index}`}
                            type="number"
                            value={getParamValue(action, 'max_change_percent')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'max_change_percent')}
                            placeholder="Optional max change %"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-max-change-value-${index}`}>Max Change (Value)</Label>
                          <Input
                            id={`action-params-max-change-value-${index}`}
                            type="number"
                            value={getParamValue(action, 'max_change_value')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'max_change_value')}
                            placeholder="Optional max change value"
                            className="mt-1"
                          />
                        </div>
                      </>
                    )}
                    {isDecrease && (
                      <>
                        <div>
                          <Label htmlFor={`action-params-floor-${index}`}>Floor (Min Budget)</Label>
                          <Input
                            id={`action-params-floor-${index}`}
                            type="number"
                            value={getParamValue(action, 'floor')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'floor')}
                            placeholder="Optional min budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-min-change-percent-${index}`}>Min Change (%)</Label>
                          <Input
                            id={`action-params-min-change-percent-${index}`}
                            type="number"
                            value={getParamValue(action, 'min_change_percent')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'min_change_percent')}
                            placeholder="Optional min change %"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-min-change-value-${index}`}>Min Change (Value)</Label>
                          <Input
                            id={`action-params-min-change-value-${index}`}
                            type="number"
                            value={getParamValue(action, 'min_change_value')}
                            onChange={e => updateAction(index, 'param', e.target.value, 'min_change_value')}
                            placeholder="Optional min change value"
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
