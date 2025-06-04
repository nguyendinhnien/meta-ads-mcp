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
import { Separator } from "@/components/ui/separator";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, GGCampaignConfig, PageConfig } from "@/lib/types";
import { Check, CheckIcon, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { stat } from "fs";

export const PopupCreateCampaign = ({
  open,
  action,
  setOpen,
  refreshCampaignList,
  currentCampaign,
}: {
  open: boolean,
  action: string,
  setOpen: (open: boolean) => void;
  refreshCampaignList: () => void;
  currentCampaign: GGCampaignConfig;
}) => {

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    createGGCampaign,
    updateGGCampaign,
  } = useApiGGCampaign();

  const CAMPAIGN_STATUS = {
    ENABLED: "ENABLED", // 2,
    PAUSED: "PAUSED", // 3,
  }
  const LOCATIONS = [
    { label: "Hanoi", value: "9073458" },
    { label: "Ho Chi Minh", value: "1012821" },
  ];
  const LANGUAGES = [
    { label: "English", value: "1000" },
    { label: "Vietnamese", value: "1014" },
    { label: "Spanish", value: "1003" },
  ]


  const [fullCampaignName, setFullCampaignName] = useState("");
  const [packageName, setPackageName] = useState("");
  const [dailyBudget, setDailyBudget] = useState(0);
  const [targetCPA, setTargetCPA] = useState(0);
  const [allowSave, setAllowSave] = useState(true);
  const [status, setStatus] = useState(CAMPAIGN_STATUS.PAUSED);
  const [locationPositives, setLocationPositives] = useState<string[]>([]);
  const [locationNegatives, setLocationNegatives] = useState<string[]>([]);
  const [languagePositives, setLanguagePositives] = useState<string[]>([]);
  const [languageNegatives, setLanguageNegatives] = useState<string[]>([]);

  const updateAllowSave = () => {
    const dataValid = dailyBudget > 0 && fullCampaignName != "" && packageName != "" && targetCPA > 0 && status != "" &&
      (locationPositives.length > 0 || locationNegatives.length > 0) && (languagePositives.length > 0 || languageNegatives.length > 0);
    if (currentCampaign == undefined) {
      setAllowSave(dataValid);
    }
    else {
      const hasChange = dailyBudget != currentCampaign.dailyBudget || fullCampaignName != currentCampaign.campaignName
        || targetCPA != currentCampaign.targetCPA || packageName != currentCampaign.appId || status != currentCampaign.status
        || locationPositives != currentCampaign.locations.positives || locationNegatives != currentCampaign.locations.negatives;
      setAllowSave(dataValid && hasChange);
    }
  };

  const handleChangeTargetCPA = (e: any) => {
    setTargetCPA(e.target.value > 0 ? e.target.value : 0);
  };

  const handleChangeDailyBudget = (e: any) => {
    setDailyBudget(e.target.value > 0 ? e.target.value : 0);
  };

  const handleChangePackageName = (e: any) => {
    const pkgName = e.target.value;
    setPackageName(pkgName);
  };

  const handleChangeLocationPositives = (selected: string[]) => {
    setLocationPositives(selected);
    setLocationNegatives(locationNegatives.filter(loc => !selected.includes(loc)));
  };
  const handleChangeLocationNegatives = (selected: string[]) => {
    setLocationNegatives(selected);
    setLocationPositives(locationPositives.filter(loc => !selected.includes(loc)));
  };
  const handleChangeLanguagePositives = (selected: string[]) => {
    setLanguagePositives(selected);
    setLanguageNegatives(languageNegatives.filter(lang => !selected.includes(lang)));
  };
  const handleChangeLanguageNegatives = (selected: string[]) => {
    setLanguageNegatives(selected);
    setLanguagePositives(languagePositives.filter(lang => !selected.includes(lang)));
  };

  const handleChangeName = (e: any) => {
    const n = e.target.value;
    setFullCampaignName(n);
    // const nameParts = n.split("|") ?? [];
    // const nameFormatted = formatNameCampaign(nameParts);
    // if (nameFormatted.country == "") {
    //   setAllowSave(false);
    // } else {
    //   setAllowSave(true);
    // }
    // setAllowSave(true);
  };

  const handleUpdate = () => {
    const createCampaign = async () => {
      const responseData = await createGGCampaign({
        fullCampaignName,
        packageName,
        dailyBudget,
        targetCPA,
        // status,
        locations: {
          positives: locationPositives,
          negatives: locationNegatives,
        },
        languages: {
          positives: languagePositives,
          negatives: languageNegatives,
        },
      });

      // console.log(responseData);
      setOpen(false);
      refreshCampaignList();
    };

    const updateCampaign = async () => {
      const responseData = await updateGGCampaign({
        resourceName: currentCampaign.id,
        fullCampaignName,
        packageName,
        dailyBudget,
        targetCPA,
        status,
        locations: {
          positives: locationPositives,
          negatives: locationNegatives,
        },
        languages: {
          positives: languagePositives,
          negatives: languageNegatives,
        },
      });

      // console.log(responseData);
      setOpen(false);
      refreshCampaignList();
    };
    if (action == "create") {
      createCampaign();
    }
    else {
      updateCampaign();
    }
  };

  useEffect(() => {
    updateAllowSave();
  }, [dailyBudget, packageName, fullCampaignName, targetCPA, status, locationPositives, locationNegatives, languagePositives, languageNegatives]);

  useEffect(() => {
    setDailyBudget(currentCampaign?.dailyBudget ?? 0);
    setTargetCPA(currentCampaign?.targetCPA ?? 0);
    setFullCampaignName(currentCampaign?.campaignName ?? "");
    setPackageName(currentCampaign?.appId ?? "");
    setStatus(currentCampaign?.status ?? CAMPAIGN_STATUS.PAUSED);
    setLocationPositives([...currentCampaign?.locations?.positives ?? []]);
    setLocationNegatives([...currentCampaign?.locations?.negatives ?? []]);
    setLanguagePositives([...currentCampaign?.languages?.positives ?? []]);
    setLanguageNegatives([...currentCampaign?.languages?.negatives ?? []]);
    console.log(currentCampaign);
  }, [currentCampaign])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Campaign</DialogTitle>
          <DialogDescription>
            {/* {totalBudgetText} */}
            {action == "create" ? "Create new Google Ads campaign here." : currentCampaign.campaignName}
          </DialogDescription>
        </DialogHeader>
        <Separator className="my-2" />
        <DialogTitle>General</DialogTitle>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="campaign_name" className="text-left">
              Campaign Name
            </Label>
            <Input
              // disabled={action !== "create"}
              id="name"
              value={fullCampaignName}
              className="col-span-3"
              onChange={handleChangeName}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="app_id" className="text-left">
              App ID
            </Label>
            <Input
              disabled={action !== "create"}
              id="app_id"
              value={packageName}
              className="col-span-3"
              onChange={handleChangePackageName}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="daily_budget" className="text-left">
              Daily budget
            </Label>
            <Input
              id="daily_budget"
              type="number"
              value={dailyBudget}
              className="col-span-3"
              onChange={handleChangeDailyBudget}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="target_cpa" className="text-left">
              Target CPA
            </Label>
            <Input
              id="target_cpa"
              type="number"
              value={targetCPA}
              className="col-span-3"
              onChange={handleChangeTargetCPA}
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="status" className="text-left">
              Status
            </Label>
            <Select value={status} onValueChange={setStatus} name="status">
              <SelectTrigger id="status" className="col-span-3" disabled={action === "create"}>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PAUSED">Paused</SelectItem>
                <SelectItem value="ENABLED">Enabled</SelectItem>
                <SelectItem value="REMOVED" disabled>Removed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Separator className="my-2" />
        <DialogTitle>Languages and Locations</DialogTitle>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="locations" className="text-left">
              Locations
            </Label>
            <MultiSelect
              options={LOCATIONS}
              values={locationPositives}
              onChange={handleChangeLocationPositives}
              placeholder="Select locations"
              className="col-span-3"
              renderValue={selected =>
                selected.length ?
                  LOCATIONS.filter(status => selected.includes(status.value))
                    .map(status => status.label)
                    .join(", ") : "Select locations"
              }
              dropdownClassName="max-h-60 overflow-y-auto"
              optionRender={({ option, checked }) => (
                <div className="flex items-center gap-2">
                  <span className="flex-1">{option.label}</span>
                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                </div>
              )}
              searchPlaceholder="Search statuses..."
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="except_locations" className="text-left">
              Exclude locations
            </Label>
            <MultiSelect
              options={LOCATIONS}
              values={locationNegatives}
              onChange={handleChangeLocationNegatives}
              placeholder="Select locations"
              className="col-span-3"
              renderValue={selected =>
                selected.length ?
                  LOCATIONS.filter(status => selected.includes(status.value))
                    .map(status => status.label)
                    .join(", ") : "Select locations"
              }
              dropdownClassName="max-h-60 overflow-y-auto"
              optionRender={({ option, checked }) => (
                <div className="flex items-center gap-2">
                  <span className="flex-1">{option.label}</span>
                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                </div>
              )}
              searchPlaceholder="Search statuses..."
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="languages" className="text-left">
              Languages
            </Label>
            <MultiSelect
              options={LANGUAGES}
              values={languagePositives}
              onChange={handleChangeLanguagePositives}
              placeholder="Select languages"
              className="col-span-3"
              renderValue={selected =>
                selected.length ?
                  LANGUAGES.filter(status => selected.includes(status.value))
                    .map(status => status.label)
                    .join(", ") : "Select languages"
              }
              dropdownClassName="max-h-60 overflow-y-auto"
              optionRender={({ option, checked }) => (
                <div className="flex items-center gap-2">
                  <span className="flex-1">{option.label}</span>
                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                </div>
              )}
              searchPlaceholder="Search statuses..."
            />
          </div>
          {/* <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="except_languages" className="text-left">
              Exclude languages
            </Label>
            <MultiSelect
              options={LANGUAGES}
              values={languageNegatives}
              onChange={handleChangeLanguageNegatives}
              placeholder="Select languages"
              className="col-span-3"
              renderValue={selected =>
                selected.length ?
                  LANGUAGES.filter(status => selected.includes(status.value))
                    .map(status => status.label)
                    .join(", ") : "Select languages"
              }
              dropdownClassName="max-h-60 overflow-y-auto"
              optionRender={({ option, checked }) => (
                <div className="flex items-center gap-2">
                  <span className="flex-1">{option.label}</span>
                  {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                </div>
              )}
              searchPlaceholder="Search statuses..."
            />
          </div> */}
        </div>
        {/* <div className="flex w-full flex-col items-center justify-center">
            <Card>
              <CardHeader>
                <CardTitle>Budget Strategy</CardTitle>
                <CardDescription>
                  {action == "edit" && (
                    <p className="text-sm text-gray-600">
                      Note: You cannot change Budget Strategy on UA-Booster, because Facebook limits
                      each change within a 2-hour window. You could update in Facebook Ads Manager.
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
                    <RadioGroupItem value="on" id="campaignBudgetOn" disabled={action == "edit"} />
                    <div className="grid gap-1.5">
                      <Label htmlFor="campaignBudgetOn" className="font-semibold">
                        Campaign Budget
                      </Label>
                      <p className="text-sm text-gray-600">
                        Automatically distribute your budget to the best opportunities across your
                        campaign. Also known as Advantage campaign budget.
                      </p>
                      <div className="flex items-center gap-4">
                        <Label htmlFor="daily_budget">Daily Budget ($) </Label>
                        <Input
                          className="w-30"
                          type="number"
                          id="daily_budget"
                          value={
                            typeof viewCampaign?.daily_budget === "number" && !isNaN(viewCampaign.daily_budget)
                              ? viewCampaign.daily_budget / 100
                              : ""
                          }
                          onChange={(e) => handleChangeCampaignBudget(e)}
                          disabled={campaignStrategy === "off"}
                          min={viewCampaign.adsets.length}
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

                      <Dialog open={openAdsetsBudget} onOpenChange={setOpenAdsetsBudget}>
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
                      </Dialog>
                    </div>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          </div> */}
        <DialogFooter>
          <Button disabled={!allowSave} onClick={handleUpdate}>
            {action == "create" ? "Create campaign" : "Update campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
