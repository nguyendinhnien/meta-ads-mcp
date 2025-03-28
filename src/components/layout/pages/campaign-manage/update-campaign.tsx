import { use, useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, PageConfig } from "@/lib/types";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditIcon } from "lucide-react";

export const ButtonUpdateCampaign = ({
  indx,
  campaign,
  handleUpdateCampaign,
  apps,
  pages,
  countries,
  action,
}: {
  indx: number;
  campaign: any;
  handleUpdateCampaign: (indx: number, campaign: any) => void;
  apps: AppConfig[];
  pages: PageConfig[];
  countries: CountryConfig[];
  action: "copy" | "create" | "edit";
}) => {
  const [viewCampaign, setViewCampaign] = useState(campaign);

  const nameObj = { ...campaign.nameObj };

  const [open, setOpen] = useState(false);
  const [allowSave, setAllowSave] = useState(true);
  const [note, setNote] = useState(campaign?.nameObj?.note ?? "");
  const [appCode, setAppCode] = useState(campaign?.nameObj?.appCode ?? "");
  const [fullName, setFullName] = useState(joinNameCampaign(nameObj, 0));

  console.log(campaign.name);
  console.log(nameObj);
  console.log(joinNameCampaign(nameObj, 0));

  // delete nameObj.note;
  // delete nameObj.appCode;

  const [appSelected, setAppSelected] = useState(campaign?.storeAppInfo ?? null);
  const [pageSelected, setPageSelected] = useState(campaign?.pageInfo ?? null);
  const [countrySelected, setCountrySelected] = useState(campaign?.country ?? {});
  const handleUpdate = () => {
    const viewCampaign = updateViewCampaign(appSelected, countrySelected, pageSelected);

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
  const [openPageSelect, setOpenPageSelect] = useState(false);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);

  const handleAppSelect = (currentValue: string) => {
    const app = apps.find((app) => app.name === currentValue);
    setAppSelected(app);
    setOpenAppSelect(false);

    updateViewCampaign(app, countrySelected, pageSelected);
  };
  const handlePageSelect = (currentValue: string) => {
    const page = pages.find((page) => page.name === currentValue);
    setPageSelected(page);
    setOpenPageSelect(false);

    updateViewCampaign(appSelected, countrySelected, page);
  };

  const updateViewCampaign = (appSelected: any, countrySelected: any, pageSelected: any) => {
    const nameParts = fullName.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const nameObj = {
      ...nameFormatted,
      ...(countrySelected && { country: countrySelected?.code.toUpperCase() }),
      ...(appSelected && { platform: appSelected?.platform == "iOS" ? "IOS" : "AND" }),
      note: note,
      appCode: appCode,
    };
    console.log(nameObj);
    const newCampaign = {
      ...viewCampaign,
      ...(appSelected && { storeAppInfo: appSelected ?? null }),
      ...(pageSelected && { pageInfo: pageSelected ?? null }),
      ...(countrySelected != "none" && { country: countrySelected ?? null }),
      nameObj,
      name: joinNameCampaign(nameObj, 0),
      zps_action: action === "edit" ? "update_campaign" : "create_campaign",
    };

    setViewCampaign(newCampaign);

    return newCampaign;
  };

  const handleCountrySelect = (currentValue: string) => {
    const country = countries.find((country) => country.name === currentValue);
    setCountrySelected(country);
    setOpenCountrySelect(false);

    updateViewCampaign(appSelected, country, pageSelected);
  };

  const handleChangeName = (e: any) => {
    const n = e.target.value;
    const nameParts = n.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);
    if (nameFormatted.country == "") {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }
  };

  const handleClose = (action: boolean) => {
    setOpen(action);
    if (!action) {
      setAllowSave(true);
    }
  };

  useEffect(() => {
    if (appCode === "" || note === "") {
      setAllowSave(false);
    } else {
      setAllowSave(true);
    }
  }, [appCode, note]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <EditIcon
            className={cn((!campaign.storeAppInfo || !campaign.pageInfo) && "text-red-500")}
          />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Campaign</DialogTitle>
          <DialogDescription>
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
                defaultValue={fullName}
                className="col-span-3"
                onKeyUp={handleChangeName}
              />
            ) : (
              <div className="col-span-3 flex items-center gap-2">
                {joinNameCampaign(nameObj, 1)}|{" "}
                <Input
                  id="appCode"
                  className="w-12 text-center"
                  defaultValue={appCode}
                  onChange={(e) => setAppCode(e.target.value)}
                />{" "}
                |{joinNameCampaign(nameObj, 2)}
              </div>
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
                  {countrySelected ? `${countrySelected.name}` : "Select country..."}
                  <ChevronsUpDown className="opacity-50" />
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
                          <Check
                            className={cn(
                              "ml-auto",
                              countrySelected.code === country.code ? "opacity-100" : "opacity-0",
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
              className={cn("text-right", !campaign.storeAppInfo && "text-red-500")}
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
              className={cn("text-right", !campaign.pageInfo && "text-red-500")}
            >
              Page
            </Label>
            <Popover open={openPageSelect} onOpenChange={setOpenPageSelect}>
              <PopoverTrigger asChild>
                <Button
                  disabled={action == "edit"}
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
