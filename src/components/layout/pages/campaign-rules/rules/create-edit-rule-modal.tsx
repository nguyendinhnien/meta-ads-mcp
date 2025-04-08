"use client";
import { useState, useEffect } from "react";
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
  const defaultValues: RuleCreateInput = {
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
    requires_approval: true,
    max_change: 0.00,
    cooldown_period: 3600,
    enabled: false
  };

  const [formData, setFormData] = useState<RuleCreateInput>(defaultValues);

  useEffect(() => {
    if (initialData && (mode === 'edit' || mode === 'clone')) {
      setFormData({
        name: mode === 'clone' ? `${initialData.name} (Clone)` : initialData.name,
        description: initialData.description,
        conditions: initialData.conditions,
        actions: initialData.actions,
        requires_approval: initialData.requires_approval,
        max_change: initialData.max_change,
        cooldown_period: initialData.cooldown_period,
        enabled: mode === 'clone' ? false : initialData.enabled
      });
    } else {
      setFormData(defaultValues);
    }
  }, [initialData, mode]);

  const handleAddCondition = () => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, { metric: "cpi", operator: ">", value: 0 }]
    }));
  };

  const handleRemoveCondition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index)
    }));
  };

  const updateCondition = (index: number, field: keyof RuleCondition, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.map((condition, i) =>
        i === index ? { ...condition, [field]: value } : condition
      )
    }));
  };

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

  const handleSubmit = async () => {
    setIsSubmitting(true);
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

          {/* <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Action Settings</CardTitle>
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
                <div key={index} className="flex gap-4 items-start">
                  <div className="flex-1 grid gap-4" style={{ gridTemplateColumns: "3fr 2fr 2fr" }}>
                    <Select
                      value={action.target}
                      onValueChange={value => updateAction(index, "target", value)}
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

                    <Select
                      value={action.type}
                      onValueChange={value => updateAction(index, "type", value)}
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

                    <Input
                      type="number"
                      step="any"
                      value={action.value}
                      onChange={e => updateAction(index, "value", Number(e.target.value))}
                      placeholder="Value"
                    />
                  </div>

                  {formData.actions.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveAction(index)}
                      className="shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card> */}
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
                      <Label>Budget Change</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.actions[0].value}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          actions: [{
                            ...prev.actions[0],
                            value: Number(e.target.value)
                          }]
                        }))}
                        placeholder="Enter percentage"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Maximum Change</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.max_change}
                        onChange={e => setFormData(prev => ({
                          ...prev,
                          max_change: Number(e.target.value)
                        }))}
                        placeholder="Enter maximum percentage"
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>

            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rule Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Cooldown Period (hours)</Label>
                <Input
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

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="approval"
                  checked={formData.requires_approval}
                  onCheckedChange={(checked) =>
                    setFormData(prev => ({ ...prev, requires_approval: checked as boolean }))
                  }
                />
                <Label htmlFor="approval">Require approval before applying changes</Label>
              </div>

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
