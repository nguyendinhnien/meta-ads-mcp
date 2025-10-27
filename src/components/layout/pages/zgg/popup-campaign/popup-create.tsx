import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";

import { isArrayEqual } from "@/lib/utils";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

import { GeneralInfo } from "./general-info";
import { ListAdGroupsInfo } from "./list-ad-groups-info";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { CampaignGeneralData, GoogleAdGroupData, GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import { useRouter, useSearchParams } from "next/navigation";

export const PopupCampaign = ({
  open,
  setOpen,
  refreshCampaignList,
  currentCampaign,
  currentEditAdGroup,
}: {
  open: boolean,
  setOpen: (open: boolean) => void;
  refreshCampaignList: () => void;
  currentCampaign: GoogleCampaignData | undefined;
  currentEditAdGroup?: GoogleAdGroupData | undefined;
}) => {

  const router = useRouter();
  const params = useSearchParams();
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    updateGGCampaign,
  } = useApiGGCampaign();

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

  // Individual state for GeneralInfo component
  const [fullCampaignName, setFullCampaignName] = useState("");
  const [packageName, setPackageName] = useState("");
  const [dailyBudget, setDailyBudget] = useState(0);
  const [targetCPA, setTargetCPA] = useState(0);
  const [status, setStatus] = useState<GoogleStatus>(GoogleStatus.PAUSED);
  const [locationPositives, setLocationPositives] = useState<string[]>([]);
  const [locationNegatives, setLocationNegatives] = useState<string[]>([]);
  const [languagePositives, setLanguagePositives] = useState<string[]>([]);
  const [languageNegatives, setLanguageNegatives] = useState<string[]>([]);
  const [listAdGroupsInfo, setListAdGroupsInfo] = useState<GoogleAdGroupData[]>([]);

  // State for ListAdGroupsInfo component
  const [newGroupId, setNewGroupId] = useState(-1);
  const [adGroupIndex, setAdGroupIndex] = useState("0");
  const [adGroups, setAdGroups] = useState<GoogleAdGroupData[]>([]);

  const cbGeneralInfo = (generalInfo: CampaignGeneralData) => {
    setGeneralInfo(generalInfo);
  };

  // Individual callbacks for GeneralInfo component
  const cbSetFullCampaignName = (value: string) => {
    setFullCampaignName(value);
  };
  const cbSetPackageName = (value: string) => {
    setPackageName(value);
  };
  const cbSetDailyBudget = (value: number) => {
    setDailyBudget(value);
  };
  const cbSetTargetCPA = (value: number) => {
    setTargetCPA(value);
  };
  const cbSetStatus = (value: GoogleStatus) => {
    setStatus(value);
  };
  const cbSetLocationPositives = (value: string[]) => {
    setLocationPositives(value);
  };
  const cbSetLocationNegatives = (value: string[]) => {
    setLocationNegatives(value);
  };
  const cbSetLanguagePositives = (value: string[]) => {
    setLanguagePositives(value);
  };
  const cbSetLanguageNegatives = (value: string[]) => {
    setLanguageNegatives(value);
  };

  // Callbacks for ListAdGroupsInfo component
  const cbSetNewGroupId = (value: number) => {
    setNewGroupId(value);
  };
  const cbSetAdGroupIndex = (value: string) => {
    console.log(value);
    setAdGroupIndex(value);
  };
  const cbSetAdGroups = (value: GoogleAdGroupData[]) => {
    setAdGroups(value);
  };
  const cbAddNewAdGroup = () => {
    const newAdGroup: any = {
      id: newGroupId + "",
      status: GoogleStatus.PAUSED,
      adGroupName: "",
      ad: {
        id: "0",
        headlines: ["", "", "", "", ""],
        descriptions: ["", "", "", "", ""],
        images: [],
        youtubeVideos: [],
        metrics: null,
        lastUpdated: "",
        primaryStatus: null,
        primaryStatusReasons: null,
        assets: [],
      },
      metrics: null,
      lastUpdated: "",
      primaryStatus: null,
      primaryStatusReasons: null,
    };
    const newAdGroups = [...adGroups, newAdGroup];
    setAdGroups(newAdGroups);
    setNewGroupId(newGroupId - 1);
    setAdGroupIndex("" + (newAdGroups.length - 1));
  };
  const cbUpdateAdGroup = (index: number, adGroupInfo: GoogleAdGroupData | any) => {
    const newAdGroups = [...adGroups];
    newAdGroups[index] = adGroupInfo;
    setAdGroups(newAdGroups);
  };

  const cbListAdGroupsInfo = (listAdGroups: GoogleAdGroupData[]) => {
    setListAdGroupsInfo(listAdGroups);
  };
  const cbSetImages = () => {
    console.log("set images callback");
  };

  const [tab, setTab] = useState("general"); // left, main
  const [allowSave, setAllowSave] = useState(true);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Library states
  const [libraryImages, setLibraryImages] = useState<any[]>([]);
  const [libraryVideos, setLibraryVideos] = useState<any[]>([]);

  // State for confirmation dialog
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);


  const handleChangeTab = (e: any) => {
    setTab(e);
  };


  const handleUpdate = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirmUpdate = async () => {
    await updateCampaign();
    setShowConfirmDialog(false);
  };

  const updateCampaign = async () => {
    if (currentCampaign === undefined) return;

    // Map adGroups to filter out empty strings from headlines and descriptions
    const mappedAdGroups = listAdGroupsInfo.map(adGroup => ({
      ...adGroup,
      ad: {
        ...adGroup.ad,
        headlines: adGroup.ad.headlines.filter(headline => headline !== ""),
        descriptions: adGroup.ad.descriptions.filter(description => description !== ""),
        metrics: null,
        lastUpdated: "",
        primaryStatus: null,
        primaryStatusReasons: null,
        assets: [],
      }
    }));

    const responseData = await updateGGCampaign(workspaceCode, {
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
        adGroups: mappedAdGroups,
        startTime: "",
        endTime: "",
        metrics: null,
        lastUpdated: "",
        primaryStatus: null,
        primaryStatusReasons: null,
        servingStatus: null,
      }]
    });
    console.log(responseData);
    setOpen(false);
    // refreshCampaignList();
    setTimeout(() => {
      router.push(
        `/gg/queue/?workspaceCode=${workspaceCode}&action=update&adAccountId=${adAccountId}`,
      );
    }, 500);
  };

  useEffect(() => {
    if (currentCampaign) {
      // Initialize individual states from campaign
      setFullCampaignName(currentCampaign.name);
      setPackageName(currentCampaign.appId);
      setDailyBudget(Number(currentCampaign.campaignBudget.amountMicros) / 1000000);
      setTargetCPA(Number(currentCampaign.targetCpaMicros) / 1000000);
      setStatus(currentCampaign.status as GoogleStatus);
      setLocationPositives([...currentCampaign.criteria?.locations ?? []]);
      setLocationNegatives([...currentCampaign.criteria?.locationExcepts ?? []]);
      setLanguagePositives([...currentCampaign.criteria?.languages ?? []]);
      setLanguageNegatives([]);

      // Initialize general info from campaign
      setGeneralInfo({
        fullCampaignName: currentCampaign.name,
        packageName: currentCampaign.appId,
        dailyBudget: Number(currentCampaign.campaignBudget.amountMicros) / 1000000,
        targetCPA: Number(currentCampaign.targetCpaMicros) / 1000000,
        status: currentCampaign.status as GoogleStatus,
        locations: {
          positives: currentCampaign.criteria?.locations ?? [],
          negatives: currentCampaign.criteria?.locationExcepts ?? [],
        },
        languages: {
          positives: currentCampaign.criteria?.languages ?? [],
          negatives: [],
        },
      });

      // Initialize ad groups
      const adGroups = currentCampaign.adGroups ?? [];
      setAdGroups([...adGroups]);
      cbListAdGroupsInfo(adGroups);

      // If editing a specific ad group, focus on it and switch to ad-groups tab
      if (currentEditAdGroup) {
        const adGroupIndex = adGroups.findIndex(ag => ag.id === currentEditAdGroup.id);
        if (adGroupIndex !== -1) {
          setAdGroupIndex(adGroupIndex.toString());
          setTab("ad-groups");
        } else {
          // Fallback to first ad group if not found
          setAdGroupIndex("0");
        }
      } else {
        // Set first ad group as selected if available
        if (adGroups.length > 0) {
          setAdGroupIndex("0");
        }
      }
    } else {
      // Reset states when no campaign is selected
      setFullCampaignName("");
      setPackageName("");
      setDailyBudget(0);
      setTargetCPA(0);
      setStatus(GoogleStatus.PAUSED);
      setLocationPositives([]);
      setLocationNegatives([]);
      setLanguagePositives([]);
      setLanguageNegatives([]);
      setAdGroups([]);
      setAdGroupIndex("0");
      setNewGroupId(-1);

      setGeneralInfo({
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
      setListAdGroupsInfo([]);
    }
  }, [currentCampaign, currentEditAdGroup]);

  // Sync individual states with generalInfo
  useEffect(() => {
    setGeneralInfo({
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
  }, [fullCampaignName, packageName, dailyBudget, targetCPA, status, locationPositives, locationNegatives, languagePositives, languageNegatives]);

  // Sync adGroups with listAdGroupsInfo
  useEffect(() => {
    setListAdGroupsInfo(adGroups);
  }, [adGroups]);


  useEffect(() => {
    const dataValid = generalInfo.dailyBudget > 0 && generalInfo.fullCampaignName != "" && generalInfo.packageName != "" &&
      generalInfo.targetCPA > 0 && generalInfo.status != GoogleStatus.UNKNOWN &&
      (generalInfo.locations.positives.length > 0 || generalInfo.locations.negatives.length > 0) &&
      (generalInfo.languages.positives.length > 0 || generalInfo.languages.negatives.length > 0);
    // console.log(generalInfo);
    if (currentCampaign == undefined) {
      setAllowSave(dataValid);
      return;
    }
    // console.log(generalInfo.fullCampaignName, currentCampaign.name);
    const hasChangeGeneral = generalInfo.dailyBudget != Number(currentCampaign.campaignBudget.amountMicros) / 1000000 || generalInfo.fullCampaignName != currentCampaign.name
      || generalInfo.targetCPA != Number(currentCampaign.targetCpaMicros) / 1000000 || generalInfo.packageName != currentCampaign.appId
      || generalInfo.status != currentCampaign.status
      || !isArrayEqual(generalInfo.locations.positives, currentCampaign.criteria.locations)
      || !isArrayEqual(generalInfo.locations.negatives, currentCampaign.criteria.locationExcepts)
      || !isArrayEqual(generalInfo.languages.positives, currentCampaign.criteria.languages);

    // console.log(generalInfo.fullCampaignName, currentCampaign.name, hasChangeGeneral, dataValid);
    if (dataValid && hasChangeGeneral) {
      setAllowSave(true);
      return;
    }

    const dataAdGroupsValid = listAdGroupsInfo.length > 0 && listAdGroupsInfo.every(
      adGroup => adGroup.ad.descriptions.filter(description => description !== "").length >= 1 && adGroup.ad.headlines.filter(headline => headline !== "").length >= 2
        && adGroup.ad.images.length <= 20 && adGroup.ad.youtubeVideos.length <= 20
    );
    const hasChangeAdGroups = listAdGroupsInfo.length != (currentCampaign?.adGroups?.length ?? 0)
      || listAdGroupsInfo.some((adGroup, index) => {
        const originalAdGroup = currentCampaign?.adGroups?.[index];
        if (!originalAdGroup) return true; // New ad group
        return (
          adGroup.id !== originalAdGroup.id ||
          adGroup.status !== originalAdGroup.status ||
          adGroup.adGroupName !== originalAdGroup.adGroupName ||
          !isArrayEqual(adGroup.ad.headlines.filter(headline => headline !== ""), originalAdGroup.ad.headlines.filter(headline => headline !== "")) ||
          !isArrayEqual(adGroup.ad.descriptions.filter(description => description !== ""), originalAdGroup.ad.descriptions.filter(description => description !== "")) ||
          !isArrayEqual(adGroup.ad.images, originalAdGroup.ad.images) ||
          !isArrayEqual(adGroup.ad.youtubeVideos, originalAdGroup.ad.youtubeVideos)
        );
      });
    if (dataAdGroupsValid && hasChangeAdGroups) {
      setAllowSave(true);
      return;
    }
    // console.log("set Allow Save false");
    setAllowSave(false);

  }, [generalInfo, listAdGroupsInfo, currentCampaign]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className={tab === "ad-groups" ? "mx-auto max-h-[90vh] w-[90vw] overflow-hidden p-0 sm:max-w-9/10" : "mx-auto max-w-[425px] p-0 sm:max-w-[625px]"}
      >
        <div className="flex flex-col h-[90vh]">
          {/* Header */}
          <div className="p-6 border-b bg-white flex-shrink-0">
            <DialogHeader>
              <DialogTitle>Campaign</DialogTitle>
              <DialogDescription>
                {currentCampaign !== undefined ? currentCampaign.name : "Create new Google Ads campaign here."}
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Main Form Content */}
          <div className="flex-1 overflow-hidden">
            <Tabs value={tab} onValueChange={handleChangeTab} className="w-full h-full flex flex-col">
              <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="general">General</TabsTrigger>
                  <TabsTrigger value="ad-groups">Ad Groups & Assets</TabsTrigger>
                </TabsList>
              </div>
              <div className="flex-1 overflow-y-auto">
                <TabsContent value="general" className="relative h-full">
                  <GeneralInfo
                    // Values
                    fullCampaignName={fullCampaignName}
                    packageName={packageName}
                    dailyBudget={dailyBudget}
                    targetCPA={targetCPA}
                    status={status}
                    locationPositives={locationPositives}
                    locationNegatives={locationNegatives}
                    languagePositives={languagePositives}
                    languageNegatives={languageNegatives}
                    // Callbacks
                    setFullCampaignName={cbSetFullCampaignName}
                    setPackageName={cbSetPackageName}
                    setDailyBudget={cbSetDailyBudget}
                    setTargetCPA={cbSetTargetCPA}
                    setStatus={cbSetStatus}
                    setLocationPositives={cbSetLocationPositives}
                    setLocationNegatives={cbSetLocationNegatives}
                    setLanguagePositives={cbSetLanguagePositives}
                    setLanguageNegatives={cbSetLanguageNegatives}
                    // Other props
                    currentCampaign={currentCampaign}
                  />
                </TabsContent>
                <TabsContent value="ad-groups" className="relative h-full">
                  <ListAdGroupsInfo
                    // Values
                    adGroups={adGroups}
                    adGroupIndex={adGroupIndex}
                    newGroupId={newGroupId}
                    // Callbacks
                    setAdGroups={cbSetAdGroups}
                    setAdGroupIndex={cbSetAdGroupIndex}
                    setNewGroupId={cbSetNewGroupId}
                    addNewAdGroup={cbAddNewAdGroup}
                    updateAdGroup={cbUpdateAdGroup}
                    // Other props
                    currentCampaign={currentCampaign}
                    libraryImages={libraryImages}
                    libraryVideos={libraryVideos}
                    workspaceCode={params.get("workspaceCode") ?? ""}
                    adAccountId={adAccountId}
                    onImageDataUpdate={setLibraryImages}
                    onVideoDataUpdate={setLibraryVideos}
                  />
                </TabsContent>
              </div>
            </Tabs>
          </div>

          {/* Footer - Always visible */}
          <div className="border-t bg-white flex-shrink-0">
            <Separator />
            <DialogFooter className="p-3">
              <Button disabled={!allowSave} onClick={handleUpdate}>
                Update campaign
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm update campaign</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update the campaign {generalInfo.fullCampaignName}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoadingCampaign}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUpdate} disabled={isLoadingCampaign}>
              {isLoadingCampaign ? "Updating..." : "Update Campaign"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};
