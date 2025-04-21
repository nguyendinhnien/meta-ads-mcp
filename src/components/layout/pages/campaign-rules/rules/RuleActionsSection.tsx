"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { RuleAction, RuleCreateInput, IncreaseBudgetParams, DecreaseBudgetParams } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";

interface RuleActionsSectionProps {
  formData: RuleCreateInput;
  handleAddAction: () => void;
  handleRemoveAction: (index: number) => void;
  updateAction: <K extends keyof RuleAction>(index: number, field: K, value: RuleAction[K]) => void;
  validationErrors?: Record<string, string>;
}

export default function RuleActionsSection({
  formData,
  handleAddAction,
  handleRemoveAction,
  updateAction,
  validationErrors,
}: RuleActionsSectionProps) {

  const budgetActionTypes = ["increase_budget", "decrease_budget", "set_budget"];
  const showFrequency = (type: string) => budgetActionTypes.includes(type);
  const showValue = (type: string) => budgetActionTypes.includes(type);
  const showUnitSelector = (type: string) => ["increase_budget", "decrease_budget"].includes(type);
  const showAdvancedParams = (type: string) => ["increase_budget", "decrease_budget"].includes(type);

  // Helper to safely access params with type assertion, returns new empty object if null/undefined
  const getParams = (action: RuleAction): IncreaseBudgetParams | DecreaseBudgetParams => {
    if (typeof action.params === 'object' && action.params !== null && 'method' in action.params) {
      return action.params as IncreaseBudgetParams | DecreaseBudgetParams;
    }
    // Return a default structure if params are not valid or null
    return { method: 'percentage' };
  };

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
          // Cast params directly inside the map for each action
          const params = action.params as (IncreaseBudgetParams | DecreaseBudgetParams | null);
          const isIncrease = action.type === 'increase_budget';
          const isDecrease = action.type === 'decrease_budget';
          const isSet = action.type === 'set_budget';
          // Check if params object exists and has keys other than 'method'
          const advancedEnabled = !!params && Object.keys(params).some(k => k !== 'method');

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
                      onValueChange={(value) => {
                        // Reset logic when type changes
                        let defaultValue: number | string | null = null;
                        let defaultParams: RuleAction['params'] = null;
                        let defaultFrequency: number | null = 60; // Default frequency

                        if (value === 'increase_budget' || value === 'decrease_budget') {
                          defaultValue = 10;
                          defaultParams = { method: 'percentage' };
                        } else if (value === 'set_budget') {
                          defaultValue = ''; // Use empty string for initial controlled input state
                          defaultParams = null;
                        } else {
                          // For pause, start, delete, duplicate
                          defaultValue = null;
                          defaultParams = null;
                          defaultFrequency = null; // No frequency for general actions
                        }

                        updateAction(index, "type", value);
                        updateAction(index, "value", defaultValue);
                        updateAction(index, "params", defaultParams);
                        updateAction(index, "action_frequency", defaultFrequency);
                      }}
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

                  {showValue(action.type) && (
                    <div>
                      <Label htmlFor={`action-value-${index}`}>Value</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <Input
                          id={`action-value-${index}`}
                          type="number"
                          step={params?.method === 'percentage' ? "1" : "any"}
                          value={action.value ?? ''}
                          onChange={e => updateAction(index, "value", e.target.value === '' ? null : Number(e.target.value))}
                          placeholder={isSet ? "Enter budget" : "Enter value"}
                          className="flex-grow"
                        />
                        {showUnitSelector(action.type) && (
                          <Select
                            value={params?.method || 'percentage'}
                            onValueChange={(value: 'percentage' | 'value') => {
                              const currentParams = getParams(action);
                              updateAction(index, 'params', { ...currentParams, method: value });
                            }}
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
                        value={action.action_frequency ?? 60}
                        onChange={e => updateAction(index, "action_frequency", e.target.value === '' ? null : Number(e.target.value))}
                        placeholder="e.g., 60"
                        className="mt-1"
                      />
                    </div>
                  )}
                </div>

                {showAdvancedParams(action.type) && (
                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox
                      id={`action-params-toggle-${index}`}
                      checked={advancedEnabled}
                      onCheckedChange={(checked) => {
                        const baseParams = { method: params?.method || 'percentage' };
                        if (checked) {
                          // Initialize advanced fields based on action type
                          let advancedFields = {};
                          if (action.type === 'increase_budget') {
                            advancedFields = {
                              cap: (params as IncreaseBudgetParams)?.cap ?? '',
                              max_change_percent: (params as IncreaseBudgetParams)?.max_change_percent ?? '',
                              max_change_value: (params as IncreaseBudgetParams)?.max_change_value ?? ''
                            };
                          } else if (action.type === 'decrease_budget') {
                            advancedFields = {
                              floor: (params as DecreaseBudgetParams)?.floor ?? '',
                              min_change_percent: (params as DecreaseBudgetParams)?.min_change_percent ?? '',
                              min_change_value: (params as DecreaseBudgetParams)?.min_change_value ?? ''
                            };
                          }
                          updateAction(index, 'params', { ...baseParams, ...advancedFields });
                        } else {
                          // Remove advanced fields, keep only method
                          updateAction(index, 'params', baseParams);
                        }
                      }}
                      aria-label="Toggle advanced parameters"
                    />
                    <Label htmlFor={`action-params-toggle-${index}`} className="cursor-pointer">
                      Advanced Parameters
                    </Label>
                  </div>
                )}

                {showAdvancedParams(action.type) && advancedEnabled && params && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t mt-3">
                    {isIncrease && (
                      <>
                        <div>
                          <Label htmlFor={`action-params-cap-${index}`}>Cap (Max Budget)</Label>
                          <Input
                            id={`action-params-cap-${index}`}
                            type="number"
                            value={(params as IncreaseBudgetParams).cap ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as IncreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, cap: value });
                            }}
                            placeholder="Optional max budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-max-change-percent-${index}`}>Max Change (%)</Label>
                          <Input
                            id={`action-params-max-change-percent-${index}`}
                            type="number"
                            value={(params as IncreaseBudgetParams).max_change_percent ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as IncreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, max_change_percent: value });
                            }}
                            placeholder="Optional max % change"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-max-change-value-${index}`}>Max Change (Value)</Label>
                          <Input
                            id={`action-params-max-change-value-${index}`}
                            type="number"
                            value={(params as IncreaseBudgetParams).max_change_value ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as IncreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, max_change_value: value });
                            }}
                            placeholder="Optional max value change"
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
                            value={(params as DecreaseBudgetParams).floor ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as DecreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, floor: value });
                            }}
                            placeholder="Optional min budget"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-min-change-percent-${index}`}>Min Change (%)</Label>
                          <Input
                            id={`action-params-min-change-percent-${index}`}
                            type="number"
                            value={(params as DecreaseBudgetParams).min_change_percent ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as DecreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, min_change_percent: value });
                            }}
                            placeholder="Optional min % change"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`action-params-min-change-value-${index}`}>Min Change (Value)</Label>
                          <Input
                            id={`action-params-min-change-value-${index}`}
                            type="number"
                            value={(params as DecreaseBudgetParams).min_change_value ?? ""}
                            onChange={e => {
                              const currentParams = getParams(action) as DecreaseBudgetParams;
                              const value = e.target.value === '' ? undefined : Number(e.target.value);
                              updateAction(index, 'params', { ...currentParams, min_change_value: value });
                            }}
                            placeholder="Optional min value change"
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
        {validationErrors?.actions && (
          <p className="text-red-500 text-sm mt-2">{validationErrors.actions}</p>
        )}
      </CardContent>
    </Card>
  );
}
