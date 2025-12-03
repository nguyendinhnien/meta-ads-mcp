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

import { cn, formatCurrencyUSD, formatTimeAgo, isArrayEqual } from "@/lib/utils";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { GeneralInfo } from "./general-info";
import { ListAdGroupsInfo } from "./list-ad-groups-info";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { CampaignGeneralData, GoogleAdGroupData, GoogleQueueData, GoogleStatus, GoogleCampaignData, GoogleCampaignBudgetBiddingHistoryData } from "@/lib/types-gg";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useJobMonitor } from "@/components/layout/pages/zgg/queue/toast-job-process";
import { InfoIcon } from "lucide-react";
import { useKeys } from "@/providers/keys-provider";

export const PopupCampaign = ({
  open,
  setOpen,
  refreshCampaignList,
  currentCampaign,
  currentEditAdGroup,
  currentEditInputId,
  onEditInputIdComplete,
}: {
  open: boolean,
  setOpen: (open: boolean) => void;
  refreshCampaignList: () => void;
  currentCampaign: GoogleCampaignData | undefined;
  currentEditAdGroup?: GoogleAdGroupData | undefined;
  currentEditInputId?: string | undefined;
  onEditInputIdComplete?: () => void;
}) => {

  const router = useRouter();
  const params = useSearchParams();
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { keys, setKeys } = useKeys();
  const googleAdAccounts = keys?.googleAdAccounts || [];
  const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccountId);
  const currencyCode = googleAdAccount?.currency_code || "USD";

  const {
    isLoading: isLoadingCampaign,
    isError: isErrorCampaign,
    updateGGCampaign,
    getListGGCampaignBudgetBiddingHistory,
  } = useApiGGCampaign();
  const { startMonitoring } = useJobMonitor();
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
  const [editInputId, setEditInputId] = useState<string | undefined>(undefined);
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
  const [campaignBudgetBiddingHistory, setCampaignBudgetBiddingHistory] = useState<GoogleCampaignBudgetBiddingHistoryData[]>([]);
  const [openHistoryDialog, setOpenHistoryDialog] = useState(false);


  const handleChangeTab = (e: any) => {
    setTab(e);
  };


  const handleUpdate = async () => {
    // Fetch history if there are budget or bidding changes
    if (currentCampaign && (generalInfo.dailyBudget !== Number(currentCampaign.campaignBudget.amountMicros) / 1000000 ||
      generalInfo.targetCPA !== Number(currentCampaign.targetCpaMicros) / 1000000)) {
      try {
        const response = await getListGGCampaignBudgetBiddingHistory({
          workspaceCode,
          adAccountId,
          campaignId: currentCampaign.id,
          limit: 3,
        });
        setCampaignBudgetBiddingHistory(response[currentCampaign.id] || []);
      } catch (error) {
        console.error("Error fetching campaign history:", error);
        setCampaignBudgetBiddingHistory([]);
      }
    } else {
      setCampaignBudgetBiddingHistory([]);
    }
    setShowConfirmDialog(true);
  };

  // Generate update description for confirmation dialog
  const generateUpdateDescription = () => {
    if (!currentCampaign) return null;

    const hasBudgetChange = generalInfo.dailyBudget !== Number(currentCampaign.campaignBudget.amountMicros) / 1000000;
    const hasBiddingChange = generalInfo.targetCPA !== Number(currentCampaign.targetCpaMicros) / 1000000;

    if (!hasBudgetChange && !hasBiddingChange) return null;

    const history = campaignBudgetBiddingHistory || [];
    let lastUpdated: string | null = null;
    if (history.length > 0) {
      const latestHistory = [...history].sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })[0];
      lastUpdated = formatTimeAgo(latestHistory.createdAt);
    }

    return {
      fromBudget: hasBudgetChange ? `${(Number(currentCampaign.campaignBudget.amountMicros) / 1000000).toFixed(2)}` : null,
      toBudget: hasBudgetChange ? generalInfo.dailyBudget : null,
      fromBidding: hasBiddingChange ? `${(Number(currentCampaign.targetCpaMicros) / 1000000).toFixed(2)}` : null,
      toBidding: hasBiddingChange ? generalInfo.targetCPA : null,
      lastUpdated,
    };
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

    const responseData = await updateGGCampaign(workspaceCode, adAccountId, {
      [adAccountId]: [{
        id: currentCampaign.id,
        name: generalInfo.fullCampaignName,
        status: generalInfo.status,
        campaignBudget: {
          id: currentCampaign.campaignBudget.id,
          name: generalInfo.fullCampaignName,
          amountMicros: "" + Math.round(generalInfo.dailyBudget * 1000000),
        },
        appId: currentCampaign.appId,
        appStore: currentCampaign.appStore,
        targetCpaMicros: "" + Math.round(generalInfo.targetCPA * 1000000),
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
    // Start monitoring the job
    if (responseData?.job_id) {
      console.log('[Popup Campaign] Starting job monitoring for job_id:', responseData.job_id);
      startMonitoring(responseData.job_id, workspaceCode, adAccountId, {
        onComplete: (job: GoogleQueueData) => {
          toast.success("Campaign updated successfully!");
          refreshCampaignList();
        },
        onFailed: (job: GoogleQueueData) => {
          toast.error("Failed to update campaigns. Please check the queue for details.");
        }
      });
    } else {
      toast.error("Failed to update campaigns. Please try again.");
    }
    // setTimeout(() => {
    //   router.push(
    //     `/gg/queue/?workspaceCode=${workspaceCode}&action=update&adAccountId=${adAccountId}`,
    //   );
    // }, 500);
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
              <div className="flex-1 overflow-hidden min-h-0">
                <TabsContent value="general" className="relative h-full overflow-y-auto">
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
                <TabsContent value="ad-groups" className="relative h-full overflow-hidden">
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
                    currentEditInputId={currentEditInputId}
                    onEditInputIdComplete={onEditInputIdComplete}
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
          {(() => {
            const updateDesc = generateUpdateDescription();
            return updateDesc ? (
              <div className="space-y-2">
                <div className="mt-3">
                  <div className="font-medium mb-2">Changes to be applied:</div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-300">
                          <th className="text-left py-2 px-3 font-medium">From Budget</th>
                          <th className="text-left py-2 px-3 font-medium">To Budget</th>
                          <th className="text-left py-2 px-3 font-medium">From Bidding</th>
                          <th className="text-left py-2 px-3 font-medium">To Bidding</th>
                          <th className="text-left py-2 px-3 font-medium">Last updated</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-gray-200">
                          <td className="py-2 px-3 text-gray-600">
                            {updateDesc.fromBudget ? (
                              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                {updateDesc.fromBudget ? formatCurrencyUSD(Number(updateDesc.fromBudget), true, "en-US", currencyCode) : "-"}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-gray-600">
                            {updateDesc.toBudget ? (
                              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                {updateDesc.toBudget ? formatCurrencyUSD(Number(updateDesc.toBudget), true, "en-US", currencyCode) : "-"}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-gray-600">
                            {updateDesc.fromBidding ? (
                              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                                {updateDesc.fromBidding ? formatCurrencyUSD(Number(updateDesc.fromBidding), true, "en-US", currencyCode) : "-"}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-gray-600">
                            {updateDesc.toBidding ? (
                              <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                                {updateDesc.toBidding ? formatCurrencyUSD(Number(updateDesc.toBidding), true, "en-US", currencyCode) : "-"}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-gray-600 text-xs">
                            <div className="flex items-center gap-1">
                              <span>{updateDesc.lastUpdated || "-"}</span>
                              {campaignBudgetBiddingHistory && campaignBudgetBiddingHistory.length > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setOpenHistoryDialog(true);
                                  }}
                                  className="inline-flex items-center justify-center rounded-full hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                >
                                  <InfoIcon className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null;
          })()}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoadingCampaign}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUpdate} disabled={isLoadingCampaign}>
              {isLoadingCampaign ? "Updating..." : "Update Campaign"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* History Dialog */}
      <AlertDialog open={openHistoryDialog} onOpenChange={setOpenHistoryDialog}>
        <AlertDialogContent className="max-w-[90vw] w-[1200px] max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>Budget & Bidding History</AlertDialogTitle>
            <AlertDialogDescription>
              {currentCampaign?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <th className="px-3 py-2 text-left font-medium text-gray-700">From Budget</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">To Budget</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">From Bidding</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">To Bidding</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-700">Created At</th>
                </tr>
              </thead>
              <tbody>
                {campaignBudgetBiddingHistory.length > 0 ? (
                  [...campaignBudgetBiddingHistory].sort((a, b) => {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                  }).map((item, idx) => {
                    const fromBudget = Number(item.fromBudget);
                    const toBudget = Number(item.toBudget);
                    const fromBidding = Number(item.fromBidding);
                    const toBidding = Number(item.toBidding);

                    return (
                      <tr key={item.id} className={cn("border-b border-gray-100", idx % 2 === 0 && "bg-gray-50")}>
                        <td className="px-3 py-2 text-gray-700">
                          {fromBudget === toBudget ? "-" : formatCurrencyUSD(fromBudget, true, "en-US", currencyCode)}
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          {fromBudget === toBudget ? "-" : formatCurrencyUSD(toBudget, true, "en-US", currencyCode)}
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          {fromBidding === toBidding ? "-" : formatCurrencyUSD(fromBidding, true, "en-US", currencyCode)}
                        </td>
                        <td className="px-3 py-2 text-gray-700">
                          {fromBidding === toBidding ? "-" : formatCurrencyUSD(toBidding, true, "en-US", currencyCode)}
                        </td>
                        <td className="px-3 py-2 text-gray-600 w-[140px]">
                          {item.createdAt}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-3 py-4 text-center text-gray-500">
                      No history found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenHistoryDialog(false)}>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
};
