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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApiAdAccount } from "@/lib/hooks/use-api-ad-account";
import { zodResolver } from "@hookform/resolvers/zod";
import { SaveIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { AdAccountConfig } from "@/lib/types";
import { toast } from "sonner";
import { z } from "zod";
import { Textarea } from "@/components/ui/textarea";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CreateAdAccountProps {
  openCreateAdAccount: boolean;
  setOpenCreateAdAccount: (open: boolean) => void;
  triggerRefresh: () => void;
  adAccountSelect?: AdAccountConfig;
  setAdAccountSelect?: (adAccount: AdAccountConfig | undefined) => void;
}

const formSchema = z.object({
  adAccountName: z.string({ required_error: "Name is required" }).min(1, "Name cannot be empty"),
  adAccountId: z.string({ required_error: "AdAccount Id is required" }).min(1, "AdAccount Id cannot be empty"),
  adAccountType: z.string({ required_error: "AdAccount Type is required" }).min(1, "AdAccount Type cannot be empty"),
  //adAccountType: z.enum(["facebook", "google"], { required_error: "AdAccount Type is required" }),
  config: z.string(),
});

export const CreateUpdateAdAccount = ({
  openCreateAdAccount,
  setOpenCreateAdAccount,
  adAccountSelect,
  setAdAccountSelect,
  triggerRefresh,
}: CreateAdAccountProps) => {
  const [iconAdAccount, setIconAdAccount] = useState<string>("");
  const { isLoading, isError, createAdAccount, updateAdAccount } = useApiAdAccount();
  const { getUserInfo } = useApiAuthentication();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      adAccountName: "",
      adAccountId: "",
      adAccountType: "facebook",
      config: "",
    },
  });
  useEffect(() => {
    if (adAccountSelect) {
      form.reset({
        adAccountName: adAccountSelect.adAccountName,
        adAccountId: adAccountSelect.adAccountId,
        adAccountType: adAccountSelect.adAccountType || "facebook",
        config: JSON.stringify(adAccountSelect.config || {}, null, 2),
      });
    }
  }, [adAccountSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {

    // validate json of config
    try {
      JSON.parse(values.config || "{}");
    } catch (error) {
      toast.error("Config is not a valid JSON");
      return;
    }


    const payload = {
      adAccountName: values.adAccountName,
      adAccountId: values.adAccountId,
      adAccountType: values.adAccountType,
      config: JSON.parse(values.config || "{}"),
    };

    let response;
    if (adAccountSelect) {
      // Update workspace name
      response = await updateAdAccount({
        ...payload,
        adAccountCode: adAccountSelect.adAccountCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update adAccount");
        }
      } else {
        toast.success("Updated adAccount successfully");
        setOpenCreateAdAccount(false);
        triggerRefresh();
      }
    } else {
      // Update workspace name
      response = await createAdAccount({
        ...payload,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to create adAccount");
        }
      } else {
        toast.success("Created adAccount successfully");
        setOpenCreateAdAccount(false);
        triggerRefresh();
      }
    }
    getUserInfo({ force: true });
  }

  const handleClose = (v: boolean) => {
    setOpenCreateAdAccount(v);
    if (v === false) {
      form.reset();
      setIconAdAccount("");
      if (setAdAccountSelect) {
        setAdAccountSelect(undefined);
      }
    }
  };

  // if (!openCreateAdAccount) return null;

  return (
    <Dialog open={openCreateAdAccount} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${adAccountSelect ? "Update" : "Create"} `}AdAccount</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <FormLabel className="text-right">Type</FormLabel>

                <FormField
                  control={form.control}
                  name="adAccountType"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="facebook">Facebook Ad</SelectItem>
                          <SelectItem value="google">Google Ad</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="adAccountName"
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
                name="adAccountId"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">AdAccount Id *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="col-span-2"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        onChange={(e) => {
                          // Only allow digits 0-9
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
                name="adAccountType"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Type *</FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select ad account type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="facebook">Facebook</SelectItem>
                          <SelectItem value="google">Google</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="config"
                render={({ field }) => (
                  <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Config</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        className="col-span-3 text-xs h-36 resize-y"
                        rows={6}
                        placeholder='e.g. { "key": "value" }'
                        style={{ minHeight: "9rem" }}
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
