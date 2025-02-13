import { useState } from "react";

import { EditIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AppConfig, CountryConfig } from "@/lib/types";
import { Check, ChevronsUpDown } from "lucide-react";

export const ButtonUpdateCampaign = ({
  indx,
  campaign,
  handleUpdateCampaign,
  apps,
  countries,
}: {
  indx: number;
  campaign: any;
  handleUpdateCampaign: (indx: number,campaign: any) => void;
  apps: AppConfig[];
  countries: CountryConfig[];
}) => {
  const [open, setOpen] = useState(false);
  const [viewCampaign, setViewCampaign] = useState(campaign);
  const [note, setNote] = useState(campaign.nameObj.note);
  const [applicationId, setApplicationId] = useState(
    campaign.storeAppInfo?.applicationId || "none"
  );
  const [appSelected, setAppSelected] = useState(
    campaign?.storeAppInfo ?? {}
  );
  const [countrySelected, setCountrySelected] = useState(
    campaign?.country ?? {}
  );

  const handleUpdate = () => {

    const viewCampaign = updateViewCampaign(appSelected, countrySelected);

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

  const nameObj = viewCampaign.nameObj;
  delete nameObj.note;

  const [openAppSelect, setOpenAppSelect] = useState(false);
  const [openCountrySelect, setOpenCountrySelect] = useState(false);

  const handleAppSelect = (currentValue: string) => {
    const app = apps.find((app) => app.name === currentValue);
    setAppSelected(app);
    setOpenAppSelect(false);

    updateViewCampaign(app, countrySelected);
  }

  const updateViewCampaign = (appSelected:any, countrySelected:any) => {
    const nameObj = {
      ...viewCampaign.nameObj,
      ...(countrySelected && { country: countrySelected?.code.toUpperCase() }),
      ...(appSelected && { platform: appSelected?.platform == "iOS" ? "IOS" : "AND" }),
      note: note,
    };
    const newCampaign = {
      ...viewCampaign,
      ...(appSelected && { storeAppInfo: appSelected ?? {} }),
      ...(countrySelected != "none" && { country: countrySelected ?? {} }),
      nameObj,
      name: Object.values(nameObj).join("|"),
    };
    setViewCampaign(newCampaign);

    return newCampaign;
  }

  const handleCountrySelect = (currentValue: string) => {
    const country = countries.find((country) => country.name === currentValue);
    setCountrySelected(country);
    setOpenCountrySelect(false);

    updateViewCampaign(appSelected, country);

  }


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <EditIcon />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[625px] max-w-[425px]" onInteractOutside={(e) => {
          // e.preventDefault();
        }}>
        <DialogHeader>
          <DialogTitle>Edit Campaign</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="campaign_name" className="text-right">
              Campaign Name
            </Label>
            <div className="col-span-3">{Object.values(nameObj).join("|")}</div>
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
                  variant="outline"
                  role="combobox"
                  className="w-100 justify-between col-span-1"
                >
                  {countrySelected
                    ? `${countrySelected.name}`
                    : "Select country..."}
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent onOpenAutoFocus={(e) => e.preventDefault()} className="p-0" style={{ pointerEvents: "auto" }}>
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
                              countrySelected.code === country.code
                                ? "opacity-100"
                                : "opacity-0"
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
            <Label htmlFor="app" className="text-right">
              App
            </Label>
            <Popover open={openAppSelect} onOpenChange={setOpenAppSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="w-100 justify-between col-span-3"
                >
                  {appSelected
                    ? `${appSelected.platform} - ${appSelected.name}`
                    : "Select app..."}
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent onOpenAutoFocus={(e) => e.preventDefault()} className="p-0" style={{ pointerEvents: "auto" }}>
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
                              appSelected.applicationId === app.applicationId
                                ? "opacity-100"
                                : "opacity-0"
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
          <Button onClick={handleUpdate}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
