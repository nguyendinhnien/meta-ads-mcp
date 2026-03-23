import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  CopyIcon,
  EditIcon,
  TrashIcon,
  PlusIcon,
  LayoutGridIcon,
  MoreHorizontalIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Ad } from "@/components/layout/pages/campaign-manage/ad";
import { ButtonTargetingAdset } from "./targeting-adset";
import { Separator } from "@/components/ui/separator";
import { DialogSaveAsAdset } from "./save-as-adset";
import { ButtonUpdateAdset } from "./update-adset";
import { cn, formatCurrency, validSavedAudiences } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ActionStatus } from "./action-status";
import { useState } from "react";

import { useEffectOnce } from "@/lib/hooks/use-general";
import { CampaignConfig, CountryConfig } from "@/lib/types";
import { Switch } from "@/components/ui/switch";
import { FeaturesConst } from "@/constants/build-config";
import OptimizationGoal from "@/components/custom/optimization-goal";
import { ObjectiveBadge } from "@/components/custom/objective-badge";

export const Adset = ({
  indx,
  indx2,
  adset,
  campaign,
  fbAudiences,
  fbSavedAudiences,
  handleUpdateAdset,
  handleCopyAdset,
  handleCopyAdsetCampaigns,
  handleRemoveAdset,
  animationFadeOutAsset,
  handleOpenBrowser,
  handleRemoveAdMain,
  handleUpdateAdMain,
  action,
  workspaceCode,
  adAccountId,
  budgetType,
  limitBudgetAdsetInput,
}: {
  indx: number;
  indx2: number;
  adset: any;
  campaign: any;
  fbAudiences: any[];
  fbSavedAudiences: any[];
  handleUpdateAdset: (indx: number, indx2: number, adset: any) => void;
  handleCopyAdset: (indx: number, adset: any, numberOfCopies: number) => void;
  handleCopyAdsetCampaigns: (adset: any, numberOfCopies: number, campaigns: any[]) => void;
  handleRemoveAdset: (indx: number, indx2: number) => void;
  animationFadeOutAsset: string;
  handleOpenBrowser: (indx: number, indx2: number, open: boolean) => void;
  handleRemoveAdMain: (indx: number, indx2: number, indx3: number) => void;
  handleUpdateAdMain: (indx: number, indx2: number, indx3: number, ad: any) => void;
  action: "copy" | "create" | "edit";
  workspaceCode: string;
  adAccountId: string;
  budgetType: "campaign" | "adset";
  limitBudgetAdsetInput: number;
}) => {
  const [openSavedAudienceSelect, setOpenSavedAudienceSelect] = useState(false);
  const [openDialogSaveAs, setOpenDialogSaveAs] = useState(false);
  const [openDialogEdit, setOpenDialogEdit] = useState(false);
  // const [adsetSelect] = useState(adset);
  const adsetSelect = adset;

  const [savedAudienceSelected, setSavedAudienceSelected] = useState<any>(null);

  const handleSavedAudienceSelect = (currentValue: string) => {
    const savedAudience = fbSavedAudiences.find((audience: any) => audience.name === currentValue);
    setSavedAudienceSelected(savedAudience ?? null);
    setOpenSavedAudienceSelect(false);

    if (savedAudience) {
      const newAdset = {
        ...adsetSelect,
        targeting: savedAudience.targeting,
        saved_audience: savedAudience,
      };

      handleUpdateAdset(indx, indx2, newAdset);
    }
  };
  const handleChangeAdsetStatus = (active: boolean) => {
    const newAdset = {
      ...adsetSelect,
      status: active ? "ACTIVE" : "PAUSED",
    };
    handleUpdateAdset(indx, indx2, newAdset);
  };
  /* const handleChangeAdsetStatus = (currentValue: string) => {
    const savedAudience = fbSavedAudiences.find((audience: any) => audience.name === currentValue);
    setSavedAudienceSelected(savedAudience ?? null);
    setOpenSavedAudienceSelect(false);

    if (savedAudience) {
      const newAdset = {
        ...adsetSelect,
        targeting: savedAudience.targeting,
        saved_audience: savedAudience,
      };

      handleUpdateAdset(indx, indx2, newAdset);
    }
  }; */

  const handleData = (dataUpdate: any) => {
    handleUpdateAdset(indx, indx2, dataUpdate);
  };

  const handleCopy = (selectedOption: string, numberOfCopies: number, selectedCampaigns: any[]) => {
    if (selectedOption === "original") {
      handleCopyAdset(indx, adsetSelect, numberOfCopies);
    } else {
      handleCopyAdsetCampaigns(adsetSelect, numberOfCopies, selectedCampaigns);
    }
  };
  const handleRemove = () => {
    handleRemoveAdset(indx, indx2);
  };
  const handleSaveAs = () => {
    // handleUpdateAdset(indx, indx2, dataUpdate);
  };

  useEffectOnce({
    callback: () => {
      if (savedAudienceSelected == null) {
        handleSavedAudienceSelect("");
      }
    },
  });
  const [open, setOpen] = useState(false);
  const targetingData = adset.targeting;

  const handleRemoveAd = (indx3: number) => {
    handleRemoveAdMain(indx, indx2, indx3);
  };
  const handleUpdateAd = (indx3: number, ad: any) => {
    handleUpdateAdMain(indx, indx2, indx3, ad);
  };

  const savedAudiencesSelected = savedAudienceSelected ? [savedAudienceSelected] : [];

  const dataConfig = {
    countries: [campaign.country] as CountryConfig[],
  };

  //
  const convertedValidSavedAudiences = fbSavedAudiences.map((audience) => {
    const { valid, message } = validSavedAudiences(audience, dataConfig);
    return { ...audience, valid, message };
  });

  // sort games by gamesSelected on top
  const sortedSavedAudiences = convertedValidSavedAudiences.sort((a, b) => {
    // First, prioritize selected audiences
    const aIsSelected = savedAudiencesSelected.some((item) => item.id === a.id);
    const bIsSelected = savedAudiencesSelected.some((item) => item.id === b.id);

    if (aIsSelected && !bIsSelected) {
      return -1;
    }
    if (bIsSelected && !aIsSelected) {
      return 1;
    }

    // Second, prioritize valid audiences
    if (a.valid && !b.valid) {
      return -1;
    }
    if (b.valid && !a.valid) {
      return 1;
    }

    // Then sort by name alphabetically
    return a.name.localeCompare(b.name);
  });

  return (
    <div
      className={cn(
        "mt-4 mb-4",
        animationFadeOutAsset === `${indx}-${indx2}`
          ? "animate-out fade-out zoom-out-95 duration-500"
          : "",
        adset.zps_action === "delete_adset"
          ? "animate-out pointer-events-none scale-95 opacity-50 duration-500"
          : "",
      )}
    >
      {/* <Separator className="mb-4" /> */}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGridIcon className="h-6 w-6" />
          <span className="flex items-center gap-2">
            {FeaturesConst.onOffAdset && (
              <Switch
                checked={adset.status === "ACTIVE"}
                onCheckedChange={(checked) => handleChangeAdsetStatus(checked)}
              />
            )}
            {FeaturesConst.campaignAEO && !campaign.optimization_goal && (
              <ObjectiveBadge value={adset.optimization_goal} />
            )}
            {adset.name} <ActionStatus zpsAction={adset.zps_action} />
          </span>
          {openDialogEdit && (
            <ButtonUpdateAdset
              limitBudgetAdsetInput={limitBudgetAdsetInput}
              openDialogEdit={openDialogEdit}
              setOpenDialogEdit={setOpenDialogEdit}
              adset={adsetSelect}
              handleData={handleData}
              action={action}
              budgetType={budgetType}
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          {adset.daily_budget > 0 && (
            <small className="text-gray-500">
              {/* Daily Budget:  */}
              {formatCurrency(adset.daily_budget)}
            </small>
          )}
          {/* <OptimizationGoal optimization_goal={adset.optimization_goal} /> */}
          {/* <Select defaultValue="brazil">
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Brazil" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="brazil">Brazil</SelectItem>
              <SelectItem value="singapore">Singapore</SelectItem>
            </SelectContent>
          </Select> */}

          <Popover open={openSavedAudienceSelect} onOpenChange={setOpenSavedAudienceSelect}>
            <PopoverTrigger asChild>
              <Button variant="outline" role="combobox" className="col-span-1">
                <div className="w-50 truncate">
                  {savedAudienceSelected
                    ? `${savedAudienceSelected.name}`
                    : "Change saved audience"}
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
                <CommandInput style={{ pointerEvents: "auto" }} placeholder="Search audience..." />
                <CommandList>
                  <CommandEmpty>No saved audience found.</CommandEmpty>

                  <CommandGroup>
                    <CommandItem value={""} onSelect={handleSavedAudienceSelect}>
                      Select no saved audience
                    </CommandItem>
                    {sortedSavedAudiences.map((audience: any) => (
                      <CommandItem
                        key={audience.id}
                        value={audience.name}
                        onSelect={handleSavedAudienceSelect}
                        disabled={audience.valid === false}
                        className="flex flex-col justify-start items-start gap-0"
                      >
                        <div className="flex w-full items-center">
                          {audience.name}
                          <CheckIcon
                            className={cn(
                              "ml-auto",
                              savedAudienceSelected?.id === audience.id
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          <span className="ml-2 flex items-center justify-end gap-1 flex-nowrap">
                            {audience.active ? (
                              <span className="text-green-500">Active</span>
                            ) : (
                              <span className="text-red-500">Inactive</span>
                            )}
                          </span>
                        </div>

                        {audience.valid === false && (
                          <div className="w-full">
                            <span className="text-red-500 text-xs italic ml-2 whitespace-nowrap">
                              {audience.message}
                            </span>
                          </div>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <DropdownMenu open={open} onOpenChange={setOpen}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-37.5">
              <DropdownMenuGroup>
                <DropdownMenuItem
                  disabled={!campaign.optimization_goal}
                  onClick={() => setOpenDialogEdit(true)}
                >
                  <EditIcon />
                  Edit
                </DropdownMenuItem>
                {/* {action == "edit" && ( */}
                <DropdownMenuItem onClick={() => setOpenDialogSaveAs(true)}>
                  <CopyIcon />
                  Duplicate...
                </DropdownMenuItem>
                {/* )} */}
                <Separator className="my-1" />
                <DropdownMenuItem
                  disabled={adset.id}
                  className="text-red-600"
                  onClick={handleRemove}
                >
                  <TrashIcon />
                  Remove
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* <Button variant="ghost" size="sm">
            <ChevronDown className="w-4 h-4" />
          </Button> */}
        </div>
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="ms-3 flex max-w-[500px] flex-wrap gap-2 pt-2">
          {adset.ads.map((ad: any, indx3: number) => (
            <Ad
              ad={ad}
              key={`ad-${indx3}`}
              indx3={indx3}
              handleRemoveAd={handleRemoveAd}
              handleUpdateAd={handleUpdateAd}
            />
          ))}
          {adset.ads.length == 0 && (
            <div className="flex items-center gap-2">
              <small className="text-red-500">No ads found.</small>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={() => handleOpenBrowser(indx, indx2, true)}>
            <PlusIcon />
          </Button>
        </div>
        <div className="relative mt-1 w-[295px] rounded border p-2">
          <div className="flex flex-col items-start">
            {targetingData?.custom_audiences && (
              <small className="text-gray-500">{targetingData?.custom_audiences[0].name}</small>
            )}
            {targetingData?.flexible_spec?.[0]?.interests && (
              <small className="text-gray-500">
                Interests:{" "}
                {targetingData.flexible_spec[0].interests
                  .map((interest: { name: string }) => interest.name)
                  .join(", ")}
              </small>
            )}
            <small className="text-gray-500">
              {targetingData?.age_min && (
                <span>Age: {`${targetingData?.age_min}-${targetingData?.age_max}`}. </span>
              )}
              Genders:{" "}
              {targetingData?.genders
                ?.map((gender: number) => {
                  switch (gender) {
                    case 1:
                      return "Male";
                    case 2:
                      return "Female";
                    case 0:
                      return "All";
                    default:
                      return "";
                  }
                })
                .join(", ") || "All"}
            </small>
          </div>
          <div className="dark:bg-white/10 bg-white/70 absolute top-0 right-0 z-10 rounded-full">
            <ButtonTargetingAdset adset={adset} />
          </div>
        </div>
      </div>
      <Separator className="mt-4" />
      {openDialogSaveAs && (
        <DialogSaveAsAdset
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
          campaign={campaign}
          adset={adset}
          handleCopy={handleCopy}
          openDialogSaveAs={openDialogSaveAs}
          setOpenDialogSaveAs={setOpenDialogSaveAs}
          budgetType={budgetType}
        />
      )}
    </div>
  );
};
