"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { RuleCondition, RuleCreateInput } from "@/lib/types-rule";
import { CreateRuleConst } from "@/constants/rules-constants";

interface RuleConditionsSectionProps {
  formData: RuleCreateInput;
  handleAddCondition: () => void;
  handleRemoveCondition: (index: number) => void;
  updateCondition: (index: number, field: keyof RuleCondition, value: string | number) => void;
  validationErrors?: Record<string, string>;
}

export default function RuleConditionsSection({
  formData,
  handleAddCondition,
  handleRemoveCondition,
  updateCondition,
  validationErrors,
}: RuleConditionsSectionProps) {
  return (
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
                    {CreateRuleConst.metrics.map((group, groupIndex) => (
                      <SelectGroup key={groupIndex}>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.options.map(metric => (
                          <SelectItem key={metric.value} value={metric.value} disabled={metric.disabled}>
                            {metric.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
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
                    {CreateRuleConst.operators.map((group, groupIndex) => (
                      <SelectGroup key={groupIndex}>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.options.map(op => (
                          <SelectItem key={op.value} value={op.value} disabled={op.disabled}>
                            {op.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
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
                  {validationErrors?.aggregation && (
                    <p id="rule-name-error" className="text-red-500 text-sm mt-1">{validationErrors.aggregation}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
        {validationErrors?.conditions && (
          <p className="text-red-500 text-sm">{validationErrors.conditions}</p>
        )}
      </CardContent>
    </Card>
  );
}
