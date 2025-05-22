"use client";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { SaveIcon, Loader2Icon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useApiUser } from "@/lib/hooks/use-api-user";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { UserConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { z } from "zod";

interface CreateUserProps {
  openCreateUser: boolean;
  setOpenCreateUser: (open: boolean) => void;
  triggerRefresh: () => void;
  userSelect?: UserConfig;
  setUserSelect?: (user: UserConfig | undefined) => void;
}

/* .refine((data) => data.password === data.confirmPassword, {
    message: "Password must match",
    path: ["confirmPassword"],
  }); */

export const CreateUpdateUser = ({
  openCreateUser,
  setOpenCreateUser,
  userSelect,
  setUserSelect,
  triggerRefresh,
}: CreateUserProps) => {
  const { isLoading, isError, createUser, updateUser } = useApiUser();

  const [showPassword, setShowPassword] = useState(false);

  const formSchema = z.object({
    firstName: z
      .string({ required_error: "First name is required" })
      .min(1, "Name cannot be empty"),
    lastName: z.string({ required_error: "Last name is required" }).min(1, "Name cannot be empty"),
    role: z.string(),
    password: z.string(),
    email: z.string({ required_error: "Email is required" }).min(1, "Email cannot be empty"),
    /* ...(!userSelect
      ? {
          email: z.string({ required_error: "Email is required" }).min(1, "Email cannot be empty"),
        }
      : {}), */
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      role: "member",
      password: "",
      email: "",
    },
  });
  useEffect(() => {
    if (userSelect) {
      console.log(userSelect);
      form.reset({
        firstName: userSelect.firstName,
        lastName: userSelect.lastName,
        email: userSelect.email,
        role: userSelect.permission.admin ? "admin" : "member",
        password: "",
      });
    }
  }, [userSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const payload = {
      firstName: values.firstName,
      lastName: values.lastName,
      password: values.password,
      role: values.role,
      ...(!userSelect
        ? {
          email: values.email,
        }
        : {}),
    };

    let response;
    if (userSelect) {
      // Update user name
      response = await updateUser({
        ...payload,
        userCode: userSelect.userCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to update user");
        }
      } else {
        toast.success("Updated user successfully");
        setOpenCreateUser(false);
        triggerRefresh();
        form.reset();
      }
    } else {
      // Update user name
      response = await createUser({
        ...payload,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          toast.error("Failed to create user");
        }
      } else {
        toast.success("Created user successfully");
        setOpenCreateUser(false);
        triggerRefresh();
        form.reset();
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenCreateUser(v);
    if (v === false) {
      form.reset();
      if (setUserSelect) {
        setUserSelect(undefined);
      }
    }
  };

  const handleEye = () => {
    setShowPassword((prev) => !prev);
    const passwordField = document.querySelector("input[type='password']");
    if (passwordField) {
      passwordField.setAttribute("type", showPassword ? "text" : "password");
    }
  };

  // if (!openCreateUser) return null;

  return (
    <Dialog open={openCreateUser} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{`${userSelect ? "Update" : "Create"} `}User</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <FormLabel className="text-right">Name *</FormLabel>
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input {...field} placeholder="First Name" />
                      </FormControl>
                      <FormMessage className="col-span-2 text-xs" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input {...field} className="col-span-3" placeholder="Last Name" />
                      </FormControl>
                      <FormMessage className="col-span-3 text-xs" />
                    </FormItem>
                  )}
                />
              </div>
              <div className={cn("grid grid-cols-4 items-center gap-4", userSelect && "hidden")}>
                <FormLabel className="text-right">Email *</FormLabel>
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormControl>
                        <Input {...field} placeholder="VNG Email" />
                      </FormControl>
                      <FormMessage className="col-span-3 text-xs" />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <FormLabel className="text-right">Role</FormLabel>

                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <FormLabel className="text-right">Password</FormLabel>
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <div className="relative col-span-3 w-full">
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="New password"
                            type={showPassword ? "text" : "password"}
                          />
                        </FormControl>
                        <div className="absolute top-0 right-2 flex h-full items-center">
                          <div className="pl-2">
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={handleEye}
                              className="p-0"
                              size={"sm"}
                            >
                              {showPassword ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
                            </Button>
                          </div>
                        </div>
                      </div>
                      {/* <FormMessage className="col-span-2 col-start-2" /> */}
                    </FormItem>
                  )}
                />

                {/* <FormItem className="grid grid-cols-4 items-center">
                    <FormLabel className="text-right">Store URL *</FormLabel>
                    <div className="relative col-span-3 w-full">
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <div className="absolute top-0 right-2 flex h-full items-center">
                        <div className="bg-white pl-2">
                          {iconApp == "iOS" && <AppleIcon size={18} />}
                          {iconApp == "Android" && <GoogleIcon size={16} />}
                        </div>
                      </div>
                    </div>
                    <FormMessage className="col-span-2 col-start-2" />
                  </FormItem> */}

                <small className="col-span-3 col-start-2">
                  Ignore if you don&apos;t want to {userSelect ? "change" : "use"} the password
                </small>
              </div>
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
