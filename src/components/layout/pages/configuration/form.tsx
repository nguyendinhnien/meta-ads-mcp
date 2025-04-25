"use client";

import { useKeys } from "@/providers/keys-provider";
import { cn } from "@/lib/utils";
import { useState } from "react";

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
import { ThemeSelector } from "@/components/custom/theme-selector";
import { zodResolver } from "@hookform/resolvers/zod";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { DialogListApps } from "./apps/list-apps";

import { WorkspaceConfig } from "@/lib/types";

const formSchema = z.object({
  workspaceName: z.string().min(2, {
    message: "Workspace name must be at least 2 characters.",
  }),
  accessToken: z.string(),
});

export const ConfigurationForm = ({ workspace }: { workspace: WorkspaceConfig }) => {
  const { keys } = useKeys();
  const { updateWorkspace, updateAccessTokenWorkspace } = useApiWorkspace();

  const [emailNotifications, setEmailNotifications] = useState(false);
  const [weeklyReports, setWeeklyReports] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      workspaceName: workspace.name,
      accessToken: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const name = values.workspaceName;
    const accessToken = values.accessToken;

    // Update workspace name
    const response = await updateWorkspace({
      workspaceCode: workspace.workspaceCode,
      name,
    } as WorkspaceConfig);
    if (response.result !== "success") {
      toast.error("Failed to update workspace");
    } else {
      toast.success("Updated workspace successfully");
    }

    // Update access token
    if (accessToken != "") {
      const response = await updateAccessTokenWorkspace({
        workspaceCode: workspace.workspaceCode,
        accessToken,
      });
      if (response.result !== "success") {
        toast.error("Failed to update access token");
      } else {
        toast.success("Updated access token successfully");
        form.setValue("accessToken", "");
      }
    }
  }

  return (
    <div className="p-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>Manage your workspace information and preferences.</CardDescription>
          </CardHeader>
          <CardContent className={cn(false && "pointer-events-none opacity-20")}>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="workspaceName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Workspace Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="accessToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Access Token</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormDescription>Ignore if you don&apos;t have to change</FormDescription>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                />

                <Button type="submit">
                  <Save className="mr-2 h-4 w-4" />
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
                <DialogListApps />
              </div>
              <div className="flex items-center justify-between">
                <Label>FanPages ({keys?.pages?.length ?? 0} pages)</Label>
                <Button variant="outline">Manage</Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            {/* <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how the dashboard looks.</CardDescription>
            </CardHeader> */}
            <CardContent className="space-y-4 pt-4">
              {/* <div className="flex items-center justify-between">
                <Label htmlFor="theme">Dark mode</Label>
                <ThemeToggle />
              </div> */}
              <div className="flex items-center justify-between">
                <ThemeSelector />
              </div>
            </CardContent>
          </Card>
          <Card>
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
          </Card>
        </div>
      </div>
    </div>
  );
};
