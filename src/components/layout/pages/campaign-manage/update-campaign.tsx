import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FeaturesConst } from "@/constants/build-config";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign, truncateName } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig } from "@/lib/types";
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OptimizationGoalSelect } from "@/components/custom/optimization-goal-select";
import { name } from "node_modules/@azure/msal-browser/dist/packageMetadata";

export const ButtonUpdateCampaign = ({
  limitBudgetCampaignInput,
  limitBudgetAdsetInput,
  indx,
  campaign,
  handleUpdateCampaign,
  apps,
  pages,
  games,
  countries,
  action,
  open,
  setOpen,
  workspaceCode,
}: {
  limitBudgetCampaignInput: number;
  limitBudgetAdsetInput: number;
  indx: number;
  campaign: any;
  handleUpdateCampaign: (indx: number, campaign: any) => void;
  apps: AppConfig[];
  pages: PageConfig[];
  games: GameConfig[];
  countries: CountryConfig[];
  action: "copy" | "create" | "edit";
  open: boolean;
  setOpen: (open: boolean) => void;
  workspaceCode: string;
}) => {
  const [viewCampaign, setViewCampaign] = useState(campaign);

  const nameObj = { ...campaign.nameObj };

  // const [open, setOpen] = useState(false);
  const [openAdsetsBudget, setOpenAdsetsBudget] = useState(false);

  const [allowSave, setAllowSave] = useState(true);
  const [note, setNote] = useState(campaign?.nameObj?.note ?? "");
  const [appCode, setAppCode] = useState(campaign?.nameObj?.appCode ?? "");
  const [fullName, setFullName] = useState(joinNameCampaign(nameObj, 3));
  const [dailyBudget, setDailyBudget] = useState(campaign?.daily_budget ?? 0);
  const [campaignStrategy, setCampaignStrategy] = useState(
    campaign?.daily_budget > 0 ? "on" : "off",
  );


  // delete nameObj.note;
  // delete nameObj.appCode;
  // console.log(nameObj)
  const foundGame = games.find((game) => game.appNameID === campaign?.nameObj?.appCode);
  const foundCountry = countries.find((country) => country.code === campaign?.nameObj?.country);

  const [appSelected, setAppSelected] = useState(campaign?.storeAppInfo ?? null);
  const [pageSelected, setPageSelected] = useState(campaign?.pageInfo ?? null);
  const [gameSelected, setGameSelected] = useState(foundGame ?? null);
  const [countrySelected, setCountrySelected] = useState<{ code: string, name: string } | null>(foundCountry ?? null);
  const rawOptimizationGoal = campaign?.optimization_goal?.trim() ?? '';
  const defaultOptimizationGoal = rawOptimizationGoal === '' ? 'APP_INSTALLS' : rawOptimizationGoal;
  const [optimizationGoal, setOptimizationGoal] = useState<string>(defaultOptimizationGoal);

  const handleUpdate = () => {
    const viewCampaign = updateViewCampaign(appSelected, countrySelected, pageSelected, gameSelected);

    handleUpdateCampaign(indx, viewCampaign);
    setOpen(false);
  };


  /* const handleUpdateApp = (appId: string) => {
    setApplicationId(appId);
  };
  const appsIos = apps.filter((app: AppConfig) => app.platform === "iOS");
  const appsAndroid = apps.filter(
    (app: AppConfig) => app.platform === "Android"
  ); */

  const [openAppSelect, setOpenAppSelect] = useState(false);
  const [openGameSelect, setOpenGameSelect] = useState(false);
  const [openPageSelect, setOpenPageSelect] = useState(false);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);

  const handleAppSelect = (currentValue: string) => {
    const app = apps.find((app) => `${app.name}-${app.appCode}` === currentValue);
    setAppSelected(app);
    setOpenAppSelect(false);

    updateViewCampaign(app, countrySelected, pageSelected, gameSelected);
  };
  const handleGameSelect = (currentValue: string) => {
    const game = games.find((game) => `${game.appName}-${game.appNameID}` === currentValue);
    setGameSelected(game ?? null);
    setOpenGameSelect(false);

    const nameParts = fullName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    // const appCodePadded = game?.appNameID.toString().padStart(3, "0") ?? "";
    const appCodePadded = game?.appNameID;

    const nameObj = {
      ...nameFormatted,
      appCode: appCodePadded,
    };
    setFullName(joinNameCampaign(nameObj, 3));

    updateViewCampaign(appSelected, countrySelected, pageSelected, game);
  };
  const handlePageSelect = (currentValue: string) => {
    const page = pages.find((page) => page.name === currentValue);
    setPageSelected(page);
    setOpenPageSelect(false);

    updateViewCampaign(appSelected, countrySelected, page, gameSelected);
  };

  const updateViewCampaign = (appSelected: any, countrySelected: any, pageSelected: any, gameSelected: any) => {
    const nameParts = fullName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const nameObj = {
      ...nameFormatted,
      ...(countrySelected && { country: countrySelected?.code.toUpperCase() }),
      ...(appSelected && { platform: appSelected?.platform == "iOS" ? "IOS" : "AND" }),
      note: note,
      // appCode: nameFormatted.appCode != appCode ? nameFormatted.appCode : appCode,
      appCode: gameSelected?.appNameID,
    };

    let newCampaign = {
      ...viewCampaign,
      ...(appSelected && { storeAppInfo: appSelected ?? null }),
      ...(appSelected && {
        promoted_object: {
          application_id: appSelected.applicationId,
          object_store_url: appSelected.storeUrl,
        }
      }),
      ...(pageSelected && { pageInfo: pageSelected ?? null }),
      ...(countrySelected != "none" && { country: countrySelected ?? null }),
      nameObj,
      name: joinNameCampaign(nameObj, 0),
      zps_action: action === "edit" ? "update_campaign" : "create_campaign",
      ...(optimizationGoal && { optimization_goal: optimizationGoal }),
    };

    // Change Adset with appSelected
    if (appSelected) {
      const updatedAdsets = viewCampaign.adsets.map(({ ...adset }: any) => {
        return {
          ...adset,
          promoted_object: {
            application_id: appSelected.applicationId,
            object_store_url: appSelected.storeUrl,
          },
        };
      });
      newCampaign = {
        ...newCampaign,
        adsets: updatedAdsets,
      };
    }

    if (campaignStrategy === "on") {
      const updatedAdsets = viewCampaign.adsets.map(({ ...adset }: any) => adset);
      updatedAdsets.forEach((adset: any) => {
        delete adset.daily_budget;
        delete adset.bid_strategy;
        return adset;
      });
      newCampaign = {
        ...newCampaign,
        daily_budget: dailyBudget,
        bid_strategy: "LOWEST_COST_WITHOUT_CAP",
        adsets: updatedAdsets,
      };
    } else {
      delete newCampaign.daily_budget;
      delete newCampaign.bid_strategy;
    }
    setViewCampaign(newCampaign);

    return newCampaign;
  };

  const handleCountrySelect = (currentValue: string) => {
    const country = countries.find((country) => country.name === currentValue);
    if (country) {
      setCountrySelected(country);
      setOpenCountrySelect(false);

      updateViewCampaign(appSelected, country, pageSelected, gameSelected);
    }
  };

  const handleChangeName = (e: any) => {
    const n = e.target.value;
    setFullName(n);
    const nameParts = n.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);
    if (nameFormatted.country == "") {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }
  };

  /* const handleClose = (action: boolean) => {
    setOpen(action);
    if (!action) {
      setAllowSave(true);
    }
  }; */

  useEffect(() => {
    if (appCode === "" || note === "") {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }
  }, [appCode, note]);

  const handleOnOff = (value: string) => {

    setCampaignStrategy(value);
    if (value === "on") {
    } else {
      if (viewCampaign.adsets.length > 0) {
        setOpenAdsetsBudget(true);
      }
    }
  };
  const handleChangeAdsetDailyBudget = (e: any, index: number) => {
    let value = parseFloat(e.target.value);
    if (isNaN(value)) {
      return;
    }
    const adset = viewCampaign.adsets[index];
    if (adset) {
      const zps_action = adset.zps_action === "create_adset" ? "create_adset" : "update_adset";
      value = value * 100; // USD to Cents
      if (value > limitBudgetAdsetInput) {
        value = limitBudgetAdsetInput;
      }

      const updatedAdset = {
        ...adset,
        daily_budget: value, // USD to Cents
        zps_action,
      };
      viewCampaign.adsets[index] = updatedAdset;
      const updatedAdsets = [...viewCampaign.adsets];
      setViewCampaign({ ...viewCampaign, adsets: updatedAdsets });
    }
  };

  const handleChangeCampaignBudget = (e: any) => {
    let value = parseFloat(e.target.value);
    if (isNaN(value)) {
      value = 0;
    } else {
      value = value * 100;  // USD to Cents
    }

    /* if (value > limitBudgetCampaignInput) {
      value = limitBudgetCampaignInput;
    } */
    /* if (value > limitBudgetCampaignInput) {
      setAllowSave(false);
    } else if (value < viewCampaign.adsets.length * 100) {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    } */




    /* if (value < viewCampaign.adsets.length * 100) {
      value = viewCampaign.adsets.length * 100;
    } */

    const updatedCampaign = {
      ...viewCampaign,
      daily_budget: value,
      bid_strategy: "LOWEST_COST_WITHOUT_CAP",
    };
    setViewCampaign(updatedCampaign);
    setDailyBudget(value);
  };

  const handleSetAppCode = (value: string) => {
    setAppCode(value);
    const nameParts = fullName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);
    const nameObj = {
      ...nameFormatted,
      appCode: value,
    };
    setFullName(joinNameCampaign(nameObj, 3));
  };

  const totalAdsetBudget = viewCampaign.adsets.reduce((total: number, adset: any) => {
    return total + (parseFloat(adset.daily_budget) ?? 0);
  }, 0);
  const totalAdsetBudgetFormatted = (totalAdsetBudget);
  const totalCampaignBudget = (viewCampaign.daily_budget);
  const totalBudget = campaignStrategy === "on" ? totalCampaignBudget : totalAdsetBudgetFormatted;
  const totalBudgetText =
    campaignStrategy === "on"
      ? `Total campaign budget: ${formatCurrency(totalBudget)}`
      : `Total adset budget: ${formatCurrency(totalBudget)}`;

  const checkAdsetBudget = () => {
    const adsetBudget = viewCampaign.adsets.every((adset: any) => {
      return parseFloat(adset.daily_budget) >= 100;
    });
    if (adsetBudget) {
      setAllowSave(true);
    } else {
      setAllowSave(false);
    }
  };
  const checkCampaignBudget = () => {
    if (viewCampaign.daily_budget >= 100) {
      setAllowSave(true);
    } else {
      setAllowSave(false);
    }
  };
  useEffect(() => {
    if (campaignStrategy === "off") {
      // checkAdsetBudget();
    } else if (campaignStrategy === "on") {
      // checkCampaignBudget();
    }
  }, [dailyBudget, campaignStrategy, viewCampaign.adsets]);

  /* const filterApps = apps.filter((app: AppConfig) => {
    const isManageWorkspace = app?.manageWorkspaces?.some((code: string) => {
      return code === workspaceCode;
    });
    return isManageWorkspace;
  });
  const filterPages = pages.filter((page: PageConfig) => {
    const isManageWorkspace = page?.manageWorkspaces?.some((code: string) => {
      return code === workspaceCode;
    });
    return isManageWorkspace;
  }); */

  const allowSaveCampaign = () => {
    let allow = true;
    let message = "";

    if (campaignStrategy == "on") {
      if (limitBudgetCampaignInput < dailyBudget) {
        message = `Campaign budget must be less than ${formatCurrency(limitBudgetCampaignInput)}`;
        allow = false;
      } else if (dailyBudget < viewCampaign.adsets.length * 100) {
        allow = false;
        message = `Campaign budget must be at least ${formatCurrency(viewCampaign.adsets.length * 100)}`;
      } else if (dailyBudget < 100) {
        allow = false;
        message = `Campaign budget must be at least ${formatCurrency(100)}`;
      }
    } else {
      const adsetBudgetMin = viewCampaign.adsets.length * 100;
      if (totalAdsetBudget < adsetBudgetMin) {
        allow = false;
        message = `Adset budget must be at least ${formatCurrency(adsetBudgetMin)}`;
      } else if (limitBudgetCampaignInput < totalAdsetBudget) {
        allow = false;
        message = `Adset budget must be less than ${formatCurrency(limitBudgetCampaignInput)}`;
      }
    }

    if (action == "edit" && !campaign.storeAppInfo) {
      allow = false;
      message = "App is required";
    }

    return { allow, message };
  }

  const handleOptimizationGoalChange = (currentValue: string) => {
    setOptimizationGoal(currentValue);
    updateViewCampaign(appSelected, countrySelected, pageSelected, gameSelected);

    if (appSelected && currentValue !== "APP_INSTALLS" && appSelected.haveEvent == 0) {
      setAppSelected(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* <DialogTrigger asChild>
        <Button variant="outline">
          <EditIcon
            className={cn((!campaign.storeAppInfo || !campaign.pageInfo) && "text-red-500")}
          />
        </Button>
      </DialogTrigger> */}
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Campaign</DialogTitle>
          <DialogDescription>
            {totalBudgetText}
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="campaign_name" className="text-right">
              Campaign Name
            </Label>
            {action === "create" ? (
              <Input
                disabled={action !== "create"}
                id="name"
                value={fullName}
                className="col-span-3"
                onChange={handleChangeName}
              />
            ) : (
              <>
                {/* <div className="col-span-3 flex items-center gap-2">
                {joinNameCampaign(nameObj, 1)}|{" "}
                <Input
                  id="appCode"
                  className="w-12 text-center"
                  defaultValue={appCode}
                  onChange={(e) => handleSetAppCode(e.target.value)}
                />{" "}
                |{joinNameCampaign(nameObj, 2)}
              </div> */}
                <div className="col-span-3 flex items-center gap-2">
                  {fullName}
                </div>
              </>
            )}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="note" className="text-right">
              Custom Name
            </Label>
            <Input
              id="note"
              defaultValue={note}
              className="col-span-2"
              onChange={(e) => setNote(e.target.value)}
            />
            <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
              <PopoverTrigger asChild>
                <Button
                  disabled={action == "edit"}
                  variant="outline"
                  role="combobox"
                  className="col-span-1 w-full justify-between"
                >
                  {countrySelected ? `${countrySelected?.name}` : "Select country..."}
                  <ChevronsUpDownIcon className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search country..." />
                  <CommandList>
                    <CommandEmpty>No country found.</CommandEmpty>
                    <CommandGroup>
                      {countries.map((country) => (
                        <CommandItem
                          key={country.code}
                          value={country.name}
                          onSelect={handleCountrySelect}
                        >
                          {country.name}
                          <CheckIcon
                            className={cn(
                              "ml-auto",
                              countrySelected?.code === country.code ? "opacity-100" : "opacity-0",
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
          {FeaturesConst.campaignAEO && (
            <OptimizationGoalSelect
              value={optimizationGoal}
              onChange={handleOptimizationGoalChange}
              disabled={action == "edit"}
            />
          )}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="game"
              className={cn("text-right", !gameSelected && "text-red-500")}
            >
              Game
            </Label>
            <Popover open={openGameSelect} onOpenChange={setOpenGameSelect}>
              <PopoverTrigger asChild>
                <Button
                  disabled={action == "edit"}
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {gameSelected ? `${gameSelected.appName} #${gameSelected.appNameID}` : "Select game..."}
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
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search game..." />
                  <CommandList>
                    <CommandEmpty>No game found.</CommandEmpty>
                    <CommandGroup>
                      {games.map((game) => (
                        <CommandItem
                          key={game.appNameID}
                          value={`${game.appName}-${game.appNameID}`}
                          onSelect={handleGameSelect}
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
              htmlFor="app"
              className={cn("text-right", !appSelected && "text-red-500")}
            >
              App
            </Label>
            <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
              <PopoverTrigger asChild>
                <Button
                  disabled={action == "edit"}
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

                  {/* {appSelected ? `${appSelected.platform} - ${appSelected.name}` : "Select app..."} */}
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
                      {apps.map((app) => (
                        <CommandItem
                          key={app.appCode}
                          value={`${app.name}-${app.appCode}`}
                          onSelect={handleAppSelect}
                          disabled={optimizationGoal !== "APP_INSTALLS" && app.haveEvent == 0}
                        >
                          <div className="flex items-center gap-2">
                            {app.platform === "iOS" ? (
                              <AppleIcon size={18} />
                            ) : app.platform === "Android" ? (
                              <GoogleIcon size={18} />
                            ) : null}
                            <span>{app.name}</span>
                          </div>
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
          {!campaign.storeAppInfo && campaign.promoted_object && campaign.promoted_object?.application_id && (
            <div className="grid grid-cols-4 items-center gap-4">
              <div className="text-sm text-red-500 col-span-3 col-start-2">
                App not found for Application ID: {campaign.promoted_object.application_id}
                <br />
                {truncateName(campaign.promoted_object.object_store_url, 65)}
              </div>
            </div>
          )}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="page"
              className={cn("text-right", !pageSelected && "text-red-500")}
            >
              Page
            </Label>
            <Popover open={openPageSelect} onOpenChange={setOpenPageSelect}>
              <PopoverTrigger asChild>
                <Button
                  disabled={action == "edit" && campaign.pageInfo}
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
                <Command>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search page..." />
                  <CommandList>
                    <CommandEmpty>No page found.</CommandEmpty>
                    <CommandGroup>
                      {pages.map((page) => (
                        <CommandItem
                          key={page.pageId}
                          value={page.name}
                          onSelect={handlePageSelect}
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
          {/* <Separator className="my-2" /> */}

          <div className="flex w-full flex-col items-center justify-center">
            <Card>
              <CardHeader>
                <CardTitle>Budget Strategy</CardTitle>
                <CardDescription>
                  {/* Note: Do not frequently change the Budget Strategy, as Facebook limits each change
                  within a 2-hour window. */}
                  {action == "edit" && (
                    <p className="text-sm text-gray-600">
                      Note: You cannot change Budget Strategy on UA-Booster
                    </p>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <RadioGroup
                  value={campaignStrategy}
                  onValueChange={handleOnOff}
                  className="space-y-4"
                >
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem disabled={action == "edit"} value="on" id="campaignBudgetOn" />
                    <div className="grid gap-1.5">
                      <Label htmlFor="campaignBudgetOn" className="font-semibold">
                        Campaign Budget
                      </Label>
                      {/* <p className="text-sm text-gray-600">
                        Automatically distribute your budget to the best opportunities across your
                        campaign. Also known as Advantage campaign budget.
                      </p> */}
                      <div className="flex items-center gap-4">
                        <Label htmlFor="daily_budget">Daily Budget ($) </Label>
                        <Input
                          className="w-30"
                          type="number"
                          id="daily_budget"
                          defaultValue={
                            typeof viewCampaign?.daily_budget === "number" && !isNaN(viewCampaign.daily_budget)
                              ? viewCampaign.daily_budget / 100
                              : ""
                          }
                          onChange={(e) => handleChangeCampaignBudget(e)}
                          disabled={campaignStrategy === "off"}
                        // min={viewCampaign.adsets.length}
                        />

                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <RadioGroupItem
                      value="off"
                      id="campaignBudgetOff"
                      disabled={action == "edit"}
                    />
                    <div className="grid w-full gap-1.5">
                      <Label htmlFor="campaignBudgetOff" className="font-semibold">
                        Ad set budget{" "}
                        {totalAdsetBudget > 0 && `(${formatCurrency(totalAdsetBudgetFormatted)} / day)`}
                      </Label>
                      <p className="text-sm text-gray-600">
                        Set different bid strategies or budget schedules for each ad set.
                      </p>

                      {viewCampaign.adsets.length > 0 && <Dialog open={openAdsetsBudget} onOpenChange={setOpenAdsetsBudget}>
                        <DialogTrigger asChild>
                          <Button
                            className="w-fit"
                            variant="outline"
                            size={"sm"}
                            disabled={campaignStrategy == "on"}
                          >
                            Edit ad sets budget
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                          <DialogHeader>
                            <DialogTitle>Ad sets budget</DialogTitle>
                            <DialogDescription>
                              Turning off Advantage campaign budget distributes the unspent budget
                              into each ad set. Once you turn off Advantage campaign budget,
                              you&apos;ll need to wait at least <b>2 hours</b> until turning it on
                              again.
                            </DialogDescription>
                          </DialogHeader>
                          <div>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Ad set</TableHead>
                                  <TableHead className="w-[120px] text-right">
                                    Daily budget ($)
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {viewCampaign.adsets.map((adset: any, indx: number) => (
                                  <TableRow key={indx}>
                                    <TableCell className="font-medium">{adset.name}</TableCell>
                                    <TableCell className="text-right">
                                      <Input
                                        className="text-right"
                                        type="number"
                                        value={
                                          adset.daily_budget != null ? adset.daily_budget / 100 : 0 // Cents to USD
                                        }
                                        onChange={(e) => handleChangeAdsetDailyBudget(e, indx)}
                                        disabled={campaignStrategy === "on"}
                                        min={1}
                                      />
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                          <DialogFooter>
                            <DialogClose asChild>
                              <Button type="button" variant="secondary">
                                Close
                              </Button>
                            </DialogClose>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>}
                    </div>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </div>
        </div>
        <DialogFooter className="items-center">
          <span className="text-sm text-red-500">{allowSaveCampaign().message}</span>
          <Button disabled={!allowSaveCampaign().allow} onClick={handleUpdate}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
