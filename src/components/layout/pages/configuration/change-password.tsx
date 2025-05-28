"use client";

import { useKeys } from "@/providers/keys-provider";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2Icon } from "lucide-react";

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

import { UserConfig, WorkspaceConfig } from "@/lib/types";

const formSchema = z.object({
  oldPassword: z.string({
    required_error: "Old password is required.",
  }).min(1, "Old password is required."),
  newPassword: z.string({
    required_error: "New password is required.",
  }).min(1, "New password is required."),
  confirmPassword: z.string({
    required_error: "Confirm password is required.",
  }).min(1, "Confirm password is required."),
});

export const ChangePasswordForm = ({ userInfo }: { userInfo?: UserConfig }) => {


  const { isLoading, isError, updateProfile } = useApiUser();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const oldPassword = values.oldPassword;
    const newPassword = values.newPassword;
    const confirmPassword = values.confirmPassword;

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }

    // Update Profile
    const response = await updateProfile({
      userCode: userInfo?.userCode ?? "",
      oldPassword, newPassword
    });
    console.log("Change Password Response:", response);
    if (response.result !== "success") {
      toast.error(response.error);

    } else {
      toast.success("Changed password successfully");
      form.reset({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex items-center gap-4">
          <FormField
            control={form.control}
            name="oldPassword"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Old Password</FormLabel>
                <FormControl>
                  <Input {...field} type="password" autoComplete="current-password" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="w-full"></div>
        </div>
        <div className="flex items-center gap-4">
          <FormField
            control={form.control}
            name="newPassword"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>New Password</FormLabel>
                <FormControl>
                  <Input {...field} type="password" autoComplete="new-password" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Confirm Password</FormLabel>
                <FormControl>
                  <Input {...field} type="password" autoComplete="new-password" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={isLoading}>
          <SaveIcon className="h-4 w-4" />
          {isLoading ? (
            <Loader2Icon className="h-5 w-5 animate-spin" />
          ) : (
            <span>Change Password</span>
          )}
        </Button>
      </form>
    </Form>
  );
};
