import { use, useEffect, useState } from "react";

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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig } from "@/lib/types";
import { Check, ChevronsUpDown, EditIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";


export const ButtonUpdateCampaign = ({
  open,
  setOpen,
  apps,
  pages,
  countries,
  games,
  dataConfig,
  setDataConfig,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  apps: AppConfig[];
  pages: PageConfig[];
  countries: CountryConfig[];
  games: GameConfig[];
  dataConfig: any;
  setDataConfig: (dataConfig: any) => void;
}) => {

  const nameObj = {};

  const [allowSave, setAllowSave] = useState(true);
  const [note, setNote] = useState("");
  const [appCode, setAppCode] = useState("");
  const [fullName, setFullName] = useState("");
  // joinNameCampaign(nameObj, 3)

  const [gameSelected, setGameSelected] = useState(dataConfig?.gameInfo ?? null);
  const [appSelected, setAppSelected] = useState(dataConfig?.storeAppInfo ?? null);
  const [pageSelected, setPageSelected] = useState(dataConfig?.pageInfo ?? null);
  const [countrySelected, setCountrySelected] = useState(dataConfig?.country ?? null);
  const [countriesSelected, setCountriesSelected] = useState<any[]>([]);
  const handleUpdate = () => {
    // const dataConfig = updateDataConfig(appSelected, countrySelected, pageSelected);

    // handleUpdateCampaign(indx, dataConfig);
    setOpen(false);
  };

  const [openGameSelect, setOpenGameSelect] = useState(false);
  const [openAppSelect, setOpenAppSelect] = useState(false);
  const [openPageSelect, setOpenPageSelect] = useState(false);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);

  const handleAppSelect = (currentValue: string) => {
    const app = apps.find((app) => app.name === currentValue);
    setAppSelected(app);
    setOpenAppSelect(false);

    updateDataConfig(app, countrySelected, pageSelected, gameSelected);
  };
  const handleGameSelect = (currentValue: string) => {
    const game = games.find((game) => game.appNameID === currentValue);
    setGameSelected(game);
    setOpenGameSelect(false);

    updateDataConfig(appSelected, countrySelected, pageSelected, game);
  };
  const handlePageSelect = (currentValue: string) => {
    const page = pages.find((page) => page.name === currentValue);
    setPageSelected(page);
    setOpenPageSelect(false);

    updateDataConfig(appSelected, countrySelected, page, gameSelected);
  };

  const updateDataConfig = (appSelected: any, countrySelected: any, pageSelected: any, gameSelected: any) => {
    const nameParts = fullName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const nameObj = {
      ...nameFormatted,
      ...(countrySelected && { country: countrySelected?.code.toUpperCase() }),
      ...(appSelected && { platform: appSelected?.platform == "iOS" ? "IOS" : "AND" }),
      ...(gameSelected && { appCode: gameSelected?.appNameID }),
      note: note,
    };

    const newCampaign = {
      ...dataConfig,
      ...(appSelected && { storeAppInfo: appSelected ?? null }),
      ...(appSelected && {
        promoted_object: {
          application_id: appSelected.applicationId,
          object_store_url: appSelected.storeUrl,
        }
      }),
      ...(pageSelected && { pageInfo: pageSelected ?? null }),
      ...(gameSelected && { gameInfo: gameSelected ?? null }),
      ...(countrySelected != "none" && { country: countrySelected ?? null }),
      nameObj,
      name: joinNameCampaign(nameObj, 0),
    };

    setDataConfig(newCampaign);

    return newCampaign;
  };

  /* const handleCountrySelect = (currentValue: string) => {
    const country = countries.find((country) => country.name === currentValue);
    setCountrySelected(country);
    setOpenCountrySelect(false);

    updateDataConfig(appSelected, country, pageSelected, gameSelected);
  }; */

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

  const handleCountrySelect = (currentValue: string) => {
    const savedCountry = countries.find(
      (country: CountryConfig) =>
        country.name === currentValue,
    );
    if (savedCountry) {
      setCountriesSelected((current) => {
        if (
          current.some(
            (selectedItem: CountryConfig) =>
              selectedItem.code === savedCountry.code,
          )
        ) {
          return current.filter(
            (selectedItem: CountryConfig) =>
              selectedItem.code !== savedCountry.code,
          );
        }
        return [...current, savedCountry];
      });
    }
  };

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
        onInteractOutside={() => {
          // e.preventDefault();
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
            <Label htmlFor="campaign_name" className="text-right">
              Temporary Name
            </Label>
            <Input
              id="name"
              defaultValue={fullName}
              className="col-span-3"
              onKeyUp={handleChangeName}
            />
          </div>
          {/* <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="note" className="text-right">
              Custom Name
            </Label>
            <Input
              id="note"
              defaultValue={note}
              className="col-span-2"
              onChange={(e) => setNote(e.target.value)}
            />

          </div> */}
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              htmlFor="game"
              className={cn("text-right", !dataConfig.country && "text-red-500")}
            >
              Country
            </Label>
            {/* <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-1 w-full justify-between"
                >
                  {countrySelected ? `${countrySelected.name}` : "Country..."}
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="p-0"
                style={{ pointerEvents: "auto" }}
              >
                <Command>
                  <CommandInput style={{ pointerEvents: "auto" }} placeholder="Country..." />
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
                          <Check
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
            </Popover> */}
            <Popover open={openCountrySelect} onOpenChange={setOpenCountrySelect}>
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
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-[500px] p-0"
              >
                <Command>
                  <CommandInput placeholder="Search country..." />
                  <CommandList>
                    <CommandEmpty>No country found.</CommandEmpty>

                    <CommandGroup>
                      {countries.map((country: CountryConfig) => (
                        <CommandItem
                          key={country.code}
                          value={country.name}
                          onSelect={handleCountrySelect}
                        >
                          <div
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
                          </div>{" "}
                          {country.name}
                          {/* <Check
                                className={cn(
                                  "ml-auto",
                                  countriesSelected?.code === country.code
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              /> */}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <div></div>
            <div className="w-full col-span-3 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto">
              {countriesSelected.length > 0 && (
                <>
                  {countriesSelected.map((item) => (
                    <Badge key={item.code} variant="secondary">
                      {item.name.length > 20
                        ? `${item.name.slice(0, 10)}...${item.name.slice(-10)}`
                        : item.name}
                      <button
                        className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                      // onClick={() => removeSavedCampaign(item)}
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
              htmlFor="game"
              className={cn("text-right", !dataConfig.gameInfo && "text-red-500")}
            >
              Game
            </Label>
            <Popover open={openGameSelect} onOpenChange={setOpenGameSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {gameSelected ? `${gameSelected.appNameID} - ${gameSelected.appName}` : "Select game..."}
                  <ChevronsUpDown className="opacity-50" />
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
                      {games.map((game) => (
                        <CommandItem
                          key={game.appNameID}
                          value={game.appName}
                          onSelect={handleGameSelect}
                        >
                          {game.appNameID} - {game.appName}
                          <Check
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
              className={cn("text-right", !dataConfig.storeAppInfo && "text-red-500")}
            >
              App
            </Label>
            <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {appSelected ? `${appSelected.platform} - ${appSelected.name}` : "Select app..."}
                  <ChevronsUpDown className="opacity-50" />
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
                    <CommandEmpty>No app found.</CommandEmpty>
                    <CommandGroup>
                      {apps.map((app) => (
                        <CommandItem
                          key={app.applicationId}
                          value={app.name}
                          onSelect={handleAppSelect}
                        >
                          {app.platform} - {app.name}
                          <Check
                            className={cn(
                              "ml-auto",
                              appSelected?.applicationId === app.applicationId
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
              className={cn("text-right", !dataConfig.pageInfo && "text-red-500")}
            >
              Page
            </Label>
            <Popover open={openPageSelect} onOpenChange={setOpenPageSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="col-span-3 w-full justify-between"
                >
                  {pageSelected ? `${pageSelected.name}` : "Select page..."}
                  <ChevronsUpDown className="opacity-50" />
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
                    <CommandEmpty>No page found.</CommandEmpty>
                    <CommandGroup>
                      {pages.map((page) => (
                        <CommandItem
                          key={page.pageId}
                          value={page.name}
                          onSelect={handlePageSelect}
                        >
                          {page.name}
                          <Check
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
          <Button disabled={!allowSave} onClick={handleUpdate}>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
