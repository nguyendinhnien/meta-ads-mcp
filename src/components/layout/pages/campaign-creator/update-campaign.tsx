import { useState, forwardRef, useImperativeHandle } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig } from "@/lib/types";
import { CheckIcon, ChevronsUpDownIcon, PlusCircleIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FeaturesConst } from "@/constants/build-config";
import { OptimizationGoalSelect } from "@/components/custom/optimization-goal-select";

export interface ButtonUpdateCampaignModalRef {
  openModal: (open: boolean) => void;
}

interface ButtonUpdateCampaignModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  apps: AppConfig[];
  pages: PageConfig[];
  countries: CountryConfig[];
  games: GameConfig[];
  userManageGames: string[];
  userManageApps: string[];
  userManagePages: string[];
  dataConfig: any;
  handleUpdateConfig: (dataConfig: any) => void;
  limitBudgetCampaignInput: number;
  workspaceCode: string;
}

export const ButtonUpdateCampaignModal = forwardRef<ButtonUpdateCampaignModalRef, ButtonUpdateCampaignModalProps>(({
  open,
  setOpen,
  apps,
  pages,
  countries,
  games,
  userManageGames,
  userManageApps,
  userManagePages,
  dataConfig,
  handleUpdateConfig,
  limitBudgetCampaignInput,
  workspaceCode,
}, ref) => {

  // const [open, setOpen] = useState(false);

  // Expose the openModal method to parent components
  useImperativeHandle(ref, () => ({
    openModal: () => {
      setOpen(true);
    }
  }));

  const [temporaryName, setTemporaryName] = useState(dataConfig?.temporaryName ?? "");

  const [appSelected, setAppSelected] = useState(dataConfig?.storeAppInfo ?? null);
  const [pageSelected, setPageSelected] = useState(dataConfig?.pageInfo ?? null);
  const [countriesSelected, setCountriesSelected] = useState<CountryConfig[]>(dataConfig?.countries ?? []);
  const [gamesSelected, setGamesSelected] = useState<GameConfig[]>(dataConfig?.games ?? []);
  const [gameSelected, setGameSelected] = useState<GameConfig | null>(dataConfig?.game ?? null);

  const [budgetsSelected, setBudgetsSelected] = useState<number[]>(dataConfig?.budgets?.map((budget: number) => budget / 100) ?? []);
  const [dailyBudget, setDailyBudget] = useState<number>(0);
  const listBudgets = [5_00, 10_00, 25_00, 50_00, 100_00, 200_00, 300_00, 400_00, 500_00];


  const [openGamesSelect, setOpenGamesSelect] = useState(false);
  const [openGameSelect, setOpenGameSelect] = useState(false);
  const [openAppSelect, setOpenAppSelect] = useState(false);
  const [openPageSelect, setOpenPageSelect] = useState(false);
  const [openCountriesSelect, setOpenCountriesSelect] = useState(false);
  const [openBudgetsSelect, setOpenBudgetsSelect] = useState(false);

  const [optimizationGoal, setOptimizationGoal] = useState<string>(dataConfig?.optimizationGoal ?? "APP_INSTALLS");

  const handleAppSelect = (currentValue: string) => {
    const app = apps.find((app) => `${app.name} - ${app.platform} - ${app.appCode}` === currentValue);
    if (app) {
      setAppSelected(app);
      setOpenAppSelect(false);
    }

  };
  const handleGameSelect = (currentValue: string) => {
    const game = games.find((game) => `${game.appNameID}-${game.appName}` === currentValue,);
    if (game) {
      setGameSelected(game);
      setOpenGameSelect(false);

      const n = formatNameCampaign(temporaryName.split("|"));

      // const appCodePadded = game.appNameID.toString().padStart(3, "0") ?? "";
      const appCodePadded = game.appNameID;

      const name = joinNameCampaign(n, 1) + appCodePadded + "|" + joinNameCampaign(n, 2) + "|" + joinNameCampaign(n, 4);
      setTemporaryName(name);
    }
  };

  const handlePageSelect = (currentValue: string) => {
    const page = pages.find((page) => `${page.name}-${page.pageId}` === currentValue);
    setPageSelected(page);
    setOpenPageSelect(false);
  };

  const handleChangeName = (e: any) => {
    const n = e.target.value;
    setTemporaryName(n);
  };

  const handleCountriesSelect = (currentValue: string) => {
    const savedCountry = countries.find(
      (country: CountryConfig) =>
        country.name === currentValue,
    );
    if (savedCountry) {
      /* const tmp = (countries: any) => {
        if (
          countries.some(
            (selectedItem: CountryConfig) =>
              selectedItem.code === savedCountry.code,
          )
        ) {
          return countries.filter(
            (selectedItem: CountryConfig) =>
              selectedItem.code !== savedCountry.code,
          );
        }
        return [...countries, savedCountry];
      };

      const selected = tmp(countriesSelected);
      setCountriesSelected(selected);
      */

      const tmp = [...countriesSelected, savedCountry].sort((a, b) => {
        if (a.name < b.name) {
          return -1;
        }
        if (a.name > b.name) {
          return 1;
        }
        return 0;
      }
      );

      setCountriesSelected(tmp);

    }
  };
  const handleAddBudget = () => {
    if (dailyBudget == 0) {
      return;
    }
    const tmp = [...budgetsSelected, dailyBudget].sort((a, b) => {
      if (a < b) {
        return -1;
      }
      if (a > b) {
        return 1;
      }
      return 0;
    }
    );
    setBudgetsSelected(tmp);
    // setDailyBudget(0)
  }
  const handleBudgetsSelect = (currentValue: string) => {
    const savedBudget = listBudgets.find(
      (budget: number) =>
        budget.toString() === currentValue,
    );
    if (savedBudget) {

      const tmp = [...budgetsSelected, savedBudget].sort((a, b) => {
        if (a < b) {
          return -1;
        }
        if (a > b) {
          return 1;
        }
        return 0;
      }
      );
      setBudgetsSelected(tmp);
    }
  };
  const handleGamesSelect = (currentValue: string) => {
    const savedGame = games.find(
      (game: GameConfig) =>
        `${game.appNameID}-${game.appName}` === currentValue,
    );
    if (savedGame) {
      /* const tmp = (games: any) => {
        if (
          games.some(
            (selectedItem: GameConfig) =>
              selectedItem.appNameID === savedGame.appNameID,
          )
        ) {
          return games.filter(
            (selectedItem: GameConfig) =>
              selectedItem.appNameID !== savedGame.appNameID,
          );
        }
        return [...games, savedGame];
      };

      const selected = tmp(gamesSelected);
      setGamesSelected(selected); */
      const tmp = [...gamesSelected, savedGame].sort((a, b) => {
        if (a.appName < b.appName) {
          return -1;
        }
        if (a.appName > b.appName) {
          return 1;
        }
        return 0;
      }
      );
      setGamesSelected(tmp);
    }
  };

  const handleRemoveCountry = (indx: number) => {
    const updatedCountries = countriesSelected.filter(
      (item, index) => index !== indx,
    );
    setCountriesSelected(updatedCountries);
  };
  const handleRemoveBudget = (indx: number) => {
    const updatedBudgets = budgetsSelected.filter(
      (item, index) => index !== indx,
    );
    setBudgetsSelected(updatedBudgets);
  };
  const handleRemoveGame = (indx: number) => {
    const updatedGames = gamesSelected.filter(
      (item, index) => index !== indx,
    );
    setGamesSelected(updatedGames);
  };
  /* const handleRemoveCountry = (country: CountryConfig) => {
    const updatedCountries = countriesSelected.filter(
      (item) => item.code !== country.code,
    );
    setCountriesSelected(updatedCountries);
  };
  const handleRemoveGame = (game: GameConfig) => {
    const updatedGames = gamesSelected.filter(
      (item) => item.appNameID !== game.appNameID,
    );
    setGamesSelected(updatedGames);

  }; */
  // sort countries by countriesSelected on top order by name
  const sortedCountries = countries.sort((a, b) => {
    if (countriesSelected.some((item) => item.code === a.code)) {
      return -1;
    }
    if (countriesSelected.some((item) => item.code === b.code)) {
      return 1;
    }
    return a.name.localeCompare(b.name);
  });
  // sort games by gamesSelected on top
  const sortedGames = games.sort((a, b) => {
    if (gamesSelected.some((item) => item.appNameID === a.appNameID)) {
      return -1;
    }
    if (gamesSelected.some((item) => item.appNameID === b.appNameID)) {
      return 1;
    }
    return 0;
  });

  const filterApps = apps.filter((app: AppConfig) => {
    const isManageWorkspace = app?.manageWorkspaces?.some((code: string) => {
      return code === workspaceCode;
    });
    return isManageWorkspace;
  });
  console.log("apps", apps);

  const filterPages = pages.filter((page: PageConfig) => {
    const isManageWorkspace = page?.manageWorkspaces?.some((code: string) => {
      return code === workspaceCode;
    });
    return isManageWorkspace;
  });



  const handleUpdate = () => {
    // Change Platform
    let platform = "";
    if (appSelected?.platform === "iOS") {
      platform = "IOS";
    } else if (appSelected?.platform === "Android") {
      platform = "AND";
    } else if (appSelected?.platform === "Web") {
      platform = "WEB";
    } else {
      platform = "";
    }

    const tempName = temporaryName.split("|");
    tempName[3] = platform;
    setTemporaryName(tempName.join("|"));

    handleUpdateConfig({
      ...dataConfig,
      storeAppInfo: appSelected,
      pageInfo: pageSelected,
      temporaryName: tempName.join("|"),
      countries: countriesSelected,
      game: gameSelected,
      budgets: budgetsSelected.map(budget => budget * 100),
      optimizationGoal: optimizationGoal,
      // games: gamesSelected,
    });
    setOpen(false);
  };

  const handleOptimizationGoalChange = (currentValue: string) => {
    setOptimizationGoal(currentValue);

    if (appSelected && currentValue !== "APP_INSTALLS" && appSelected.haveEvent == 0) {
      setAppSelected(null);
    }
  };


  const validName = () => {
    const nameParts = temporaryName.split("|") ?? [];
    if (nameParts.length != 12) {
      return false;
    }
    return true;
  }
  const validSave = () =>
    !!(
      appSelected &&
      pageSelected &&
      countriesSelected.length &&
      gameSelected &&
      validName()
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* <DialogTrigger asChild>
        <Button variant="outline">
          <EditIcon
            className={cn((!dataConfig.storeAppInfo || !dataConfig.pageInfo) && "text-red-500")}
          />
        </Button>
      </DialogTrigger> */}
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={(e) => {
          e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Campaign Variations</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="temporaryName" className={cn("text-right", !validName() && "text-red-500")}>
              Temporary Name *
            </Label>
            <Input
              id="temporaryName"
              value={temporaryName}
              className="col-span-3"
              onChange={handleChangeName}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="countries"
              className={cn("text-right", !countriesSelected.length && "text-red-500")}
            >
              Countries *
            </Label>

            <Popover open={openCountriesSelect} onOpenChange={setOpenCountriesSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {/* {savedCampaignSelected
                          ? `${savedCampaignSelected.campaignName}`
                          : "Choose campaigns"} */}
                    {countriesSelected.length > 0
                      ? `${countriesSelected.length} selected`
                      : "Select countries..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[400px] p-0"
              >
                <Command>
                  <CommandInput placeholder="Search country..." />
                  <CommandList>
                    <CommandEmpty>No country found.</CommandEmpty>

                    <CommandGroup>
                      {sortedCountries.map((country: CountryConfig) => (
                        <CommandItem
                          key={country.code}
                          value={country.name}
                          onSelect={handleCountriesSelect}
                        >
                          {/* <div
                            className={cn(
                              "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                              countriesSelected.some(
                                (item) => item.name === country.name,
                              )
                                ? "text-primary"
                                : "opacity-50",
                            )}
                          >
                            {countriesSelected.some(
                              (item) => item.name === country.name,
                            ) && <Check className="h-3 w-3" />}
                          </div> */}
                          {country.name} {countriesSelected.filter(
                            (item) => item.name === country.name,
                          ).length > 0 && <span>({countriesSelected.filter(
                            (item) => item.name === country.name,
                          ).length})</span>}

                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div className={cn("w-full col-start-2 col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", countriesSelected.length == 0 && "hidden")}>
              {countriesSelected.length > 0 && (
                <>
                  {countriesSelected.map((item, indx) => (
                    <Badge key={`${item.code}-${indx}`} variant="secondary">
                      {item.name.length > 20
                        ? `${item.name.slice(0, 10)}...${item.name.slice(-10)}`
                        : item.name}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveCountry(indx)}
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="budgets"
              className={cn("text-right")}
            >
              Budgets
            </Label>
            <div className="col-span-2 flex gap-2 items-center">
              <div className="relative w-full">
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9,]*"
                  value={
                    dailyBudget === 0 || isNaN(dailyBudget)
                      ? ""
                      : dailyBudget.toLocaleString()
                  }
                  onChange={(e) => {
                    // Remove all non-digit characters except commas
                    const raw = e.target.value.replace(/,/g, "");
                    let num = parseFloat(raw);
                    if (num > limitBudgetCampaignInput) {
                      num = limitBudgetCampaignInput;
                    }
                    setDailyBudget(isNaN(num) ? 0 : num);
                  }}
                  className="pr-8"
                  aria-label="Daily Budget"
                  placeholder="0"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none select-none">$</span>
              </div>
              <Button
                disabled={dailyBudget === 0 || isNaN(dailyBudget)}
                variant="ghost"
                onClick={handleAddBudget}
                aria-label="Add Budget"
              >
                <PlusCircleIcon />
              </Button>
            </div>

            {false && <Popover open={openBudgetsSelect} onOpenChange={setOpenBudgetsSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-3 w-full text-left">
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {/* {savedCampaignSelected
                          ? `${savedCampaignSelected.campaignName}`
                          : "Choose campaigns"} */}
                    {budgetsSelected.length > 0
                      ? `${budgetsSelected.length} selected`
                      : "Select budgets..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[400px] p-0"
              >
                <Command>
                  <CommandList>
                    <CommandEmpty>No budget found.</CommandEmpty>

                    <CommandGroup>
                      {listBudgets.map((budget: number) => (
                        <CommandItem
                          key={budget}
                          value={budget.toString()}
                          onSelect={handleBudgetsSelect}
                        >
                          {formatCurrency(budget)} {budgetsSelected.filter(
                            (item) => item === budget,
                          ).length > 0 && <span>({budgetsSelected.filter(
                            (item) => item === budget,
                          ).length})</span>}

                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>}

            <div className={cn("w-full col-start-2 col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", budgetsSelected.length == 0 && "hidden")}>
              {budgetsSelected.length > 0 && (
                <>
                  {budgetsSelected.map((item, indx) => (
                    <Badge key={`${item}-${indx}`} variant="secondary">
                      {formatCurrency(item * 100)}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveBudget(indx)}
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </>
              )}
            </div>
          </div>

          {false && <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="game"
              className={cn("text-right", !gamesSelected.length && "text-red-500")}
            >
              Games
            </Label>
            <Popover open={openGamesSelect} onOpenChange={setOpenGamesSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  <div className="flex w-full items-center gap-2 truncate">
                    <SearchIcon className="h-4 w-4 text-gray-500" />
                    {/* {savedCampaignSelected
                          ? `${savedCampaignSelected.campaignName}`
                          : "Choose campaigns"} */}
                    {gamesSelected.length > 0
                      ? `${gamesSelected.length} selected`
                      : "Select games..."}
                  </div>
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search app..." />
                  <CommandList>
                    <CommandEmpty>No game found.</CommandEmpty>
                    <CommandGroup>
                      {sortedGames.map((game,) => (
                        <CommandItem
                          key={game.appNameID}
                          value={`${game.appNameID}-${game.appName}`}
                          onSelect={handleGamesSelect}

                        >
                          <div
                            className={cn(
                              "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                              gamesSelected.some(
                                (item) => item.appNameID === game.appNameID,
                              )
                                ? "text-primary"
                                : "opacity-50",
                            )}
                          >
                            {gamesSelected.some(
                              (item) => item.appNameID === game.appNameID,
                            ) && <CheckIcon className="h-3 w-3" />}
                          </div>{" "}

                          {game.appNameID} - {game.appName}

                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div className={cn("w-full col-start-2 col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", gamesSelected.length == 0 && "hidden")}>
              {gamesSelected.length > 0 && (
                <>
                  {gamesSelected.map((item, indx) => (
                    <Badge key={`${item.appNameID}-${indx}`} variant="secondary">
                      {/* {item.appName.length > 20
                        ? `${item.appName.slice(0, 10)}...${item.appName.slice(-10)}`
                        : item.appName} */}
                      {item.appName} ({item.appNameID})
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                        onClick={() => handleRemoveGame(indx)}
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </>
              )}
            </div>
          </div>}


          {FeaturesConst.campaignAEO && (
            <OptimizationGoalSelect
              value={optimizationGoal}
              onChange={handleOptimizationGoalChange}
              disabled={false}
            />
          )}


          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="game"
              className={cn("text-right", !gameSelected && "text-red-500")}
            >
              Game *
            </Label>
            <Popover open={openGameSelect} onOpenChange={setOpenGameSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {gameSelected ? `${gameSelected.appName} (${gameSelected.appNameID})` : "Select game..."}
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command filter={(value: string, search: string) => {
                  if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                  return 0;
                }}>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search app..." />
                  <CommandList>
                    <CommandEmpty>No game found.</CommandEmpty>
                    <CommandGroup>
                      {games.map((game) => (
                        <CommandItem
                          key={game.appNameID}
                          value={`${game.appNameID}-${game.appName}`}
                          onSelect={handleGameSelect}
                          disabled={!userManageGames.includes(game.appNameID)}
                        >
                          {game.appNameID} - {game.appName}
                          <CheckIcon
                            className={cn(
                              "ml-auto",
                              gameSelected?.appNameID === game.appNameID
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="game"
              className={cn("text-right", !appSelected && "text-red-500")}
            >
              App *
            </Label>
            <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {appSelected ? (
                    <span className="flex items-center gap-2">
                      {appSelected.platform === "iOS" ? (
                        <AppleIcon size={18} />
                      ) : appSelected.platform === "Android" ? (
                        <GoogleIcon size={18} />
                      ) : null}
                      <span>{appSelected.name}</span>
                    </span>
                  ) : "Select app..."}
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command filter={(value: string, search: string) => {
                  if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                  return 0;
                }}>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search app..." />
                  <CommandList>
                    <CommandEmpty>No app found.</CommandEmpty>
                    <CommandGroup>
                      {filterApps.map((app) => (
                        <CommandItem
                          key={app.appCode}
                          value={`${app.name} - ${app.platform} - ${app.appCode}`}
                          onSelect={handleAppSelect}
                          disabled={!userManageApps.includes(app.applicationId) && !userManageApps.includes(app.appCode)
                            ||
                            (optimizationGoal !== "APP_INSTALLS" && app.haveEvent == 0)

                          }
                        >
                          <div className="flex items-center gap-2">
                            {app.platform === "iOS" ? (
                              <AppleIcon size={18} />
                            ) : app.platform === "Android" ? (
                              <GoogleIcon size={18} />
                            ) : null}
                            <span>{app.name}</span>
                          </div>



                          {/* {app.platform} - {app.name} */}
                          <CheckIcon
                            className={cn(
                              "ml-auto",
                              appSelected?.appCode === app.appCode
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="page"
              className={cn("text-right", !pageSelected && "text-red-500")}
            >
              Page *
            </Label>
            <Popover open={openPageSelect} onOpenChange={setOpenPageSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {pageSelected ? `${pageSelected.name}` : "Select page..."}
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command filter={(value: string, search: string) => {
                  if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                  return 0;
                }}>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search app..." />
                  <CommandList>
                    <CommandEmpty>No page found.</CommandEmpty>
                    <CommandGroup>
                      {filterPages.map((page) => (
                        <CommandItem
                          key={page.pageId}
                          value={`${page.name}-${page.pageId}`}
                          onSelect={handlePageSelect}
                          disabled={!userManagePages.includes(page.pageId)}
                        >
                          {page.name}
                          <CheckIcon
                            className={cn(
                              "ml-auto",
                              pageSelected?.pageId === page.pageId ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
          <Separator className="my-2" />

        </div>
        <DialogFooter>
          {dataConfig?.temporaryName ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="default" disabled={!validSave()}>Save changes</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will update the campaigns with the new configuration.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleUpdate}>Confirm</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button variant="default" disabled={!validSave()} onClick={handleUpdate}>Save changes</Button>
          )
          }
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

ButtonUpdateCampaignModal.displayName = 'ButtonUpdateCampaignModal';

