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
import { useApiPage } from "@/lib/hooks/use-api-page";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { PageConfig } from "@/lib/types";
import { toast } from "sonner";
import { z } from "zod";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";

interface CreatePageProps {
  openCreatePage: boolean;
  setOpenCreatePage: (open: boolean) => void;
  triggerRefresh: () => void;
  pageSelect?: PageConfig;
  setPageSelect?: (page: PageConfig | undefined) => void;
}

const formSchema = z.object({
  name: z.string({ required_error: "Name is required" }).min(1, "Name cannot be empty"),
  pageId: z.string({ required_error: "Page Id is required" }).min(1, "Page Id cannot be empty"),
  instagramUserId: z.string(),
  // instagramUserId: z
  //   .string({ required_error: "Instagram User Id is required" })
  //   .min(1, "Instagram User Id cannot be empty"),
  url: z.string({ required_error: "Url is required" }).url("Url must be a valid URL"),
});

export const CreateUpdatePage = ({
  openCreatePage,
  setOpenCreatePage,
  pageSelect,
  setPageSelect,
  triggerRefresh,
}: CreatePageProps) => {
  const [iconPage, setIconPage] = useState<string>("");
  const { isLoading, isError, createPage, updatePage } = useApiPage();
  const { getUserInfo } = useApiAuthentication();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      pageId: "",
      instagramUserId: "",
      url: "",
    },
  });
  useEffect(() => {
    if (pageSelect) {
      form.reset({
        name: pageSelect.name,
        pageId: pageSelect.pageId,
        instagramUserId: pageSelect.instagramUserId,
        url: pageSelect.url,
      });
    }
  }, [pageSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const payload = {
      name: values.name,
      pageId: values.pageId,
      instagramUserId: values.instagramUserId,
      url: values.url,
    };

    let response;
    if (pageSelect) {
      // Update workspace name
      response = await updatePage({
        ...payload,
        pageCode: pageSelect.pageCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update page");
        }
      } else {
        toast.success("Updated page successfully");
        setOpenCreatePage(false);
        triggerRefresh();
        form.reset();
      }
    } else {
      // Update workspace name
      response = await createPage({
        ...payload,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to create page");
        }
      } else {
        toast.success("Created page successfully");
        setOpenCreatePage(false);
        triggerRefresh();
        form.reset();
      }
    }
    getUserInfo({ force: true });
  }

  const handleClose = (v: boolean) => {
    setOpenCreatePage(v);
    if (v === false) {
      form.reset();
      setIconPage("");
      if (setPageSelect) {
        setPageSelect(undefined);
      }
    }
  };

  // if (!openCreatePage) return null;

  return (
    <Dialog open={openCreatePage} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${pageSelect ? "Update" : "Create"} `}Page</DialogTitle>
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
                name="pageId"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Page Id *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="col-span-2"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        onChange={(e) => {
                          // Only allow digits
                          const value = e.target.value.replace(/\D/g, "");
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
                name="instagramUserId"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Instagram User Id</FormLabel>
                    <FormControl>
                      <Input {...field} className="col-span-2" />
                    </FormControl>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Page URL *</FormLabel>
                    <div className="relative col-span-3 w-full">
                      <FormControl>
                        <Input
                          {...field}
                          type="url"
                          placeholder="https://www.facebook.com/yourfanpage"
                          inputMode="url"
                          pattern="https://(www\.)?facebook\.com/.*"
                          autoComplete="url"
                          aria-invalid={!!form.formState.errors.url}
                        />
                      </FormControl>
                    </div>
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
