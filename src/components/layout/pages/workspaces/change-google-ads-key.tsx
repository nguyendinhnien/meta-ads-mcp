"use client";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon, } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceConfig } from "@/lib/types";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

interface ChangeGoogleAdsKeyProps {
  openChangeGoogleAdsKey: boolean;
  setOpenChangeGoogleAdsKey: (open: boolean) => void;
  triggerRefresh: () => void;
  workspaceSelect?: WorkspaceConfig;
  setWorkspaceSelect?: (workspace: WorkspaceConfig | undefined) => void;
}

const formSchema = z.object({
  googleAdsKey: z.string({ required_error: "Google Ads Key is required" }).min(1, "Google Ads Key cannot be empty"),
});

export const ChangeGoogleAdsKey = ({
  openChangeGoogleAdsKey,
  setOpenChangeGoogleAdsKey,
  workspaceSelect,
  setWorkspaceSelect,
  triggerRefresh,
}: ChangeGoogleAdsKeyProps) => {
  const { isLoading, isError, updateWorkspace } = useApiWorkspace();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      googleAdsKey: "",
    },
  });
  useEffect(() => {
    if (workspaceSelect) {
      form.reset({
        googleAdsKey: "",
      });
    }
  }, [workspaceSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {

    const payload = {
      googleAdsKey: values.googleAdsKey,
    };

    let response;
    if (workspaceSelect) {
      // Update workspace name
      response = await updateWorkspace({
        ...payload,
        workspaceCode: workspaceSelect.workspaceCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update workspace");
        }
      } else {
        toast.success("Updated workspace successfully");
        setTimeout(() => {
          setOpenChangeGoogleAdsKey(false);
        }, 500);
        triggerRefresh();
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenChangeGoogleAdsKey(v);
    if (v === false) {
      form.reset();
      if (setWorkspaceSelect) {
        setWorkspaceSelect(undefined);
      }
    }
  };

  return (
    <Sheet open={openChangeGoogleAdsKey} onOpenChange={(v) => handleClose(v)}>
      <SheetContent
        className="w-full sm:max-w-[625px] flex flex-col"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <SheetHeader>
          <SheetTitle>Change Google Ads Key</SheetTitle>
          <SheetDescription>
            If you need to change the google ads key for your workspace, please enter the new key below.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="googleAdsKey"
                  render={({ field }) => (
                    <FormItem className="grid grid-cols-4 items-start">
                      <FormLabel className="text-right pt-2">Google Ads Key *</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          rows={4}
                          className="col-span-3 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          placeholder="Paste your google ads key here"
                        />
                      </FormControl>
                      <FormMessage className="col-span-2 col-start-2" />
                    </FormItem>
                  )}
                />
              </div>
            </form>
          </Form>
        </div>
        <SheetFooter>
          <Button
            type="submit"
            disabled={isLoading || !form.watch("googleAdsKey").trim()}
            onClick={form.handleSubmit(onSubmit)}
            className="w-full"
          >
            {isLoading ? (
              <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Changing..." : "Change Google Ads Key"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
