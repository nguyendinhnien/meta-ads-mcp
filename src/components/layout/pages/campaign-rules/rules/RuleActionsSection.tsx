"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { RuleAction, RuleCreateInput } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";

interface RuleActionsSectionProps {
  formData: RuleCreateInput;
  handleAddAction: () => void;
  handleRemoveAction: (index: number) => void;
  updateAction: (index: number, field: keyof RuleAction, value: any) => void;
  validationErrors?: Record<string, string>;
}

export default function RuleActionsSection({
  formData,
  handleAddAction,
  handleRemoveAction,
  updateAction,
  validationErrors,
}: RuleActionsSectionProps) {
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
            <div className="flex-1 space-y-4 grid grid-cols-1 gap-4">
              {formData.actions.length >= 1 && (<Label>Action #{index + 1}</Label>)}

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
                    <div className="mt-1">
                      <Select
                        value={action.value === 1 ? "on" : "off"}
                        onValueChange={(value) => updateAction(index, "value", value === "on" ? 1 : 0)}
                      >
                        <SelectTrigger id={`action-value-toggle-${index}`} className="w-20">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="on">ON</SelectItem>
                          <SelectItem value="off">OFF</SelectItem>
                        </SelectContent>
                      </Select>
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
                    min="1"
                    value={action.action_frequency || 60}
                    onChange={e => updateAction(index, "action_frequency", Number(e.target.value))}
                    placeholder="Enter frequency in minutes"
                    className="mt-1"
                  />
                </div>
              </div>
              {action.type != "status_budget" && (
                <div>
                  <div className="flex items-center space-x-2">
                    <Label htmlFor={`action-params-${index}`}>Params Advanced</Label>
                    <Checkbox
                      id={`action-params-toggle-${index}`}
                      checked={!!action.params}
                      onCheckedChange={(checked) => {
                        if (!checked) {
                          // Clear params when unchecked
                          updateAction(index, "params", null);
                        } else {
                          // Initialize with empty params when checked
                          updateAction(index, "params", { method: "", key: "", value: "" });
                        }
                      }}
                    />
                  </div>

                  {action.params && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-1">
                      <div>
                        <Label htmlFor={`action-params-method-${index}`}>Method</Label>
                        <Select
                          value={action.params?.method || ""}
                          onValueChange={value => {
                            const currentParams = action.params || {};
                            updateAction(index, "params", { ...currentParams, method: value });
                          }}
                        >
                          <SelectTrigger id={`action-params-method-${index}`}>
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="SET">SET</SelectItem>
                            <SelectItem value="UPDATE">UPDATE</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor={`action-params-key-${index}`}>Key</Label>
                        <Select
                          value={action.params?.key || ""}
                          onValueChange={value => {
                            const currentParams = action.params || {};
                            updateAction(index, "params", { ...currentParams, key: value });
                          }}
                        >
                          <SelectTrigger id={`action-params-key-${index}`}>
                            <SelectValue placeholder="Select key" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cap">cap</SelectItem>
                            <SelectItem value="min">min</SelectItem>
                            <SelectItem value="max">max</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor={`action-params-value-${index}`}>Value</Label>
                        <Input
                          id={`action-params-value-${index}`}
                          type="number"
                          value={action.params?.value || ""}
                          onChange={e => {
                            const currentParams = action.params || {};
                            updateAction(index, "params", { ...currentParams, value: Number(e.target.value) });
                          }}
                          placeholder="Enter value"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {validationErrors?.actions && (
          <p className="text-red-500 text-sm">{validationErrors.actions}</p>
        )}
      </CardContent>
    </Card>
  );
}
