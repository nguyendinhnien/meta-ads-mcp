"use client";

import { useKeys } from "@/providers/keys-provider";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { useApiUser } from "@/lib/hooks/use-api-user";
import { DialogListApps } from "./apps/list-apps";

import { UpdateProfileForm } from "./update-profile";
import { ChangePasswordForm } from "./change-password";

import { UserConfig, WorkspaceConfig } from "@/lib/types";

const formSchema = z.object({
  firstName: z.string().min(2, {
    message: "First name must be at least 2 characters.",
  }),
  lastName: z.string().min(2, {
    message: "Last name must be at least 2 characters.",
  }),
});

export const ConfigurationForms = ({ userInfo }: { userInfo?: UserConfig }) => {
  const { keys } = useKeys();
  const [view, setView] = useState("update_profile");

  const handleChangeView = (value: string) => {
    setView(value);
  }

  const { isLoading, isError, updateProfile } = useApiUser();
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [weeklyReports, setWeeklyReports] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: userInfo?.firstName,
      lastName: userInfo?.lastName,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const firstName = values.firstName;
    const lastName = values.lastName;

    // Update Profile
    const response = await updateProfile({
      userCode: userInfo?.userCode ?? "",
      firstName, lastName
    });
    if (response.result !== "success") {
      toast.error("Failed to update profile");
    } else {
      toast.success("Updated profile successfully");
    }
  }

  return (
    <div className="p-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>Manage your information and preferences.</CardDescription>
          </CardHeader>
          <CardContent className={cn("pointer-events-noneX opacity-20X")}>


            <Tabs value={view} onValueChange={handleChangeView} className="flex flex-col justify-start gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="view-selector" className="sr-only">
                  View
                </Label>
                <TabsList className="flex">
                  <TabsTrigger value="update_profile">
                    Update Profile
                  </TabsTrigger>
                  <TabsTrigger value="change_password">Change Password</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="update_profile" className="relative pt-2">
                <UpdateProfileForm userInfo={userInfo} />
              </TabsContent>
              <TabsContent value="change_password" className="relative pt-2">
                <ChangePasswordForm userInfo={userInfo} />
              </TabsContent>

            </Tabs>





          </CardContent>
        </Card>
        <div className="col-span-2 lg:col-span-1 space-y-4">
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
