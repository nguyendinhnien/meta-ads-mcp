"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { RotateCcwIcon, SaveIcon, SettingsIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ChangeIndicator, ChangeSummary, FieldWrapper } from "@/components/ui/change-indicator";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { useFormChanges } from "@/lib/hooks/use-form-changes";

import ConfirmAlert from "@/components/custom/confirm-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Form schema for validation
const optimizerSettingsSchema = z.object({
  "rules-action_pending_timeout_minutes": z.number().int().min(1).optional(),
  "safety-budget_increase_safety_percent_limit": z.number().int().min(0).max(10000).optional(),
  "safety-budget_increase_safety_value_limit": z.number().int().min(0).optional(),
  "safety-entity_budget_safety_limit": z.number().int().min(0).optional(),
  "safety-product_budget_safety_limit": z.number().int().min(0).optional(),
  "safety-allow_inactive_entity_safety_bypass": z.boolean().optional(),
});

type OptimizerSettingsForm = z.infer<typeof optimizerSettingsSchema>;

export const ConfigurationForm = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [originalValues, setOriginalValues] = useState<OptimizerSettingsForm | null>(null);

  const { getOptimizerSettings, updateOptimizerSettings, restoreOptimizerDefaults } = useApiRule();

  const form = useForm<OptimizerSettingsForm>({
    resolver: zodResolver(optimizerSettingsSchema),
    mode: "onSubmit",
    defaultValues: {},
  });

  // Initialize change tracking hook
  const {
    changedFields,
    hasChanges,
    getChangedValues,
    isFieldChanged,
    getFieldChangeInfo,
    resetChanges,
  } = useFormChanges({
    form,
    originalValues,
  });

  // Fetch current settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsFetching(true);
        const response = await getOptimizerSettings();

        if (response?.status === 200) {
          const settings = response.data;
          setOriginalValues(settings);
          form.reset(settings);
        } else {
          toast.error("Failed to fetch optimizer settings");
        }
      } catch (error) {
        console.error('Error fetching settings:', error);
        toast.error("Failed to fetch optimizer settings");
      } finally {
        setIsFetching(false);
      }
    };

    fetchSettings();
  }, []);

  // Handle form submission
  const onSubmit = async (data: OptimizerSettingsForm) => {
    try {
      setIsLoading(true);

      if (!hasChanges) {
        toast.info("No changes to save");
        return;
      }

      // Get only the changed values from the hook
      const changedValues = getChangedValues();

      const response = await updateOptimizerSettings(changedValues);

      if (response?.status === 200) {
        const changedCount = Object.keys(changedValues).length;
        toast.success(`${changedCount} setting${changedCount !== 1 ? 's' : ''} updated successfully`);

        // Update original values to reflect the changes
        console.log('Updated fields:', response.data.updated_fields);
        setOriginalValues(prev => ({
          ...prev,
          ...response.data.updated_fields
        }));
      } else {
        toast.error("Failed to update optimizer settings");
      }
    } catch (error: any) {
      console.error('Error updating settings:', error);
      toast.error("Failed to update optimizer settings");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle restore defaults
  const handleRestoreDefaults = async () => {
    try {
      setIsLoading(true);

      const response = await restoreOptimizerDefaults();

      if (response?.status === 200) {
        toast.success("Settings restored to defaults successfully");
        // Refetch settings to get the new defaults
        window.location.reload();
      } else {
        toast.error("Failed to restore default settings");
      }
    } catch (error: any) {
      console.error('Error restoring defaults:', error);
      const errorMessage = error.response?.data?.detail?.message || "Failed to restore default settings";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
      setShowResetConfirm(false);
    }
  };

  if (isFetching) {
    return (
      <div className="p-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5" />
              Optimizer Settings
            </CardTitle>
            <CardDescription>Loading settings...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-5 w-5" />
            Optimizer Settings
          </CardTitle>
          <CardDescription>
            Configure optimizer business logic settings. Changes are applied at runtime without requiring restart.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Change Summary */}
              {originalValues && (
                <ChangeSummary
                  changedFields={changedFields}
                  totalFields={Object.keys(optimizerSettingsSchema.shape).length}
                  className="mb-4"
                />
              )}

              <Tabs defaultValue="rule" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="rule">Rule</TabsTrigger>
                  <TabsTrigger value="actions">Actions</TabsTrigger>
                </TabsList>
                {/* Safety Configuration Tab */}
                <TabsContent value="rule" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rules-action_pending_timeout_minutes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Action Pending Timeout Minutes
                            {isFieldChanged(field.name) && (
                              <ChangeIndicator
                                {...getFieldChangeInfo(field.name)}
                              />
                            )}
                          </FormLabel>
                          <FormControl>
                            <FieldWrapper isChanged={isFieldChanged(field.name)}>
                              <Input
                                type="number"
                                step="1"
                                min="1"
                                placeholder="Enter timeout in minutes"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FieldWrapper>
                          </FormControl>
                          <FormDescription>
                            Timeout in minutes for pending actions before they are expired
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Safety Configuration Tab */}
                <TabsContent value="safety" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="safety-budget_increase_safety_percent_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Budget Increase Safety Percent Limit
                            {isFieldChanged(field.name) && (
                              <ChangeIndicator
                                {...getFieldChangeInfo(field.name)}
                              />
                            )}
                          </FormLabel>
                          <FormControl>
                            <FieldWrapper isChanged={isFieldChanged(field.name)}>
                              <Input
                                type="number"
                                step="1"
                                placeholder="Enter percent limit"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FieldWrapper>
                          </FormControl>
                          <FormDescription>
                            Maximum percentage increase allowed for budget changes (0-10000)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="safety-budget_increase_safety_value_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Budget Increase Safety Value Limit
                            {isFieldChanged(field.name) && (
                              <ChangeIndicator
                                {...getFieldChangeInfo(field.name)}
                              />
                            )}
                          </FormLabel>
                          <FormControl>
                            <FieldWrapper isChanged={isFieldChanged(field.name)}>
                              <Input
                                type="number"
                                step="1"
                                placeholder="Enter value limit"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FieldWrapper>
                          </FormControl>
                          <FormDescription>
                            Maximum absolute value increase allowed for budget changes
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="safety-entity_budget_safety_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Entity Budget Safety Limit
                            {isFieldChanged(field.name) && (
                              <ChangeIndicator
                                {...getFieldChangeInfo(field.name)}
                              />
                            )}
                          </FormLabel>
                          <FormControl>
                            <FieldWrapper isChanged={isFieldChanged(field.name)}>
                              <Input
                                type="number"
                                step="1"
                                placeholder="Enter entity limit"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FieldWrapper>
                          </FormControl>
                          <FormDescription>
                            Maximum budget limit for individual entities
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="safety-product_budget_safety_limit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            Product Budget Safety Limit
                            {isFieldChanged(field.name) && (
                              <ChangeIndicator
                                {...getFieldChangeInfo(field.name)}
                              />
                            )}
                          </FormLabel>
                          <FormControl>
                            <FieldWrapper isChanged={isFieldChanged(field.name)}>
                              <Input
                                type="number"
                                step="1"
                                placeholder="Enter product limit"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              />
                            </FieldWrapper>
                          </FormControl>
                          <FormDescription>
                            Maximum budget limit for products
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                  </div>

                  <div className="pt-4">
                    <FormField
                      control={form.control}
                      name="safety-allow_inactive_entity_safety_bypass"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base flex items-center gap-2">
                              Allow Inactive Entity Safety Bypass
                              {isFieldChanged(field.name) && (
                                <ChangeIndicator
                                  {...getFieldChangeInfo(field.name)}
                                />
                              )}
                            </FormLabel>
                            <FormDescription>
                              Allow bypassing safety limits for inactive entities
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value || false}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                {/* Actions Tab */}
                <TabsContent value="actions" className="space-y-4">
                  <div className="flex flex-col items-center justify-center py-8 space-y-4">
                    <div className="text-center space-y-2">
                      <h3 className="text-lg font-semibold">Restore Default Settings</h3>
                      <p className="text-muted-foreground max-w-md">
                        Reset all optimizer settings to their default values.
                        This action cannot be undone and will overwrite all current configurations.
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowResetConfirm(true)}
                      disabled={isLoading}
                      className="w-fit"
                    >
                      <RotateCcwIcon className="mr-2 h-4 w-4" />
                      Restore Defaults
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t">
                <Button
                  type="submit"
                  disabled={isLoading || !hasChanges}
                  variant={hasChanges ? "default" : "secondary"}
                >
                  {isLoading ? (
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : (
                    <SaveIcon className="mr-2 h-4 w-4" />
                  )}
                  {hasChanges ? `Save ${changedFields.size} Change${changedFields.size !== 1 ? 's' : ''}` : 'No Changes to Save'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetChanges}
                  disabled={isLoading || isFetching || !hasChanges}
                >
                  {hasChanges ? 'Reset Changes' : 'Refresh'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Confirmation Dialog for Reset Defaults */}
      <ConfirmAlert
        open={showResetConfirm}
        setOpen={setShowResetConfirm}
        title="Restore Default Settings"
        description="Are you sure you want to restore all settings to their default values? This action cannot be undone and will overwrite all current configurations."
        onConfirm={handleRestoreDefaults}
        isLoading={isLoading}
      />
    </div>
  );
};
