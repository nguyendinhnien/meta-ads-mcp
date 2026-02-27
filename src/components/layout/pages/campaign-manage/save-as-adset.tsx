import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchIcon, CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CampaignConfig } from "@/lib/types";
import { useState, useEffect } from "react";
import { cn, formatNameCampaign } from "@/lib/utils";
import { FeaturesConst } from "@/constants/build-config";
import { ObjectiveBadge } from "@/components/custom/objective-badge";

export const DialogSaveAsAdset = ({
  workspaceCode,
  adAccountId,
  adset,
  campaign,
  handleCopy,
  openDialogSaveAs,
  setOpenDialogSaveAs,
  budgetType,
}: {
  workspaceCode: string;
  adAccountId: string;
  adset: any;
  campaign: any;
  handleCopy: (
    selectedOption: string,
    numberOfCopies: number,
    selectedCampaigns: any[],
  ) => void;
  openDialogSaveAs: boolean;
  setOpenDialogSaveAs: (open: boolean) => void;
  budgetType: "campaign" | "adset";
}) => {
  const [selectedOption, setSelectedOption] = useState("original");
  const [numberOfCopies, setNumberOfCopies] = useState(1);
  // const [showExistingReactions, setShowExistingReactions] = useState(true);
  // const [makeAbTest, setMakeAbTest] = useState(false);
  const [openSavedCampaignSelect, setOpenSavedCampaignSelect] = useState(false);
  const [savedCampaignsSelected, setSavedCampaignsSelected] = useState<any[]>([]);
  const [fbSavedCampaigns, setFbSavedCampaigns] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>([]);

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    getListCampaigns,
  } = useApiCampaign();

  useEffect(() => {
    const fetchCampaigns = async () => {

      if (campaign.daily_budget)
        console.log("Daily budget exists:", campaign.daily_budget);

      const responseData = await getListCampaigns({
        workspaceCode,
        adAccountId,
        platform: campaign.nameObj.platform,
        gameId: campaign.nameObj.appCode,
        budgetStrategy: campaign.daily_budget > 0 ? "campaign" : "adset",
        limit: 10000,
      });
      const campaigns = responseData?.campaigns ?? [];

      // sort with name
      campaigns.sort((a: CampaignConfig, b: CampaignConfig) =>
        a.campaignName.localeCompare(b.campaignName),
      );

      const filteredCampaign = campaigns.filter(
        (campaign: CampaignConfig) =>
          (campaign.campaignName.includes('|IOS|') && campaign.totalAdsets < 5) ||
          (budgetType == "campaign" && campaign.dailyBudget > 0) ||
          (budgetType == "adset" && campaign.dailyBudget == 0),
      );

      setCampaigns(filteredCampaign);
    };
    fetchCampaigns();
  }, [workspaceCode, adAccountId, budgetType]);

  const handleDuplicate = () => {
    handleCopy(selectedOption, numberOfCopies, savedCampaignsSelected);
    setOpenDialogSaveAs(false);
  };
  const handleSavedCampaignSelect = (currentValue: string) => {
    const savedCampaign = campaigns.find(
      (campaign: CampaignConfig) =>
        campaign.campaignName + " - " + campaign.campaignCode + " - " + campaign.campaignPlatformId === currentValue,
    );

    if (savedCampaign) {
      const daily_budget = savedCampaign.dailyBudget > 0 ? savedCampaign.dailyBudget : 0;

      setSavedCampaignsSelected((current) => {
        if (
          current.some(
            (selectedItem: CampaignConfig) =>
              selectedItem.campaignCode === savedCampaign.campaignCode,
          )
        ) {
          return current.filter(
            (selectedItem: CampaignConfig) =>
              selectedItem.campaignCode !== savedCampaign.campaignCode,
          ).map((item: any) => {
            // Remove daily_budget if it exists
            const { daily_budget, ...rest } = item;
            return rest; // Return the item without daily_budget
          });
        }

        return [...current, { ...savedCampaign, daily_budget }]; // Add daily_budget to the selected campaign
      });
    }

    // setOpenSavedCampaignSelect(false);
    setSelectedOption("existing");
  };


  const removeSavedCampaign = (item: CampaignConfig) => {
    setSavedCampaignsSelected((current) =>
      current.filter((selectedItem) => selectedItem.campaignCode !== item.campaignCode),
    );
  };
  return (
    <Dialog open={openDialogSaveAs} onOpenChange={setOpenDialogSaveAs}>
      <DialogContent className="max-w-[425px] sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Duplicate your adset</DialogTitle>
          <DialogDescription className="text-gray-600">
            {numberOfCopies} copy of 1 adset will be duplicated into campaign(s)
          </DialogDescription>
        </DialogHeader>

        <div className="pt-4">
          <h3 className="mb-4 text-lg font-semibold">Select a campaign for your adset</h3>

          <RadioGroup
            value={selectedOption}
            onValueChange={setSelectedOption}
            className="space-y-4"
          >
            <div className="flex items-start space-x-3">
              <RadioGroupItem value="original" id="original" />
              <div className="grid gap-1.5">
                <Label htmlFor="original" className="font-semibold">
                  Original campaign
                </Label>
                <p className="text-sm text-gray-600">
                  Duplicate your adset into the same campaign.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <RadioGroupItem value="existing" id="existing" />
              <div className="grid w-full gap-1.5">
                <Label htmlFor="existing" className="font-semibold">
                  Existing campaign
                </Label>
                <p className="text-sm text-gray-600">Duplicate your adset into another campaign with the same Game ID</p>
                <Popover open={openSavedCampaignSelect} onOpenChange={setOpenSavedCampaignSelect}>
                  <PopoverTrigger asChild>
                    <Button disabled={selectedOption !== "existing"} variant="outline" role="combobox" className="text-left">
                      <div className="flex w-full items-center gap-2 truncate">
                        <SearchIcon className="h-4 w-4 text-gray-500" />
                        {/* {savedCampaignSelected
                          ? `${savedCampaignSelected.campaignName}`
                          : "Choose campaigns"} */}
                        {savedCampaignsSelected.length > 0
                          ? `${savedCampaignsSelected.length} selected`
                          : "Select campaigns..."}
                      </div>
                      <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    className="w-[500px] p-0"
                  >
                    <Command >
                      <CommandInput placeholder="Search campaign..." autoFocus={true} />
                      <CommandList>
                        <CommandEmpty>No campaign found.</CommandEmpty>

                        <CommandGroup>
                          {campaigns.map((campaign: CampaignConfig) => (
                            <CommandItem
                              key={campaign.campaignCode}
                              value={campaign.campaignName + " - " + campaign.campaignCode + " - " + campaign.campaignPlatformId}
                              onSelect={handleSavedCampaignSelect}
                              disabled={!campaign.optimizationGoal}
                            >
                              <div
                                className={cn(
                                  "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                                  savedCampaignsSelected.some(
                                    (item) => item.campaignCode === campaign.campaignCode,
                                  )
                                    ? "text-primary"
                                    : "opacity-50",
                                )}
                              >
                                {savedCampaignsSelected.some(
                                  (item) => item.campaignCode === campaign.campaignCode,
                                ) && <CheckIcon className="h-3 w-3" />}
                              </div>{" "}
                              <div className="flex justify-between items-center">
                                <div>
                                  {campaign.campaignName} #{campaign.campaignPlatformId}
                                </div>
                                {FeaturesConst.campaignAEO &&
                                  <ObjectiveBadge value={campaign.optimizationGoal} />
                                }
                              </div>

                              {/* <CheckIcon
                                className={cn(
                                  "ml-auto",
                                  savedCampaignsSelected?.campaignCode === campaign.campaignCode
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
                <div className="flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto">
                  {savedCampaignsSelected.length > 0 && (
                    <>
                      {savedCampaignsSelected.map((item) => (
                        <Badge key={item.campaignCode} variant="secondary">
                          {item.campaignName.length > 20
                            ? `${item.campaignName.slice(0, 10)}...${item.campaignName.slice(-10)}`
                            : item.campaignName}
                          <button
                            className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                            onClick={() => removeSavedCampaign(item)}
                          >
                            <XIcon className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </>
                  )}
                </div>
                {/* <div className="relative mt-2">
                  <SearchIcon className="absolute top-2.5 left-2 h-4 w-4 text-gray-500" />
                  <Input
                    className="pl-8"
                    placeholder="A|116|AND|IN|479|xxx|2025-03-17|TH|New Campaign 1"
                  />
                </div> */}
              </div>
            </div>
          </RadioGroup>
        </div>

        <Separator />

        <div className="flex items-center justify-between py-4">
          <h3 className="text-lg font-semibold">Number of copies</h3>
          <div className="relative">
            <Input
              type="number"
              value={numberOfCopies}
              onChange={(e) => setNumberOfCopies(parseInt(e.target.value))}
              max={10}
              min={1}
              className="w-24"
            />
          </div>
        </div>

        {/* <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="showReactions"
              checked={showExistingReactions}
              onCheckedChange={(checked) => setShowExistingReactions(checked === true)}
            />
            <div className="flex items-center">
              <Label htmlFor="showReactions" className="mr-2">
                Show existing reactions, comments and shares on new ads
              </Label>
              <Info className="h-4 w-4 text-gray-500" />
            </div>
          </div>
        </div> */}

        <DialogFooter className="mt-6 sm:justify-between">
          <Button variant="outline" onClick={() => setOpenDialogSaveAs(false)}>
            Close
          </Button>
          <Button
            disabled={selectedOption === "existing" && savedCampaignsSelected.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
            onClick={handleDuplicate}
          >
            Duplicate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
