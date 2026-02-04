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
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { SaveIcon, Loader2Icon, EyeIcon, EyeOffIcon, BadgeIcon, SearchIcon, ChevronsUpDownIcon, CheckIcon, XIcon } from "lucide-react";
import { useApiUser } from "@/lib/hooks/use-api-user";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { AppConfig, GameConfig, PageConfig, UserConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { z } from "zod";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface CreateUserProps {
  openCreateUser: boolean;
  setOpenCreateUser: (open: boolean) => void;
  triggerRefresh: () => void;
  userSelect?: UserConfig;
  setUserSelect?: (user: UserConfig | undefined) => void;
  games: GameConfig[];
  pages: PageConfig[];
  apps: AppConfig[];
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
  games,
  pages,
  apps,
}: CreateUserProps) => {
  const { isLoading, isError, createUser, updateUser } = useApiUser();

  const [showPassword, setShowPassword] = useState(false);
  const [openGamesSelect, setOpenGamesSelect] = useState(false);
  const [openPagesSelect, setOpenPagesSelect] = useState(false);
  const [openAppsSelect, setOpenAppsSelect] = useState(false);

  const [gamesSelected, setGamesSelected] = useState<string[]>(userSelect?.manageGames ?? []);
  const [pagesSelected, setPagesSelected] = useState<string[]>(userSelect?.managePages ?? []);
  const [appsSelected, setAppsSelected] = useState<string[]>(userSelect?.manageApps ?? []);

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
      setGamesSelected(userSelect?.manageGames ?? []);
      setPagesSelected(userSelect?.managePages ?? []);
      setAppsSelected(userSelect?.manageApps ?? []);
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

    const filterAppsSelected = appsSelected.filter((appCode) => {
      const app = apps.find((app) => app.appCode === appCode || app.applicationId === appCode);
      return app ? true : false;
    });

    const payload = {
      firstName: values.firstName,
      lastName: values.lastName,
      password: values.password,
      manageGames: gamesSelected,
      managePages: pagesSelected,
      manageApps: filterAppsSelected,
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
        setGamesSelected([]);
        setPagesSelected([]);
        setAppsSelected([]);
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
        setGamesSelected([]);
        setPagesSelected([]);
        setAppsSelected([]);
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

  const handlePagesSelect = (currentValue: string) => {
    const page = pages.find(
      (page) =>
        `${page.name}-${page.pageId}` === currentValue,
    );
    if (page) {
      const exists = pagesSelected.some(
        (selected) => selected === page.pageId
      );
      let updatedPages;
      if (exists) {
        updatedPages = pagesSelected.filter(
          (selected) => selected !== page.pageId
        );
      } else {
        updatedPages = [...pagesSelected, page.pageId];
      }
      setPagesSelected(updatedPages);
    }
  };

  const handleRemovePage = (indx: number) => {
    const updatedPages = pagesSelected.filter(
      (item, index) => index !== indx,
    );
    setPagesSelected(updatedPages);
  };

  // Sort pages so that selected pages appear at the top, preserving their selection order,
  // followed by unselected pages sorted alphabetically by name.
  const sortPages = [
    // Selected pages in the order of pagesSelected
    ...pagesSelected
      .map((selectedId) => pages.find((page) => page.pageId === selectedId))
      .filter((page): page is PageConfig => !!page),
    // Unselected pages sorted alphabetically
    ...pages
      .filter((page) => !pagesSelected.includes(page.pageId))
      .sort((a, b) => a.name.localeCompare(b.name)),
  ];



  const handleAppsSelect = (currentValue: string) => {
    const app = apps.find(
      (app) =>
        `${app.appCode}` === currentValue,
    );
    if (app) {
      const exists = appsSelected.some(
        (selected) => selected === app.appCode
      );
      let updatedApps;
      if (exists) {
        updatedApps = appsSelected.filter(
          (selected) => selected !== app.appCode
        );
      } else {
        updatedApps = [...appsSelected, app.appCode];
      }
      setAppsSelected(updatedApps);
    }
  };

  const handleRemoveApp = (indx: number) => {
    const updatedApps = appsSelected.filter(
      (item, index) => index !== indx,
    );
    setAppsSelected(updatedApps);
  };

  const sortApps = [
    // Selected apps in the order of appsSelected
    ...appsSelected
      .map((selectedId) => apps.find((app) => (app.appCode === selectedId || app.applicationId === selectedId)))
      .filter((app): app is AppConfig => !!app),
    // Unselected apps sorted by platform, then alphabetically
    ...apps
      .filter((app) => (!appsSelected.includes(app.appCode) && !appsSelected.includes(app.applicationId)))
      .sort((a, b) => {
        return a.name.localeCompare(b.name);
      }),
  ];

  // Games
  const handleGamesSelect = (currentValue: string) => {
    const game = games.find(
      (game) =>
        `${game.appName}-${game.appNameID}` === currentValue,
    );
    if (game) {
      const exists = gamesSelected.some(
        (selected) => selected === game.appNameID
      );
      let updatedGames;
      if (exists) {
        updatedGames = gamesSelected.filter(
          (selected) => selected !== game.appNameID
        );
      } else {
        updatedGames = [...gamesSelected, game.appNameID];
      }
      setGamesSelected(updatedGames);
    }
  };

  const handleRemoveGame = (indx: number) => {
    const updatedGames = gamesSelected.filter(
      (item, index) => index !== indx,
    );
    setGamesSelected(updatedGames);
  };

  const sortGames = [
    // Selected games in the order of gamesSelected
    ...gamesSelected
      .map((selectedId) => games.find((game) => game.appNameID === selectedId))
      .filter((game): game is GameConfig => !!game),
    // Unselected games sorted by platform, then alphabetically
    ...games
      .filter((game) => !gamesSelected.includes(game.appNameID))
      .sort((a, b) => {
        return a.appName.localeCompare(b.appName);
      }),
  ];

  const role = form.watch("role");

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

              <div className={`grid grid-cols-4 items-center gap-4 ${role == "admin" ? "hidden" : ""}`}>
                <Label
                  className="text-right"
                >
                  Manage Pages
                </Label>
                <Button variant="outline" type="button" onClick={() => setOpenPagesSelect(true)} className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {pagesSelected.length > 0
                      ? `${pagesSelected.length} selected`
                      : "Select pages..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>

                <CommandDialog open={openPagesSelect} onOpenChange={setOpenPagesSelect}>
                  <CommandInput placeholder="Filter pages..." autoFocus={true} />
                  <CommandList>
                    <CommandEmpty>No pages found.</CommandEmpty>
                    <CommandGroup>
                      {sortPages.map((page) => (
                        <CommandItem
                          key={`pages-${page.pageId}`}
                          value={`${page.name}-${page.pageId}`}
                          onSelect={handlePagesSelect}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span>{page.name} #{page.pageId}</span>
                          </div>
                          {pagesSelected.some(
                            (selected) => selected === page.pageId
                          ) && (
                              <CheckIcon className="h-4 w-4 text-primary" />
                            )}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </CommandDialog>

                <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", pagesSelected.length == 0 && "hidden")}>
                  {pagesSelected.length > 0 && (
                    <>
                      {pagesSelected.map((pageId, indx) => {
                        const page = pages.find((p) => p.pageId === pageId);
                        if (!page) return null;
                        return (
                          <Badge key={`${page.pageId}-${indx}`} variant="secondary" className="flex items-center gap-1">
                            {page.name} #{page.pageId}
                            <button
                              className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                              onClick={() => handleRemovePage(indx)}
                              type="button"
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </Badge>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>

              <div className={`grid grid-cols-4 items-center gap-4 ${role == "admin" ? "hidden" : ""}`}>
                <Label
                  className="text-right"
                >
                  Manage Apps
                </Label>
                <Button variant="outline" type="button" onClick={() => setOpenAppsSelect(true)} className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {appsSelected.length > 0
                      ? `${appsSelected.length} selected`
                      : "Select apps..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>

                <CommandDialog open={openAppsSelect} onOpenChange={setOpenAppsSelect}>
                  <CommandInput placeholder="Filter apps..." autoFocus={true} />
                  <CommandList>
                    <CommandEmpty>No apps found.</CommandEmpty>
                    <CommandGroup>
                      {sortApps.map((app) => (
                        <CommandItem
                          key={`apps-${app.appCode}`}
                          value={`${app.appCode}`}
                          onSelect={handleAppsSelect}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            {app.platform === "iOS" ? (
                              <AppleIcon size={18} />
                            ) : app.platform === "Android" ? (
                              <GoogleIcon size={18} />
                            ) : null}
                            <span>{app.name} #{app.applicationId}</span>
                          </div>
                          {appsSelected.some(
                            (selected) => (selected === app.appCode || selected === app.applicationId)
                          ) && (
                              <CheckIcon className="h-4 w-4 text-primary" />
                            )}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </CommandDialog>

                <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", appsSelected.length == 0 && "hidden")}>
                  {appsSelected.length > 0 && (
                    <>
                      {appsSelected.map((appId, indx) => {
                        const app = apps.find((a) => (a.appCode === appId || a.applicationId === appId));
                        if (!app) return null;
                        return (
                          <Badge key={`${app.appCode}-${indx}`} variant="secondary" className="flex items-center gap-1">
                            {app.platform === "iOS" ? (
                              <AppleIcon size={14} />
                            ) : app.platform === "Android" ? (
                              <GoogleIcon size={14} />
                            ) : null}
                            {app.name} #{app.applicationId}
                            <button
                              className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                              onClick={() => handleRemoveApp(indx)}
                              type="button"
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </Badge>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>


              <div className={`grid grid-cols-4 items-center gap-4 ${role == "admin" ? "hidden" : ""}`}>
                <Label
                  className="text-right"
                >
                  Manage Games
                </Label>

                {/* <Button variant="outline" type="button" onClick={() => setOpenGamesSelect(true)}>Edit Profile</Button> */}

                <Button variant="outline" type="button" onClick={() => setOpenGamesSelect(true)} className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {gamesSelected.length > 0
                      ? `${gamesSelected.length} selected`
                      : "Select games..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>

                <CommandDialog open={openGamesSelect} onOpenChange={setOpenGamesSelect} /* commandProps={{
                  filter: (value: string, search: string) => {
                    if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                    return 0;
                  }
                }} */
                >
                  <Command filter={(value: string, search: string) => {
                    if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                    return 0;
                  }
                  }>
                    <CommandInput placeholder="Filter games..." autoFocus={true} />
                    <CommandList>
                      <CommandEmpty>No games found.</CommandEmpty>
                      <CommandGroup>
                        {sortGames.map((game) => (
                          <CommandItem
                            key={`games-${game.appNameID}`}
                            value={`${game.appName}-${game.appNameID}`}
                            onSelect={handleGamesSelect}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span>{game.appName} #{game.appNameID}</span>
                            </div>
                            {gamesSelected.some(
                              (selected) => selected === game.appNameID
                            ) && (
                                <CheckIcon className="h-4 w-4 text-primary" />
                              )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </CommandDialog>

                {false && <Popover open={openGamesSelect} onOpenChange={setOpenGamesSelect}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                      <div className="flex w-full items-center gap-2 truncate">
                        <SearchIcon className="h-4 w-4 text-gray-500" />
                        {gamesSelected.length > 0
                          ? `${gamesSelected.length} selected`
                          : "Select games..."}
                      </div>
                      <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    className="w-[400px] p-0"
                  >
                    <Command>
                      <CommandInput placeholder="Filter games..." autoFocus={true} />
                      <CommandList>
                        <CommandEmpty>No games found.</CommandEmpty>

                        <CommandGroup>
                          {sortGames.map((game) => (
                            <CommandItem
                              key={`games-${game.appNameID}`}
                              value={`${game.appName}-${game.appNameID}`}
                              onSelect={handleGamesSelect}
                              className="flex items-center justify-between"
                            >
                              <div className="flex items-center gap-2">
                                <span>{game.appName} #{game.appNameID}</span>
                              </div>
                              {gamesSelected.some(
                                (selected) => selected === game.appNameID
                              ) && (
                                  <CheckIcon className="h-4 w-4 text-primary" />
                                )}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>}
                <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", gamesSelected.length == 0 && "hidden")}>
                  {gamesSelected.length > 0 && (
                    <>
                      {gamesSelected.map((gameId, indx) => {
                        const game = games.find((g) => g.appNameID === gameId);
                        if (!game) return null;
                        return (
                          <Badge key={`${game.appNameID}-${indx}`} variant="secondary" className="flex items-center gap-1">
                            {game.appName} #{game.appNameID}
                            <button
                              className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                              onClick={() => handleRemoveGame(indx)}
                              type="button"
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </Badge>
                        );
                      })}
                    </>
                  )}
                </div>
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
