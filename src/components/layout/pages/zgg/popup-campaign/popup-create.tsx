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
import { AdGroupInfo } from "./ad-group-info";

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
  const [adGroupInfo, setAdGroupInfo] = useState<AdGroupData>({
    test: "",
  });

  const cbGeneralInfo = (generalInfo: CampaignGeneralData) => {
    setGeneralInfo(generalInfo);
  };
  const cbAdGroupInfo = (adGroupInfo: AdGroupData) => {
    setAdGroupInfo(adGroupInfo);
    console.log(adGroupInfo);
  }

  const [isUpdateCampaign, setIsUpdateCampaign] = useState(false);
  const [tab, setTab] = useState("general");
  const [allowSave, setAllowSave] = useState(true);

  const handleChangeTab = (e: any) => {
    console.log(e);
    setTab(e);
  };

  const handleUpdate = () => {
    const createCampaign = async () => {
      const responseData = await createGGCampaign(generalInfo);
      setOpen(false);
      refreshCampaignList();
    };

    const updateCampaign = async () => {
      if (currentCampaign === undefined) return;
      const responseData = await updateGGCampaign({
        resourceName: currentCampaign.id,
        generalInfo,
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
  }, [currentCampaign]);

  useEffect(() => {
    const dataValid = generalInfo.dailyBudget > 0 && generalInfo.fullCampaignName != "" && generalInfo.packageName != "" &&
      generalInfo.targetCPA > 0 && generalInfo.status != "" &&
      (generalInfo.locations.positives.length > 0 || generalInfo.locations.negatives.length > 0) &&
      (generalInfo.languages.positives.length > 0 || generalInfo.languages.negatives.length > 0);

    if (currentCampaign == undefined) {
      setAllowSave(dataValid);
    }
    else {
      const hasChangeGeneral = generalInfo.dailyBudget != currentCampaign.dailyBudget || generalInfo.fullCampaignName != currentCampaign.campaignName
        || generalInfo.targetCPA != currentCampaign.targetCPA || generalInfo.packageName != currentCampaign.appId
        || generalInfo.status != currentCampaign.status
        || !isArrayEqual(generalInfo.locations.positives, currentCampaign.locations.positives)
        || !isArrayEqual(generalInfo.locations.negatives, currentCampaign.locations.negatives)
        || !isArrayEqual(generalInfo.languages.positives, currentCampaign.languages.positives);
      const hasChangeAdGroup = adGroupInfo.adGroupName !== "";
      setAllowSave(dataValid && (hasChangeGeneral || hasChangeAdGroup));
    }
  }, [generalInfo, adGroupInfo, currentCampaign]);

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
        <Tabs value={tab} onValueChange={handleChangeTab} className="w-fullX mt-2 flex flex-col justify-start gap-2">
          <div className="flex items-center justify-between px-4">
            <TabsList className="hidden lg:flex">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="ad-group" disabled={!isUpdateCampaign}>Ad Groups</TabsTrigger>
              <TabsTrigger value="ad-asset" disabled={!isUpdateCampaign}>Ad Assets</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="general" className="relative">
            <GeneralInfo
              currentCampaign={currentCampaign}
              setGeneralInfo={cbGeneralInfo}
            />
          </TabsContent>
          <TabsContent value="ad-group" className="relative">
            <AdGroupInfo
              currentCampaign={currentCampaign}
              setAdGroupInfo={cbAdGroupInfo}
            />
          </TabsContent>
        </Tabs>
        <Separator className="my-2" />
        <DialogFooter>
          <Button disabled={!allowSave} onClick={handleUpdate}>
            {action == "create" ? "Create campaign" : "Update campaign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
