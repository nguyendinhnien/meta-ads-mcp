"use client";

import { useKeys } from "@/providers/keys-provider";
import { cn, formatLimit } from "@/lib/utils";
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

import { LimitConfig, WorkspaceConfig } from "@/lib/types";
import { Separator } from "@/components/ui/separator";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
});

export const ConfigurationForm = () => {
  const { keys, setKeys } = useKeys();
  const { isLoading, updateWorkspace, updateAccessTokenWorkspace } = useApiWorkspace();
  const [enableSystem, setEnableSystem] = useState(true);

  const [limits, setLimits] = useState<LimitConfig[]>(keys?.limits || []);

  const { getGeneralData, doUpdateLimits } = useApiAuthentication();

  const getGeneralDataRef = useRef(getGeneralData);

  useEffect(() => {
    const fetchData = async () => {
      const responseData = await getGeneralDataRef.current();
      if (responseData) {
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


  const handleSave = async () => {
    // Update System Limits
    const response = await doUpdateLimits({
      limits,
    });
    if (response.result !== "success") {
      toast.error("Failed to update system limits");
    } else {
      toast.success("Updated system limits successfully");
      setKeys((prevKeys) => ({ ...prevKeys, limits }));
    }
  };

  const handleChangeLimit = (code: string, value: string) => {
    const updatedLimits = limits.map(it => {
      if (it.code === code) {

        const val = parseFloat(value) * (it.note == 'cents' ? 100 : 1); // Convert cents to dollars if needed

        return { ...it, maxValue: val };  // Update the maxValue for the specific limit
      }
      return it as LimitConfig;  // Return the limit unchanged if it doesn't match
    });
    // Update the keys state with the new limits
    if (updatedLimits) {
      setLimits(updatedLimits);
    }
  };

  return (
    <>
      <div className="p-4">
        <div className="flex items-center justify-center gap-4">
          <Card className="">
            <CardHeader>
              <CardTitle>Config Rule / Limits</CardTitle>
              <CardDescription>Manage your system config rules and limits.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4">
                <div className="flex items-start flex-col justify-between">
                  <Separator className="my-2" />
                  <span className="font-bold">Limits</span>
                </div>
                <div className="w-full flex items-start justify-between flex-wrap">
                  {limits?.filter(it => !it.code.includes('rule_')).map(it => (
                    <div key={it.code} className="w-1/2 p-2">
                      <Card className="p-2 mb-4 shadow-sm border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold">{it.code}</CardTitle>
                          <CardDescription className="text-xs">{it.name}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center gap-2 relative">
                            <Input
                              id={it.code}
                              name={it.code}
                              value={it.maxValue / (it.note === 'cents' ? 100 : 1)} // Convert cents to dollars if needed
                              onChange={(e) => handleChangeLimit(it.code, e.target.value)}
                              className="pr-10"
                            />
                            <span className="absolute right-2 text-muted-foreground text-sm font-medium">
                              {it.note === 'cents' ? "$" : it.note}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
                <div className=" mt-4 flex items-start flex-col justify-between">
                  <Separator className="my-2" />
                  <span className="font-bold">Rules</span>
                </div>

                <div className="w-full flex items-start justify-between flex-wrap">
                  {limits?.filter(it => it.code.includes('rule_')).map(it => (
                    <div key={it.code} className="w-1/2 p-2">
                      <Card className="p-2 mb-4 shadow-sm border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base font-semibold">{it.code}</CardTitle>
                          <CardDescription className="text-xs">{it.name}</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center gap-2 relative">
                            <Input
                              id={it.code}
                              name={it.code}
                              value={it.maxValue / (it.note === 'cents' ? 100 : 1)} // Convert cents to dollars if needed
                              onChange={(e) => handleChangeLimit(it.code, e.target.value)}
                              className="pr-10"
                            />
                            <span className="absolute right-2 text-muted-foreground text-sm font-medium">
                              {it.note === 'cents' ? "$" : it.note}
                            </span>
                          </div>
                        </CardContent>
                      </Card></div>
                  ))}
                </div>
                <Button onClick={handleSave} type="button">
                  <SaveIcon className="mr-2 h-4 w-4" />
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>

        </div>
      </div>

    </>
  );
};
