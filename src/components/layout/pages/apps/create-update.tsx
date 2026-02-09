"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon } from "lucide-react";
import { useApiApp } from "@/lib/hooks/use-api-app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { AppConfig } from "@/lib/types";
import { toast } from "sonner";
import { z } from "zod";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { Switch } from "@/components/ui/switch";

interface CreateAppProps {
  openCreateApp: boolean;
  setOpenCreateApp: (open: boolean) => void;
  triggerRefresh: () => void;
  appSelect?: AppConfig;
  setAppSelect?: (app: AppConfig | undefined) => void;
}

const formSchema = z.object({
  name: z.string({ required_error: "Name is required" }).min(1, "Name cannot be empty"),
  applicationId: z
    .string({ required_error: "Application Id is required" })
    .min(1, "Application Id cannot be empty"),
  storeUrl: z
    .string({ required_error: "Store Url is required" })
    .url("Store Url must be a valid URL"),
  haveEvent: z.number().optional().default(0),
});

export const CreateUpdateApp = ({
  openCreateApp,
  setOpenCreateApp,
  appSelect,
  setAppSelect,
  triggerRefresh,
}: CreateAppProps) => {
  const [iconApp, setIconApp] = useState<string>("");
  const { isLoading, isError, createApp, updateApp } = useApiApp();
  const { getUserInfo } = useApiAuthentication();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      applicationId: "",
      storeUrl: "",
      haveEvent: 0,
    },
  });
  useEffect(() => {
    if (appSelect) {
      form.reset({
        name: appSelect.name,
        applicationId: appSelect.applicationId,
        storeUrl: appSelect.storeUrl,
        haveEvent: appSelect.haveEvent,
      });
    }
  }, [appSelect, form]);

  const watchedStoreUrl = form.watch("storeUrl");
  useEffect(() => {
    if (watchedStoreUrl) {
      if (watchedStoreUrl.includes("apps.apple.com")) {
        setIconApp("iOS");
      } else if (watchedStoreUrl.includes("play.google.com")) {
        setIconApp("Android");
      } else {
        setIconApp("");
      }
    }
  }, [watchedStoreUrl, setIconApp]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const payload = {
      name: values.name,
      applicationId: values.applicationId,
      storeUrl: values.storeUrl,
      haveEvent: values.haveEvent,
    };

    let response;
    if (appSelect) {
      // Update workspace name
      response = await updateApp({
        ...payload,
        appCode: appSelect.appCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update app");
        }
      } else {
        toast.success("Updated app successfully");
        setOpenCreateApp(false);
        triggerRefresh();
        form.reset();
      }
    } else {
      // Update workspace name
      response = await createApp({
        ...payload,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to create app");
        }
      } else {
        toast.success("Created app successfully");
        setOpenCreateApp(false);
        triggerRefresh();
        form.reset();
      }
    }

    getUserInfo({ force: true });
  }

  const handleClose = (v: boolean) => {
    setOpenCreateApp(v);
    if (v === false) {
      form.reset();
      setIconApp("");
      if (setAppSelect) {
        setAppSelect(undefined);
      }
    }
  };

  // if (!openCreateApp) return null;

  return (
    <Dialog open={openCreateApp} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${appSelect ? "Update" : "Create"} `}App</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Name *</FormLabel>
                    <FormControl>
                      <Input {...field} className="col-span-3" />
                    </FormControl>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="applicationId"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Application Id *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="col-span-2"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        onChange={(e) => {
                          // Only allow 0-9
                          const value = e.target.value.replace(/[^0-9]/g, "");
                          field.onChange(value);
                        }}
                        value={field.value}
                      />
                    </FormControl>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="storeUrl"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Store URL *</FormLabel>
                    <div className="relative col-span-3 w-full">
                      <FormControl>
                        <Input {...field} className="pr-10" />
                      </FormControl>
                      <div className="absolute top-0 right-2 flex h-full items-center">
                        <div className="bg-white pl-2">
                          {iconApp == "iOS" && <AppleIcon size={18} />}
                          {iconApp == "Android" && <GoogleIcon size={16} />}
                        </div>
                      </div>
                    </div>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="haveEvent"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Have event?</FormLabel>
                    <FormControl>
                      <Switch
                        checked={field.value == 1 ? true : false}
                        onCheckedChange={(checked) => {
                          field.onChange(checked ? 1 : 0);
                        }}
                      />
                    </FormControl>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-4 items-center gap-4">
                <div></div>
                <div className="col-span-3">
                  <Button type="submit" disabled={isLoading}>
                    <SaveIcon className="mr-2 h-4 w-4" />{" "}
                    {isLoading ? (
                      <Loader2Icon className="h-5 w-5 animate-spin" />
                    ) : (
                      <span>Save</span>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
