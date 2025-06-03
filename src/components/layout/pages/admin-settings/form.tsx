"use client";

import { useKeys } from "@/providers/keys-provider";
import { cn } from "@/lib/utils";
import { useState, useRef, useEffect } from "react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { zodResolver } from "@hookform/resolvers/zod";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import ConfirmAlert from "@/components/custom/confirm-alert";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";

import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";

import { WorkspaceConfig } from "@/lib/types";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
});

export const ConfigurationForm = () => {
  const { keys } = useKeys();
  const { isLoading, updateWorkspace, updateAccessTokenWorkspace } = useApiWorkspace();
  const [enableSystem, setEnableSystem] = useState(true);

  const { getGeneralData, doEnableSystem } = useApiAuthentication();

  const getGeneralDataRef = useRef(getGeneralData);

  useEffect(() => {
    const fetchData = async () => {
      const responseData = await getGeneralDataRef.current();
      if (responseData) {
        setEnableSystem(responseData?.enableSystem == 1);
      }
    };
    fetchData();
  }, []);

  const [emailNotifications, setEmailNotifications] = useState(false);
  const [weeklyReports, setWeeklyReports] = useState(false);

  const [confirmEnableSystem, setConfirmEnableSystem] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const name = values.name;

    // Update workspace name
    /* const response = await updateWorkspace({
      name,
    } as WorkspaceConfig);
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      toast.success("Updated workspace successfully");
    } */
  }

  const showConfirmEnableSystem = (checked: boolean) => {
    // setEnableSystem(checked);
    setConfirmEnableSystem(true);
  };
  const hideConfirmEnableSystem = (checked: boolean) => {
    if (!checked) {
      // setEnableSystem(false);
    }
    setConfirmEnableSystem(checked);
  };

  const handleEnableSystem = async () => {
    const enable = enableSystem ? 0 : 1;
    // Update System Status
    const response = await doEnableSystem({
      enable: enable,
    });
    if (response.result !== "success") {
      toast.error("Failed to update system status");
    } else {
      setEnableSystem(enable === 1);
      toast.success("Updated system status successfully");
    }
  };

  return (
    <>
      <div className="p-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Manage your system information and preferences.</CardDescription>
            </CardHeader>
            <CardContent className={cn("pointer-events-none opacity-20")}>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit">
                    <SaveIcon className="mr-2 h-4 w-4" />
                    Save Changes
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
          <div className="space-y-4">
            <Card className="hidden">
              <CardHeader>
                <CardTitle>Managements</CardTitle>
                <CardDescription>Management App, Pages</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Applications ({keys?.apps?.length ?? 0} apps)</Label>
                </div>
                <div className="flex items-center justify-between">
                  <Label>FanPages ({keys?.pages?.length ?? 0} pages)</Label>
                  <Button variant="outline">Manage</Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="p-6">
                <CardTitle className="text-destructive">ON/OFF SYSTEM</CardTitle>
                <CardDescription>All system processes.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6 pt-0">
                <div className="flex items-center justify-between">
                  <Switch
                    id="enable-system"
                    checked={enableSystem}
                    onCheckedChange={(checked) => showConfirmEnableSystem(checked)}
                  />
                  <span className="text-destructive">
                    <Label
                      htmlFor="enable-system"
                      className={cn(
                        "font-semibold transition-colors",
                        enableSystem ? "text-green-600 dark:text-green-400" : "text-destructive"
                      )}
                    >
                      {enableSystem
                        ? "System is ACTIVE"
                        : "System is INACTIVE"}
                    </Label>
                  </span>
                </div>
              </CardContent>
            </Card>
            {/* <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Configure your notification preferences.</CardDescription>
            </CardHeader>
            <CardContent className={cn("space-y-4", "pointer-events-none opacity-20")}>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notifications">Email Notifications</Label>
                  <p className="text-muted-foreground text-sm">Receive notifications via email.</p>
                </div>
                <Switch
                  id="email-notifications"
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="weekly-reports">Weekly Reports</Label>
                  <p className="text-muted-foreground text-sm">Receive weekly summary reports.</p>
                </div>
                <Switch
                  id="weekly-reports"
                  checked={weeklyReports}
                  onCheckedChange={setWeeklyReports}
                />
              </div>
            </CardContent>
          </Card> */}
          </div>
        </div>
      </div>
      <ConfirmAlert
        title="ON/OFF SYSTEM"
        description={`Are you sure you want to turn ${enableSystem ? "OFF" : "ON"} the system?`}
        open={confirmEnableSystem}
        setOpen={hideConfirmEnableSystem}
        onConfirm={handleEnableSystem}
        isLoading={isLoading}
      />
    </>
  );
};
