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
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign, isArrayEqual } from "@/lib/utils";
import { AppConfig, CountryConfig, GGCampaignConfig, PageConfig } from "@/lib/types";
import { Check, CheckIcon, ChevronsUpDown } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

import { GeneralInfo } from "./general-info";
import { ListAdGroupsInfo } from "./list-ad-groups-info";
import { ImageLibrary } from "./image-library";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { CampaignGeneralData, AdGroupData } from "@/lib/types-gg";
import { stat } from "fs";

export const PopupCampaign = ({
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
  currentCampaign: GGCampaignConfig | undefined;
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

  const [generalInfo, setGeneralInfo] = useState<CampaignGeneralData>({
    fullCampaignName: "",
    packageName: "",
    dailyBudget: 0,
    targetCPA: 0,
    status: CAMPAIGN_STATUS.PAUSED,
    locations: {
      positives: [],
      negatives: [],
    },
    languages: {
      positives: [],
      negatives: [],
    },
  });
  const [listAdGroupsInfo, setListAdGroupsInfo] = useState<AdGroupData[]>([]);
  const [currentAdGroup, setCurrentAdGroup] = useState<AdGroupData>({
    id: "0",
    status: "PAUSED",
    adGroupName: "",
    ad: {
      id: "0",
      headlines: [],
      descriptions: [],
      images: [],
    }
  });

  const cbGeneralInfo = (generalInfo: CampaignGeneralData) => {
    setGeneralInfo(generalInfo);
  };
  const cbListAdGroupsInfo = (listAdGroups: AdGroupData[]) => {
    setListAdGroupsInfo(listAdGroups);
  };
  const cbSwitchToTab = (tabName: string, adGroup: AdGroupData) => {
    setTab(tabName);
    setCurrentAdGroup(adGroup);
  };
  const cbSetImages = () => {
    console.log("set images callback");
  };

  const [isUpdateCampaign, setIsUpdateCampaign] = useState(false);
  const [tab, setTab] = useState("general");
  const [allowSave, setAllowSave] = useState(true);

  const handleChangeTab = (e: any) => {
    setTab(e);
  };

  const handleUpdate = () => {
    const createCampaign = async () => {
      const responseData = await createGGCampaign(generalInfo, listAdGroupsInfo);
      setOpen(false);
      refreshCampaignList();
    };

    const updateCampaign = async () => {
      if (currentCampaign === undefined) return;
      const responseData = await updateGGCampaign({
        resourceName: currentCampaign.id,
        generalInfo,
        adGroups: listAdGroupsInfo,
      });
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
    setIsUpdateCampaign(currentCampaign !== undefined);
    cbListAdGroupsInfo(currentCampaign?.campaignAdGroups ?? []);
  }, [currentCampaign]);

  useEffect(() => {
    const dataValid = generalInfo.dailyBudget > 0 && generalInfo.fullCampaignName != "" && generalInfo.packageName != "" &&
      generalInfo.targetCPA > 0 && generalInfo.status != "" &&
      (generalInfo.locations.positives.length > 0 || generalInfo.locations.negatives.length > 0) &&
      (generalInfo.languages.positives.length > 0 || generalInfo.languages.negatives.length > 0);

    if (currentCampaign == undefined) {
      setAllowSave(dataValid);
      return;
    }

    const hasChangeGeneral = generalInfo.dailyBudget != currentCampaign.dailyBudget || generalInfo.fullCampaignName != currentCampaign.campaignName
      || generalInfo.targetCPA != currentCampaign.targetCPA || generalInfo.packageName != currentCampaign.appId
      || generalInfo.status != currentCampaign.status
      || !isArrayEqual(generalInfo.locations.positives, currentCampaign.locations.positives)
      || !isArrayEqual(generalInfo.locations.negatives, currentCampaign.locations.negatives)
      || !isArrayEqual(generalInfo.languages.positives, currentCampaign.languages.positives);

    if (dataValid && hasChangeGeneral) {
      setAllowSave(true);
      return;
    }

    const dataAdGroupsValid = listAdGroupsInfo.every(
      adGroup => adGroup.adGroupName !== "" && adGroup.ad.descriptions.length >= 1 && adGroup.ad.headlines.length >= 2
        && adGroup.ad.descriptions.every(description => description !== "") && adGroup.ad.headlines.every(headline => headline !== "")
    );
    const hasChangeAdGroups = listAdGroupsInfo.length != (currentCampaign?.campaignAdGroups?.length ?? 0)
      || listAdGroupsInfo.some((adGroup, index) => {
        const originalAdGroup = currentCampaign.campaignAdGroups[index];
        return (
          adGroup.id !== originalAdGroup.id ||
          adGroup.status !== originalAdGroup.status ||
          adGroup.adGroupName !== originalAdGroup.adGroupName ||
          !isArrayEqual(adGroup.ad.headlines, originalAdGroup.ad.headlines) ||
          !isArrayEqual(adGroup.ad.descriptions, originalAdGroup.ad.descriptions)
        );
      });
    if (dataAdGroupsValid && hasChangeAdGroups) {
      setAllowSave(true);
      return;
    }
    setAllowSave(false);

  }, [generalInfo, listAdGroupsInfo, currentCampaign]);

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
            {currentCampaign !== undefined ? currentCampaign.campaignName : "Create new Google Ads campaign here."}
          </DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={handleChangeTab} className="w-fullX mt-2 flex flex-col justify-start gap-2  h-[75vh] overflow-y-auto">
          <div className="flex items-center justify-between px-4">
            <TabsList className="hidden lg:flex">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="ad-groups">Ad Groups & Assets</TabsTrigger>
              <TabsTrigger value="image-library" disabled={true}>Image library</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="general" className="relative">
            <GeneralInfo
              currentCampaign={currentCampaign}
              setGeneralInfo={cbGeneralInfo}
            />
          </TabsContent>
          <TabsContent value="ad-groups" className="relative">
            <ListAdGroupsInfo
              currentCampaign={currentCampaign}
              setListAdGroupsInfo={cbListAdGroupsInfo}
              switchToTab={cbSwitchToTab}
            />
          </TabsContent>
          <TabsContent value="image-library" className="relative">
            <ImageLibrary
              currentAdGroup={currentAdGroup}
            // setImages={cbSetImages}
            />
          </TabsContent>
        </Tabs>
        <Separator className="my-2" />
        <DialogFooter className="mt-auto">
          <Button disabled={!allowSave} onClick={handleUpdate}>
            {action == "create" ? "Create campaign" : "Update campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
