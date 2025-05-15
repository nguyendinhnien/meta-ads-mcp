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
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkspaceConfig } from "@/lib/types";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

interface CreateWorkspaceProps {
  openCreateWorkspace: boolean;
  setOpenCreateWorkspace: (open: boolean) => void;
  triggerRefresh: () => void;
  workspaceSelect?: WorkspaceConfig;
  setWorkspaceSelect?: (workspace: WorkspaceConfig | undefined) => void;
}

const formSchema = z.object({
  name: z.string({ required_error: "Name is required" }).min(1, "Name cannot be empty"),
  accessToken: z.string(),
});

export const CreateUpdateWorkspace = ({
  openCreateWorkspace,
  setOpenCreateWorkspace,
  workspaceSelect,
  setWorkspaceSelect,
  triggerRefresh,
}: CreateWorkspaceProps) => {
  const { isLoading, isError, createWorkspace, updateWorkspace } = useApiWorkspace();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      accessToken: "",
    },
  });
  useEffect(() => {
    if (workspaceSelect) {
      form.reset({
        name: workspaceSelect.name,
        accessToken: "",
      });
    }
  }, [workspaceSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const payload = {
      name: values.name,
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
        setOpenCreateWorkspace(false);
        triggerRefresh();
      }
    } else {
      // Update workspace name
      response = await createWorkspace({
        ...payload,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to create workspace");
        }
      } else {
        toast.success("Created workspace successfully");
        setOpenCreateWorkspace(false);
        triggerRefresh();
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenCreateWorkspace(v);
    if (v === false) {
      form.reset();
      if (setWorkspaceSelect) {
        setWorkspaceSelect(undefined);
      }
    }
  };

  // if (!openCreateWorkspace) return null;

  return (
    <Dialog open={openCreateWorkspace} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${workspaceSelect ? "Update" : "Create"} `}Workspace</DialogTitle>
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
