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
import { SaveIcon, Loader2Icon, SearchIcon, ChevronsUpDownIcon, XIcon, CheckIcon } from "lucide-react";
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

interface CreateWorkspaceProps {
  openCreateWorkspace: boolean;
  setOpenCreateWorkspace: (open: boolean) => void;
  triggerRefresh: () => void;
  workspaceSelect?: WorkspaceConfig;
  setWorkspaceSelect?: (workspace: WorkspaceConfig | undefined) => void;
  pages: PageConfig[];
  apps: AppConfig[];
  games: GameConfig[];
  adAccounts: AdAccountConfig[];
  countries: CountryConfig[];
}

const formSchema = z.object({
  name: z.string({ required_error: "Name is required" }).min(1, "Name cannot be empty"),
  telegramId: z.string(),
  accessToken: z.string(),
});

export const CreateUpdateWorkspace = ({
  openCreateWorkspace,
  setOpenCreateWorkspace,
  workspaceSelect,
  setWorkspaceSelect,
  triggerRefresh,
  pages,
  apps,
  games,
  countries,
  adAccounts
}: CreateWorkspaceProps) => {
  const { isLoading, isError, createWorkspace, updateWorkspace } = useApiWorkspace();
  const [openPagesSelect, setOpenPagesSelect] = useState(false);
  const [openAppsSelect, setOpenAppsSelect] = useState(false);
  const [openGamesSelect, setOpenGamesSelect] = useState(false);
  const [openCountriesSelect, setOpenCountriesSelect] = useState(false);
  const [openAdAccountsSelect, setOpenAdAccountsSelect] = useState(false);
  const [pagesSelected, setPagesSelected] = useState<string[]>(workspaceSelect?.managePages ?? []);
  const [appsSelected, setAppsSelected] = useState<string[]>(workspaceSelect?.manageApps ?? []);
  const [gamesSelected, setGamesSelected] = useState<string[]>(workspaceSelect?.manageGames ?? []);
  const [countriesSelected, setCountriesSelected] = useState<string[]>(workspaceSelect?.manageCountries ?? []);

  const [adAccountsSelected, setAdAccountsSelected] = useState<string[]>(
    Array.isArray(workspaceSelect?.manageAdAccounts)
      ? workspaceSelect.manageAdAccounts.map((acc: { id: string }) => acc.id)
      : []
  );

  // use useeffect to reset form when workspaceSelect changes
  // and set default values for pagesSelected, appsSelected, gamesSelected, countriesSelected
  useEffect(() => {
    if (workspaceSelect) {
      setPagesSelected(workspaceSelect.managePages || []);
      setAppsSelected(workspaceSelect.manageApps || []);
      setGamesSelected(workspaceSelect.manageGames || []);
      setCountriesSelected(workspaceSelect.manageCountries || []);
      setAdAccountsSelected(
        Array.isArray(workspaceSelect.manageAdAccounts)
          ? workspaceSelect.manageAdAccounts.map((acc: { id: string }) => acc.id)
          : []
      );
    } else {
      setPagesSelected([]);
      setAppsSelected([]);
      setGamesSelected([]);
      setCountriesSelected([]);
      setAdAccountsSelected([]);
    }
  }, [workspaceSelect]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      telegramId: "",
      accessToken: "",
    },
  });
  useEffect(() => {
    if (workspaceSelect) {
      form.reset({
        name: workspaceSelect.name,
        telegramId: workspaceSelect.telegramId,
        accessToken: "",
      });
    }
  }, [workspaceSelect, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {


    const adAccountsSubmit = adAccountsSelected
      .map((adAccountId) => {
        const adAccount = adAccounts.find((adAccount) => adAccount.adAccountId === adAccountId);
        if (adAccount) {
          return {
            id: adAccount.adAccountId,
            name: adAccount.adAccountName,
            type: adAccount.adAccountType,
          };
        }
        return null;
      })
      .filter((adAccount): adAccount is { id: string; name: string; type: "facebook" | "google" } => adAccount !== null);

    const filterAppsSelected = appsSelected.filter((appCode) => {
      const app = apps.find((app) => app.appCode === appCode || app.applicationId === appCode);
      return app ? true : false;
    });

    const filterPagesSelected = pagesSelected.filter((pageId) => {
      const page = pages.find((page) => page.pageId === pageId);
      return page ? true : false;
    });

    const payload = {
      name: values.name,
      telegramId: values.telegramId,
      pagesSelected: filterPagesSelected,
      appsSelected: filterAppsSelected,
      gamesSelected,
      countriesSelected,
      adAccountsSubmit,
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

        resetForm();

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

        resetForm();

      }
    }
  }

  const resetForm = () => {
    triggerRefresh();
    form.reset();
    if (setWorkspaceSelect) {
      setTimeout(() => setWorkspaceSelect(undefined), 1000);
    }
    setPagesSelected([]);
    setAppsSelected([]);
    setCountriesSelected([]);
    setAdAccountsSelected([]);
    setGamesSelected([]);
  }


  const handleClose = (v: boolean) => {
    setOpenCreateWorkspace(v);
    if (v === false) {
      form.reset();
      if (setWorkspaceSelect) {
        resetForm();

      }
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



  const handleCountriesSelect = (currentValue: string) => {
    const country = countries.find(
      (country) =>
        `${country.name}-${country.code}` === currentValue,
    );
    if (country) {
      const exists = countriesSelected.some(
        (selected) => selected === country.code
      );
      let updatedCountries;
      if (exists) {
        updatedCountries = countriesSelected.filter(
          (selected) => selected !== country.code
        );
      } else {
        updatedCountries = [...countriesSelected, country.code];
      }
      setCountriesSelected(updatedCountries);
    }
  };

  const handleRemoveCountry = (indx: number) => {
    const updatedCountries = countriesSelected.filter(
      (item, index) => index !== indx,
    );
    setCountriesSelected(updatedCountries);
  };

  // Sort countries so that selected countries appear at the top, preserving their selection order,
  // followed by unselected countries sorted alphabetically by name.
  const sortCountries = [
    // Selected countries in the order of countriesSelected
    ...countriesSelected
      .map((selectedId) => countries.find((country) => country.code === selectedId))
      .filter((country): country is CountryConfig => !!country),
    // Unselected countries sorted alphabetically
    ...countries
      .filter((country) => !countriesSelected.includes(country.code))
      .sort((a, b) => a.name.localeCompare(b.name)),
  ];



  const handleAppsSelect = (currentValue: string) => {
    const app = apps.find(
      (app) =>
        `${app.appCode}` === currentValue,
    );
    if (app) {
      const exists = appsSelected.some(
        (selected) => (selected === app.appCode || selected === app.applicationId)
      );
      let updatedApps;
      if (exists) {
        updatedApps = appsSelected.filter(
          (selected) => (selected !== app.appCode && selected !== app.applicationId)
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
  // Sort apps so that selected apps appear at the top, preserving their selection order,
  // followed by unselected apps sorted alphabetically by name.
  // Sort apps so that:
  // 1. Selected apps appear at the top, preserving their selection order.
  // 2. Unselected apps are sorted first by platform (iOS, Android, then others), then alphabetically by name.
  const platformOrder = (platform?: string) => {
    if (platform === "iOS") return 0;
    if (platform === "Android") return 1;
    return 2;
  };

  /* const sortGames = [
    ...gamesSelected
      .map((selectedId) => games.find((game) => game.appNameID === selectedId))
      .filter((game): game is GameConfig => !!game),
    ...games.filter((game) => !gamesSelected.includes(game.appNameID))
      .sort((a, b) => {

        return a.appName.localeCompare(b.appName);
      }),
  ]; */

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
  // adAccounts
  const handleAdAccountsSelect = (currentValue: string) => {
    const adAccount = adAccounts.find(
      (adAccount) =>
        `${adAccount.adAccountName}-${adAccount.adAccountId}` === currentValue,
    );
    if (adAccount) {
      const exists = adAccountsSelected.some(
        (selected) => selected === adAccount.adAccountId
      );
      let updatedAdAccounts;
      if (exists) {
        updatedAdAccounts = adAccountsSelected.filter(
          (selected) => selected !== adAccount.adAccountId
        );
      } else {
        updatedAdAccounts = [...adAccountsSelected, adAccount.adAccountId];
      }
      setAdAccountsSelected(updatedAdAccounts);
    }
  };

  const handleRemoveAdAccount = (indx: number) => {
    const updatedAdAccounts = adAccountsSelected.filter(
      (item, index) => index !== indx,
    );
    setAdAccountsSelected(updatedAdAccounts);
  };
  /* const handleRemoveGame = (indx: number) => {
    const updatedGames = gamesSelected.filter(
      (item, index) => index !== indx,
    );
    setGamesSelected(updatedGames);
  }; */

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

  const sortAdAccounts = [
    // Selected ad accounts in the order of adAccountsSelected
    ...adAccountsSelected
      .map((selectedId) => adAccounts.find((adAccount) => adAccount.adAccountId === selectedId))
      .filter((adAccount): adAccount is AdAccountConfig => !!adAccount),
    // Unselected ad accounts sorted by platform, then alphabetically
    ...adAccounts
      .filter((adAccount) => !adAccountsSelected.includes(adAccount.adAccountId))
      .sort((a, b) => {
        return a.adAccountName.localeCompare(b.adAccountName);
      }),
  ];

  const sortApps = [
    // Selected apps in the order of appsSelected
    ...appsSelected
      .map((selectedId) => apps.find((app) => (app.applicationId === selectedId || app.appCode === selectedId)))
      .filter((app): app is AppConfig => !!app),
    // Unselected apps sorted by platform, then alphabetically
    ...apps
      .filter((app) => (!appsSelected.includes(app.applicationId) && !appsSelected.includes(app.appCode)))
      .sort((a, b) => {
        return a.name.localeCompare(b.name);
      }),
  ];



  /* const handleGamesSelect = (currentValue: string) => {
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
  }; */


  return (
    <Sheet open={openCreateWorkspace} onOpenChange={(v) => handleClose(v)}>
      <SheetContent
        className="w-full sm:max-w-[625px] flex flex-col"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <SheetHeader>
          <SheetTitle>{`${workspaceSelect ? "Update" : "Create"} `}Workspace</SheetTitle>
          <SheetDescription>
            {workspaceSelect ? "Update your workspace settings" : "Create a new workspace to manage your campaigns"}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 pb-4">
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
                  name="telegramId"
                  render={({ field }) => (
                    <FormItem className="grid grid-cols-4 items-center">
                      <FormLabel className="text-right">Telegram ID</FormLabel>
                      <FormControl>
                        <Input {...field} className="col-span-3" />
                      </FormControl>
                      <FormMessage className="col-span-2 col-start-2" />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label
                    className="text-right"
                  >
                    Manage Countries
                  </Label>

                  <Button variant="outline" type="button" onClick={() => setOpenCountriesSelect(true)} className="col-span-3 w-full text-left">
                    <div className="flex w-full items-center gap-2 truncate">
                      <SearchIcon className="h-4 w-4 text-gray-500" />
                      {countriesSelected.length > 0
                        ? `${countriesSelected.length} selected`
                        : "Select countries..."}
                    </div>
                    <ChevronsUpDownIcon className="opacity-50" />
                  </Button>

                  <CommandDialog open={openCountriesSelect} onOpenChange={setOpenCountriesSelect}>
                    <CommandInput placeholder="Filter countries..." autoFocus={true} />
                    <CommandList>
                      <CommandEmpty>No countries found.</CommandEmpty>
                      <CommandGroup>
                        {sortCountries.map((country) => (
                          <CommandItem
                            key={`countries-${country.code}`}
                            value={`${country.name}-${country.code}`}
                            onSelect={handleCountriesSelect}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span>{country.name}</span>
                            </div>
                            {countriesSelected.some(
                              (selected) => selected === country.code
                            ) && (
                                <CheckIcon className="h-4 w-4 text-primary" />
                              )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </CommandDialog>
                  <div></div>

                  <div className={cn("w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", countriesSelected.length == 0 && "hidden")}>
                    {countriesSelected.length > 0 && (
                      <>
                        {countriesSelected.map((countryCode, indx) => {
                          const country = countries.find((c) => c.code === countryCode);
                          if (!country) return null;
                          return (
                            <Badge key={`${country.code}-${indx}`} variant="secondary">
                              {country.name}
                              <button
                                className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                                onClick={() => handleRemoveCountry(indx)}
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


                  {/* <Popover open={openPagesSelect} onOpenChange={setOpenPagesSelect}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                      <div className="flex w-full items-center gap-2 truncate">
                        <SearchIcon className="h-4 w-4 text-gray-500" />
                        {pagesSelected.length > 0
                          ? `${pagesSelected.length} selected`
                          : "Select pages..."}
                      </div>
                      <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    className="w-[400px] p-0"
                  >
                    <Command>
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
                              <span>{page.name}</span>
                              {pagesSelected.some(
                                (selected) => selected === page.pageId
                              ) && (
                                  <CheckIcon className="h-4 w-4 text-primary" />
                                )}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover> */}
                  <div></div>
                  <div className={cn("w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", pagesSelected.length == 0 && "hidden")}>
                    {pagesSelected.length > 0 && (
                      <>
                        {pagesSelected.map((pageId, indx) => {
                          const page = pages.find((p) => p.pageId === pageId);
                          if (!page) return null;
                          return (
                            <Badge key={`${page.pageId}-${indx}`} variant="secondary">
                              {page.name}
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

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label
                    className="text-right"
                  >
                    Manage Apps
                  </Label>

                  {/* <Popover open={openAppsSelect} onOpenChange={setOpenAppsSelect}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                      <div className="flex w-full items-center gap-2 truncate">
                        <SearchIcon className="h-4 w-4 text-gray-500" />
                        {appsSelected.length > 0
                          ? `${appsSelected.length} selected`
                          : "Select apps..."}
                      </div>
                      <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    className="w-[400px] p-0"
                  >
                    <Command>
                      <CommandInput placeholder="Filter apps..." autoFocus={true} />
                      <CommandList>
                        <CommandEmpty>No apps found.</CommandEmpty>

                        <CommandGroup>
                          {sortApps.map((app) => (
                            <CommandItem
                              key={`apps-${app.applicationId}`}
                              value={`${app.name}-${app.applicationId}`}
                              onSelect={handleAppsSelect}
                              className="flex items-center justify-between"
                            >
                              <div className="flex items-center gap-2">
                                {app.platform === "iOS" ? (
                                  <AppleIcon size={18} />
                                ) : app.platform === "Android" ? (
                                  <GoogleIcon size={18} />
                                ) : null}
                                <span>{app.name}</span>
                              </div>
                              {appsSelected.some(
                                (selected) => selected === app.applicationId
                              ) && (
                                  <CheckIcon className="h-4 w-4 text-primary" />
                                )}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover> */}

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
                                <AppleIcon size={14} />
                              ) : app.platform === "Android" ? (
                                <GoogleIcon size={14} />
                              ) : null}
                              <span>{app.name} #{app.applicationId}</span>
                            </div>
                            {appsSelected.some(
                              (selected) => (selected === app.applicationId || selected === app.appCode)
                            ) && (
                                <CheckIcon className="h-4 w-4 text-primary" />
                              )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </CommandDialog>


                  <div></div>
                  <div className={cn("w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", appsSelected.length == 0 && "hidden")}>
                    {appsSelected.length > 0 && (
                      <>
                        {appsSelected.map((appId, indx) => {
                          const app = apps.find((a) => (a.applicationId === appId || a.appCode === appId));
                          if (!app) return null;
                          return (
                            <Badge key={`${app.appCode}-${indx}`} variant="secondary" className="flex items-center gap-1">
                              {app.platform === "iOS" ? (
                                <AppleIcon size={14} />
                              ) : app.platform === "Android" ? (
                                <GoogleIcon size={14} />
                              ) : null}
                              {app.name}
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

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label
                    className="text-right"
                  >
                    Manage Games
                  </Label>

                  {/* <Popover open={openGamesSelect} onOpenChange={setOpenGamesSelect}>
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
                </Popover> */}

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
                    // shouldFilter: false,
                    filter: (value: string, search: string) => {
                      if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                      return 0;
                    }
                  }} */>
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
                  <div></div>
                  <div className={cn("w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", gamesSelected.length == 0 && "hidden")}>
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
                  <Label
                    className="text-right"
                  >
                    Manage Ad Accounts
                  </Label>

                  {/* <Popover open={openAdAccountsSelect} onOpenChange={setOpenAdAccountsSelect}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                      <div className="flex w-full items-center gap-2 truncate">
                        <SearchIcon className="h-4 w-4 text-gray-500" />
                        {adAccountsSelected.length > 0
                          ? `${adAccountsSelected.length} selected`
                          : "Select ad accounts..."}
                      </div>
                      <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    className="w-[400px] p-0"
                  >
                    <Command>
                      <CommandInput placeholder="Filter ad accounts..." autoFocus={true} />
                      <CommandList>
                        <CommandEmpty>No ad accounts found.</CommandEmpty>

                        <CommandGroup>
                          {sortAdAccounts.map((adAccount) => (
                            <CommandItem
                              key={`adAccounts-${adAccount.adAccountId}`}
                              value={`${adAccount.adAccountName}-${adAccount.adAccountId}`}
                              onSelect={handleAdAccountsSelect}
                              className="flex items-center justify-between"
                            >
                              <div className="flex items-center gap-2">
                                <span>{adAccount.adAccountName} #{adAccount.adAccountId}</span>
                              </div>
                              {adAccountsSelected.some(
                                (selected) => selected === adAccount.adAccountId
                              ) && (
                                  <CheckIcon className="h-4 w-4 text-primary" />
                                )}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover> */}
                  <Button variant="outline" type="button" onClick={() => setOpenAdAccountsSelect(true)} className="col-span-3 w-full text-left">
                    <div className="flex w-full items-center gap-2 truncate">
                      <SearchIcon className="h-4 w-4 text-gray-500" />
                      {adAccountsSelected.length > 0
                        ? `${adAccountsSelected.length} selected`
                        : "Select ad accounts..."}
                    </div>
                    <ChevronsUpDownIcon className="opacity-50" />
                  </Button>

                  <CommandDialog open={openAdAccountsSelect} onOpenChange={setOpenAdAccountsSelect}>
                    <CommandInput placeholder="Filter ad accounts..." autoFocus={true} />
                    <CommandList>
                      <CommandEmpty>No ad accounts found.</CommandEmpty>
                      <CommandGroup>
                        {sortAdAccounts.map((adAccount) => (
                          <CommandItem
                            key={`adAccounts-${adAccount.adAccountId}`}
                            value={`${adAccount.adAccountName}-${adAccount.adAccountId}`}
                            onSelect={handleAdAccountsSelect}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span>{adAccount.adAccountName} #{adAccount.adAccountId}</span>
                            </div>
                            {adAccountsSelected.some(
                              (selected) => selected === adAccount.adAccountId
                            ) && (
                                <CheckIcon className="h-4 w-4 text-primary" />
                              )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </CommandDialog>
                  <div></div>
                  <div className={cn("w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", adAccountsSelected.length == 0 && "hidden")}>
                    {adAccountsSelected.length > 0 && (
                      <>
                        {adAccountsSelected.map((adAccountId, indx) => {
                          const adAccount = adAccounts.find((a) => a.adAccountId === adAccountId);
                          if (!adAccount) return null;
                          return (
                            <Badge key={`${adAccount.adAccountId}-${indx}`} variant="secondary" className="flex items-center gap-1">
                              {adAccount.adAccountName} #{adAccount.adAccountId}
                              <button
                                className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                                onClick={() => handleRemoveAdAccount(indx)}
                                type="button"
                              >
                                <XIcon className="h-3 w-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </>
                    )}                </div>
                </div>
              </div>
            </form>
          </Form>
        </div>
        <SheetFooter>
          <Button
            type="submit"
            disabled={isLoading}
            onClick={form.handleSubmit(onSubmit)}
            className="w-full"
          >
            {isLoading ? (
              <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Saving..." : "Save"}
          </Button>
        </SheetFooter>
      </SheetContent>    </Sheet>
  );
};
