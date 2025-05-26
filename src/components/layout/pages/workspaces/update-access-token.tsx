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
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon, SearchIcon, ChevronsUpDown, ChevronsUpDownIcon, XIcon, CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdAccountConfig, AppConfig, CountryConfig, GameConfig, PageConfig, WorkspaceConfig } from "@/lib/types";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface UpdateAccessTokenProps {
  openUpdateAccessToken: boolean;
  setOpenUpdateAccessToken: (open: boolean) => void;
  triggerRefresh: () => void;
  workspaceSelect?: WorkspaceConfig;
  setWorkspaceSelect?: (workspace: WorkspaceConfig | undefined) => void;
}

const formSchema = z.object({
  accessToken: z.string({ required_error: "Access Token is required" }).min(1, "Access Token cannot be empty"),
});

export const UpdateAccessToken = ({
  openUpdateAccessToken,
  setOpenUpdateAccessToken,
  workspaceSelect,
  setWorkspaceSelect,
  triggerRefresh,
}: UpdateAccessTokenProps) => {
  const { isLoading, isError, updateWorkspace } = useApiWorkspace();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      accessToken: "",
    },
  });
  useEffect(() => {
    if (workspaceSelect) {
      form.reset({
        accessToken: "",
      });
    }
  }, [workspaceSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {

    const payload = {
      accessToken: values.accessToken,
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
          setOpenUpdateAccessToken(false);
        }, 500);
        triggerRefresh();
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenUpdateAccessToken(v);
    if (v === false) {
      form.reset();
      if (setWorkspaceSelect) {
        setWorkspaceSelect(undefined);
      }
    }
  };

  return (
    <Sheet open={openUpdateAccessToken} onOpenChange={(v) => handleClose(v)}>
      <SheetContent
        className="w-full sm:max-w-[625px] flex flex-col"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <SheetHeader>
          <SheetTitle>Change Access Token</SheetTitle>
          <SheetDescription>
            If you need to change the access token for your workspace, please enter the new token below.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 py-4">
                <FormField
                  control={form.control}
                  name="accessToken"
                  render={({ field }) => (
                    <FormItem className="grid grid-cols-4 items-start">
                      <FormLabel className="text-right pt-2">Access Token *</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          rows={4}
                          className="col-span-3 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          placeholder="Paste your access token here"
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
            disabled={isLoading || !form.watch("accessToken").trim()}
            onClick={form.handleSubmit(onSubmit)}
            className="w-full"
          >
            {isLoading ? (
              <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Changing..." : "Change Access Token"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
