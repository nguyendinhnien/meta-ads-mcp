import { ButtonTargetingAdset } from "./targeting-adset";
import { Separator } from "@/components/ui/separator";
import { ButtonUpdateAdset } from "./update-adset";
import { cn, formatCurrency } from "@/lib/utils";
import { useState } from "react";

import { Ad } from "@/components/layout/pages/campaign-manage/ad";
import { LayoutGridIcon, CrosshairIcon } from "lucide-react";
import { Check, ChevronsUpDown } from "lucide-react";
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
}: {
  indx: number;
  indx2: number;
  adset: any;
  fbAudiences: any[];
  fbSavedAudiences: any[];
  handleUpdateAdset: (indx: number, indx2: number, campaign: any) => void;
}) => {
  const [openSavedAudienceSelect, setOpenSavedAudienceSelect] = useState(false);
  const [openAudienceSelect, setOpenAudienceSelect] = useState(false);
  const [openAudienceExclude, setOpenAudienceExclude] = useState(false);
  const [adsetSelect] = useState(adset);

  const [savedAudienceSelected, setSavedAudienceSelected] = useState<any>(null);

  const findAudience = (audience: any, fbAudiences: any) => {
    if (!audience) return null;
    return fbAudiences.find((aud: any) => aud.id === audience.id);
  };

  const [audienceSelected, setAudienceSelected] = useState(
    adset?.targeting?.custom_audiences
      ? findAudience(adset?.targeting?.custom_audiences[0], fbAudiences)
      : null,
  );

  const [audienceExcluded, setAudienceExcluded] = useState(
    adset?.targeting?.excluded_custom_audiences
      ? findAudience(adset?.targeting?.excluded_custom_audiences[0], fbAudiences)
      : null,
  );

  const handleSavedAudienceSelect = (currentValue: string) => {
    const savedAudience = fbSavedAudiences.find((audience: any) => audience.name === currentValue);
    setSavedAudienceSelected(savedAudience ?? null);
    setOpenSavedAudienceSelect(false);

    if (savedAudience) {
      const newAdset = {
        ...adsetSelect,
        targeting: savedAudience.targeting,
      };

      handleUpdateAdset(indx, indx2, newAdset);
    }
  };
  const handleAudienceSelect = (currentValue: string) => {
    const audience = fbAudiences.find((audience: any) => audience.name === currentValue);
    setAudienceSelected(audience ?? null);
    setOpenAudienceSelect(false);

    /* const newAdset = {
      ...adsetSelect,
      targeting: {
        ...adsetSelect.targeting,
        ...(audience ? { custom_audiences: [{
          id: audience.id,
          name: audience.name,
        }] }: {custom_audiences: []}),
      },
    }; */

    const newAdset = updateAudience(audience?.name, audienceExcluded?.name);

    handleUpdateAdset(indx, indx2, newAdset);
  };
  const handleAudienceExclude = (currentValue: string) => {
    const audience = fbAudiences.find((audience: any) => audience.name === currentValue);
    setAudienceExcluded(audience ?? null);
    setOpenAudienceExclude(false);

    /* const newAdset = {
      ...adsetSelect,
      targeting: {
        ...adsetSelect.targeting,
        ...(audience ? { excluded_custom_audiences: [{
          id: audience.id,
          name: audience.name,
        }] }: {excluded_custom_audiences: []}),
      },
    }; */
    const newAdset = updateAudience(audienceSelected?.name, audience?.name);

    handleUpdateAdset(indx, indx2, newAdset);
  };

  const updateAudience = (audienceSelected: string, audienceExcluded: string) => {
    const audience1 = fbAudiences.find((audience: any) => audience.name === audienceSelected);
    const audience2 = fbAudiences.find((audience: any) => audience.name === audienceExcluded);

    const newAdset = {
      ...adsetSelect,
      targeting: {
        ...adsetSelect.targeting,
        ...(audience2
          ? {
              custom_audiences: [
                {
                  id: audience2.id,
                  name: audience2.name,
                },
              ],
            }
          : { custom_audiences: [] }),
        ...(audience1
          ? {
              excluded_custom_audiences: [
                {
                  id: audience1.id,
                  name: audience1.name,
                },
              ],
            }
          : { excluded_custom_audiences: [] }),
      },
    };

    return newAdset;
  };

  const handleData = (adset: any) => {
    handleUpdateAdset(indx, indx2, adset);
  };

  useEffectOnce({
    callback: () => {
      if (savedAudienceSelected == null) {
        handleSavedAudienceSelect("");
      }
      /* if (audienceSelected == null) {
        handleAudienceSelect("");
      }
      if (audienceExcluded == null) {
        handleAudienceExclude("");
      } */
    },
  });

  return (
    <div className="mt-4 mb-4">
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

          <ButtonTargetingAdset adset={adset} />

          <Popover open={openSavedAudienceSelect} onOpenChange={setOpenSavedAudienceSelect}>
            <PopoverTrigger asChild>
              <Button variant="outline" role="combobox" className="col-span-1">
                <div className="w-[200px] truncate">
                  {savedAudienceSelected
                    ? `${savedAudienceSelected.name}`
                    : "Choose saved audience"}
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

          {false && (
            <Popover open={openAudienceSelect} onOpenChange={setOpenAudienceSelect}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-1">
                  <div className="w-[200px] truncate">
                    {audienceSelected ? `${audienceSelected.name}` : "Select audience..."}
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
                  <CommandInput
                    style={{ pointerEvents: "auto" }}
                    placeholder="Search audience..."
                  />
                  <CommandList>
                    <CommandEmpty>No audience found.</CommandEmpty>

                    <CommandGroup>
                      <CommandItem value={""} onSelect={handleAudienceSelect}>
                        Select no audience
                      </CommandItem>
                      {fbAudiences.map((audience: any) => (
                        <CommandItem
                          key={audience.id}
                          value={audience.name}
                          onSelect={handleAudienceSelect}
                        >
                          {audience.name}
                          <Check
                            className={cn(
                              "ml-auto",
                              audienceSelected?.id === audience.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}

          {false && (
            <Popover open={openAudienceExclude} onOpenChange={setOpenAudienceExclude}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="col-span-1">
                  <div className="w-[200px] truncate">
                    {audienceExcluded
                      ? `Excluded: ${audienceExcluded.name}`
                      : "Exclude audience..."}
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
                  <CommandInput
                    style={{ pointerEvents: "auto" }}
                    placeholder="Search audience..."
                  />
                  <CommandList>
                    <CommandEmpty>No audience found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem value={""} onSelect={handleAudienceExclude}>
                        Select no audience
                      </CommandItem>
                      {fbAudiences.map((audience: any) => (
                        <CommandItem
                          key={audience.id}
                          value={audience.name}
                          onSelect={handleAudienceExclude}
                        >
                          {audience.name}
                          <Check
                            className={cn(
                              "ml-auto",
                              audienceExcluded?.id === audience.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}

          <ButtonUpdateAdset adset={adsetSelect} handleData={handleData} />
          {/* <Button variant="ghost" size="sm">
            <ChevronDown className="w-4 h-4" />
          </Button> */}
        </div>
      </div>

      <div className="ms-3 flex flex-wrap gap-2 pt-2">
        {adset.ads.map((ad: any, index: number) => (
          <Ad ad={ad} key={`ad-${index}`}></Ad>
        ))}
      </div>
      <Separator className="mt-4" />
    </div>
  );
};
