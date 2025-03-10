import { ButtonTargetingAdset } from "./targeting-adset";
import { Separator } from "@/components/ui/separator";
import { ButtonUpdateAdset } from "./update-adset";
import { cn, formatCurrency } from "@/lib/utils";
import { useState } from "react";

import { Check, ChevronsUpDown, CopyIcon, TrashIcon, PlusIcon } from "lucide-react";
import { Ad } from "@/components/layout/pages/campaign-clone/ad";
import { LayoutGridIcon, CrosshairIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { useEffectOnce } from "@/lib/hooks/use-general";

export const Adset = ({
  indx,
  indx2,
  adset,
  fbAudiences,
  fbSavedAudiences,
  handleUpdateAdset,
  handleCopyAdset,
  handleRemoveAdset,
  animationFadeOutAsset,
}: {
  indx: number;
  indx2: number;
  adset: any;
  fbAudiences: any[];
  fbSavedAudiences: any[];
  handleUpdateAdset: (indx: number, indx2: number, adset: any) => void;
  handleCopyAdset: (indx: number, adset: any) => void;
  handleRemoveAdset: (indx: number, indx2: number) => void;
  animationFadeOutAsset: number;
}) => {
  const [openSavedAudienceSelect, setOpenSavedAudienceSelect] = useState(false);
  const [adsetSelect] = useState(adset);

  const [savedAudienceSelected, setSavedAudienceSelected] = useState<any>(null);

  const handleSavedAudienceSelect = (currentValue: string) => {
    const savedAudience = fbSavedAudiences.find((audience: any) => audience.name === currentValue);
    setSavedAudienceSelected(savedAudience ?? null);
    setOpenSavedAudienceSelect(false);

    if (savedAudience) {
      const newAdset = {
        ...adsetSelect,
        targeting: savedAudience.targeting,
      };

      console.log(newAdset);

      handleUpdateAdset(indx, indx2, newAdset);
    }
  };

  const handleData = (adset: any) => {
    handleUpdateAdset(indx, indx2, adset);
  };

  const handleCopy = () => {
    handleCopyAdset(indx, adsetSelect);
  };
  const handleRemove = () => {
    handleRemoveAdset(indx, indx2);
  };

  useEffectOnce({
    callback: () => {
      if (savedAudienceSelected == null) {
        handleSavedAudienceSelect("");
      }
    },
  });

  const targetingData = adset.targeting;

  return (
    <div
      className={cn(
        "mt-4 mb-4",
        animationFadeOutAsset === indx2 ? "animate-out fade-out zoom-out-95 duration-500" : "",
      )}
    >
      {/* <Separator className="mb-4" /> */}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGridIcon className="h-6 w-6" />
          <span>{adset.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <small className="text-gray-500">
            Daily Budget: {formatCurrency(adset.daily_budget / 100)}
          </small>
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
                <div className="w-[200px] truncate">
                  {savedAudienceSelected
                    ? `${savedAudienceSelected.name}`
                    : "Change saved audience"}
                </div>
                <ChevronsUpDown className="opacity-50" />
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
                    {fbSavedAudiences.map((audience: any) => (
                      <CommandItem
                        key={audience.id}
                        value={audience.name}
                        onSelect={handleSavedAudienceSelect}
                      >
                        {audience.name}
                        <Check
                          className={cn(
                            "ml-auto",
                            savedAudienceSelected?.id === audience.id ? "opacity-100" : "opacity-0",
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>

          <ButtonUpdateAdset adset={adsetSelect} handleData={handleData} />
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            <CopyIcon />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleRemove}>
            <TrashIcon />
          </Button>
          {/* <Button variant="ghost" size="sm">
            <ChevronDown className="w-4 h-4" />
          </Button> */}
        </div>
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="ms-3 flex flex-wrap gap-2 pt-2">
          {adset.ads.map((ad: any, index: number) => (
            <Ad ad={ad} key={`ad-${index}`} />
          ))}
          <Button variant="ghost" size="sm">
            <PlusIcon />
          </Button>
        </div>
        <div className="relative mt-1 w-[300px] rounded border p-2">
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
              Age: {`${targetingData?.age_min}-${targetingData?.age_max}`}. Genders:{" "}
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
          <div className="light:bg-white/70 absolute top-0 right-0 z-50 rounded">
            <ButtonTargetingAdset adset={adset} />
          </div>
        </div>
      </div>
      <Separator className="mt-4" />
    </div>
  );
};
