"use client";

import { useKeys } from "@/providers/keys-provider";
import { useState, useRef, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";

import { LimitConfig } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
});

export const ConfigurationForm = () => {
  const { keys, setKeys } = useKeys();

  const [limits, setLimits] = useState<LimitConfig[]>(keys?.limits || []);
  const [prompts, setPrompts] = useState<{ code: string; system_prompt: string }[]>([]);

  const { isLoading, getPrompts, doUpdatePrompts } = useApiAuthentication();

  const getPromptsRef = useRef(getPrompts);

  useEffect(() => {
    const fetchData = async () => {
      const responseData = await getPromptsRef.current();
      if (responseData) {
        setPrompts(responseData.prompts);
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
    // Update System Prompts
    const response = await doUpdatePrompts({
      prompts,
    });
    if (response.result !== "success") {
      toast.error("Failed to update prompts");
    } else {
      toast.success("Updated prompts successfully");
    }
  };

  return (
    <>
      <div className="p-4">
        <div className="flex items-center justify-center gap-4">
          <Card className="w-full">
            <CardHeader>
              <CardTitle>Prompts</CardTitle>
              <CardDescription>Manage your prompts.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4">
                <div className="w-full flex items-start justify-between flex-wrap">
                  {
                    isLoading && <div className="w-full min-h-16 p-2">
                      <Card className="p-2 shadow-sm border">
                        <CardContent className="p-2">
                          <Skeleton className="h-6 w-1/3 mb-2" />
                          <Skeleton className="h-4 w-full mb-1" />
                          <Skeleton className="h-4 w-full mb-1" />
                          <Skeleton className="h-4 w-5/6 mb-1" />
                        </CardContent>
                      </Card>
                    </div>
                  }
                  {prompts?.map(it => (
                    <div key={it.code} className="w-full">
                      <div className="mb-4">
                        <div className="pb-2">
                          <div className="text-base font-semibold">{it.code}</div>
                        </div>
                        <div className="pt-0">
                          <div className="flex items-center gap-2 relative">
                            <Textarea
                              className="col-span-3 text-xs h-36 resize-y"
                              rows={6}
                              placeholder='e.g. { "key": "value" }'
                              style={{ minHeight: "16rem" }}
                              value={it.system_prompt} // Convert cents to dollars if needed
                              onChange={(e) => {
                                const updatedPrompts = prompts.map(p => p.code === it.code ? { ...p, system_prompt: e.target.value } : p);
                                setPrompts(updatedPrompts);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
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
