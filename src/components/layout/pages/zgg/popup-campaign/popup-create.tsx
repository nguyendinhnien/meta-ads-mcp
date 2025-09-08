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
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";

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
import { CampaignGeneralData, GoogleAdGroupData, GoogleCampaignPlatform, GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import { stat } from "fs";
import { useSearchParams } from "next/navigation";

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
  currentCampaign: GoogleCampaignData | undefined;
}) => {

  const params = useSearchParams();
  const adAccountId = params.get("adAccountId") ?? "";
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
    status: GoogleStatus.PAUSED,
    locations: {
      positives: [],
      negatives: [],
    },
    languages: {
      positives: [],
      negatives: [],
    },
  });
  const [listAdGroupsInfo, setListAdGroupsInfo] = useState<GoogleAdGroupData[]>([]);
  const [currentAdGroup, setCurrentAdGroup] = useState<GoogleAdGroupData>({
    id: "0",
    status: GoogleStatus.PAUSED,
    adGroupName: "",
    ad: {
      id: "0",
      headlines: [],
      descriptions: [],
      images: [],
      youtubeVideos: [],
    }
  });

  const cbGeneralInfo = (generalInfo: CampaignGeneralData) => {
    setGeneralInfo(generalInfo);
  };
  const cbListAdGroupsInfo = (listAdGroups: GoogleAdGroupData[]) => {
    setListAdGroupsInfo(listAdGroups);
  };
  const cbSwitchToTab = (tabName: string, adGroup: GoogleAdGroupData) => {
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
      // const responseData = await createGGCampaign2(generalInfo, listAdGroupsInfo);
      const responseData = await createGGCampaign({
        [adAccountId]: [{
          id: "-1",
          name: generalInfo.fullCampaignName,
          status: generalInfo.status,
          campaignBudget: {
            id: "-1",
            name: generalInfo.fullCampaignName,
            amountMicros: "" + generalInfo.dailyBudget * 1000000,
          },
          appId: generalInfo.packageName,
          appStore: GoogleCampaignPlatform.GOOGLE,
          targetCpaMicros: "" + generalInfo.targetCPA * 1000000,
          criteria: {
            locations: generalInfo.locations.positives,
            locationExcepts: generalInfo.locations.negatives,
            languages: generalInfo.languages.positives,
          },
          adGroups: listAdGroupsInfo,
          startTime: "",
          endTime: "",
          metrics: null,
        }]
      });
      console.log(responseData);
      setOpen(false);
      refreshCampaignList();
    };

    const updateCampaign = async () => {
      if (currentCampaign === undefined) return;
      // const responseData = await updateGGCampaign({
      //   resourceName: currentCampaign.campaignCode,
      //   generalInfo,
      //   adGroups: listAdGroupsInfo,
      // });
      const responseData = await updateGGCampaign({
        [adAccountId]: [{
          id: currentCampaign.id,
          name: generalInfo.fullCampaignName,
          status: generalInfo.status,
          campaignBudget: {
            id: currentCampaign.campaignBudget.id,
            name: generalInfo.fullCampaignName,
            amountMicros: "" + generalInfo.dailyBudget * 1000000,
          },
          appId: currentCampaign.appId,
          appStore: currentCampaign.appStore,
          targetCpaMicros: "" + generalInfo.targetCPA * 1000000,
          criteria: {
            locations: generalInfo.locations.positives,
            locationExcepts: generalInfo.locations.negatives,
            languages: generalInfo.languages.positives,
          },
          adGroups: listAdGroupsInfo,
          startTime: "",
          endTime: "",
          metrics: null,
        }]
      });
      console.log(responseData);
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
    cbListAdGroupsInfo(currentCampaign?.adGroups ?? []);
  }, [currentCampaign]);

  useEffect(() => {
    const dataValid = generalInfo.dailyBudget > 0 && generalInfo.fullCampaignName != "" && generalInfo.packageName != "" &&
      generalInfo.targetCPA > 0 && generalInfo.status != GoogleStatus.UNKNOWN &&
      (generalInfo.locations.positives.length > 0 || generalInfo.locations.negatives.length > 0) &&
      (generalInfo.languages.positives.length > 0 || generalInfo.languages.negatives.length > 0);
    console.log(generalInfo);
    if (currentCampaign == undefined) {
      setAllowSave(dataValid);
      return;
    }
    console.log(generalInfo.fullCampaignName, currentCampaign.name);
    const hasChangeGeneral = generalInfo.dailyBudget != Number(currentCampaign.campaignBudget.amountMicros) / 1000000 || generalInfo.fullCampaignName != currentCampaign.name
      || generalInfo.targetCPA != Number(currentCampaign.targetCpaMicros) / 1000000 || generalInfo.packageName != currentCampaign.appId
      || generalInfo.status != currentCampaign.status
      || !isArrayEqual(generalInfo.locations.positives, currentCampaign.criteria.locations)
      || !isArrayEqual(generalInfo.locations.negatives, currentCampaign.criteria.locationExcepts)
      || !isArrayEqual(generalInfo.languages.positives, currentCampaign.criteria.languages);

    console.log(generalInfo.fullCampaignName, currentCampaign.name, hasChangeGeneral, dataValid);
    if (dataValid && hasChangeGeneral) {
      setAllowSave(true);
      return;
    }

    const dataAdGroupsValid = listAdGroupsInfo.every(
      adGroup => adGroup.adGroupName !== "" && adGroup.ad.descriptions.length >= 1 && adGroup.ad.headlines.length >= 2
        && adGroup.ad.descriptions.every(description => description !== "") && adGroup.ad.headlines.every(headline => headline !== "")
    );
    const hasChangeAdGroups = listAdGroupsInfo.length != (currentCampaign?.adGroups?.length ?? 0)
      || listAdGroupsInfo.some((adGroup, index) => {
        const originalAdGroup = currentCampaign.adGroups[index];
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
    console.log("set Allow Save false");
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
            {currentCampaign !== undefined ? currentCampaign.name : "Create new Google Ads campaign here."}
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
