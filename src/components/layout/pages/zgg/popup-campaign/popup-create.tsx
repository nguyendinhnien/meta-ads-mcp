import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

import { isArrayEqual } from "@/lib/utils";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

import { GeneralInfo } from "./general-info";
import { ListAdGroupsInfo } from "./list-ad-groups-info";
import { ImageLibrary } from "../common/image-library";
import { VideoLibrary } from "../common/video-library";

import { useApiGGCampaign } from "@/lib/hooks/use-api-gg-campaign";
import { CampaignGeneralData, GoogleAdGroupData, GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import { useSearchParams } from "next/navigation";
import { ImageIcon, VideoIcon, FileTextIcon, XIcon } from "lucide-react";

export const PopupCampaign = ({
  open,
  setOpen,
  refreshCampaignList,
  currentCampaign,
}: {
    open: boolean,
  setOpen: (open: boolean) => void;
  refreshCampaignList: () => void;
  currentCampaign: GoogleCampaignData | undefined;
}) => {

  const params = useSearchParams();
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
    setAdGroupIndex(value);
  };
  const cbSetAdGroups = (value: GoogleAdGroupData[]) => {
    setAdGroups(value);
  };
  const cbAddNewAdGroup = () => {
    const newAdGroup: GoogleAdGroupData = {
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
      },
      metrics: null,
      lastUpdated: "",
    };
    const newAdGroups = [...adGroups, newAdGroup];
    setAdGroups(newAdGroups);
    setNewGroupId(newGroupId - 1);
    setAdGroupIndex("" + (newAdGroups.length - 1));
  };
  const cbUpdateAdGroup = (index: number, adGroupInfo: GoogleAdGroupData) => {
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
  const [activeTab, setActiveTab] = useState("content"); // right, content, images, videos
  const [allowSave, setAllowSave] = useState(true);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Library states
  const [libraryImages, setLibraryImages] = useState<any[]>([]);
  const [libraryVideos, setLibraryVideos] = useState<any[]>([]);
  const [selectedVideoToPlay, setSelectedVideoToPlay] = useState<string | null>(null);
  const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
  const [uploadVideoDrawerOpen, setUploadVideoDrawerOpen] = useState(false);

  // Current ad group selected images/videos
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<string[]>([]);


  const handleChangeTab = (e: any) => {
    setTab(e);
  };

  // Library handlers
  const handleImageSelect = (image: any) => {
    // Check if image is already selected by resource_name
    if (selectedImages.includes(image.resource_name)) {
      // If already selected, unselect it
      setSelectedImages(prev => prev.filter(img => img !== image.resource_name));
      return;
    }

    // Check if max images limit reached
    if (selectedImages.filter(img => img.trim().length > 0).length >= 20) {
      console.error("Maximum 20 images allowed");
      return;
    }

    // Add the selected image resource_name to the images array
    setSelectedImages(prev => [...prev, image.resource_name]);
  };

  const handleVideoSelect = (video: any) => {
    // Check if video is already selected by resource_name
    if (selectedVideos.includes(video.resource_name)) {
      // If already selected, unselect it
      setSelectedVideos(prev => prev.filter(v => v !== video.resource_name));
      return;
    }

    // Check if max videos limit reached
    if (selectedVideos.filter(v => v.trim().length > 0).length >= 20) {
      console.error("Maximum 20 videos allowed");
      return;
    }

    // Add the selected video resource_name to the videos array
    setSelectedVideos(prev => [...prev, video.resource_name]);
  };

  const openYouTubeVideo = (youtubeVideoId: string) => {
    setSelectedVideoToPlay(youtubeVideoId);
  };

  const closeVideoPlayer = () => {
    setSelectedVideoToPlay(null);
  };

  // Tab switching functions
  const handleSwitchToImagesTab = () => {
    setActiveTab("images");
  };

  const handleSwitchToVideosTab = () => {
    setActiveTab("videos");
  };

  const handleUpdate = () => {
    const updateCampaign = async () => {
      if (currentCampaign === undefined) return;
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
          lastUpdated: "",
        }]
      });
      console.log(responseData);
      setOpen(false);
      refreshCampaignList();
    };
    updateCampaign();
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

      // Set first ad group as selected if available
      if (adGroups.length > 0) {
        setAdGroupIndex("0");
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
  }, [currentCampaign]);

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

  // Sync selected images/videos with current ad group
  useEffect(() => {
    if (adGroups.length > 0 && adGroupIndex !== "0") {
      const currentAdGroup = adGroups[parseInt(adGroupIndex)];
      if (currentAdGroup) {
        // Extract image resource names from current ad group
        const imageResourceNames = currentAdGroup.ad.images || [];

        // Extract video resource names from current ad group
        const videoResourceNames = currentAdGroup.ad.youtubeVideos || [];

        setSelectedImages(imageResourceNames);
        setSelectedVideos(videoResourceNames);
      }
    } else {
      setSelectedImages([]);
      setSelectedVideos([]);
    }
  }, [adGroupIndex, adGroups]);

  // Update ad group when selected images/videos change
  useEffect(() => {
    if (adGroups.length > 0 && adGroupIndex !== "0") {
      const currentAdGroupIndex = parseInt(adGroupIndex);
      const updatedAdGroups = [...adGroups];
      const currentAdGroup = updatedAdGroups[currentAdGroupIndex];

      if (currentAdGroup) {
        // Update the ad group with resource names only
        updatedAdGroups[currentAdGroupIndex] = {
          ...currentAdGroup,
          ad: {
            ...currentAdGroup.ad,
            images: selectedImages,
            youtubeVideos: selectedVideos
          }
        };

        setAdGroups(updatedAdGroups);
      }
    }
  }, [selectedImages, selectedVideos, adGroupIndex, adGroups]);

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
      adGroup => adGroup.adGroupName !== "" && adGroup.ad.descriptions.length >= 1 && adGroup.ad.headlines.length >= 2
        && adGroup.ad.descriptions.every(description => description !== "") && adGroup.ad.headlines.every(headline => headline !== "")
    );
    const hasChangeAdGroups = listAdGroupsInfo.length != (currentCampaign?.adGroups?.length ?? 0)
      || listAdGroupsInfo.some((adGroup, index) => {
        const originalAdGroup = currentCampaign?.adGroups?.[index];
        if (!originalAdGroup) return true; // New ad group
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
    // console.log("set Allow Save false");
    setAllowSave(false);

  }, [generalInfo, listAdGroupsInfo, currentCampaign]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className={tab === "ad-groups" ? "mx-auto max-h-[90vh] w-[90vw] overflow-hidden p-0 sm:max-w-9/10" : "max-w-[425px] sm:max-w-[625px]"}
      >
        <div className="flex h-[90vh]">
          {/* Main Form Content */}
          <div className={tab === "ad-groups" ? "w-1/3 flex flex-col h-full" : "w-full flex flex-col h-full"}>
            <div className="p-6 border-b bg-white flex-shrink-0">
              <DialogHeader>
                <DialogTitle>Campaign</DialogTitle>
                <DialogDescription>
                  {currentCampaign !== undefined ? currentCampaign.name : "Create new Google Ads campaign here."}
                </DialogDescription>
              </DialogHeader>
              <Tabs value={tab} onValueChange={handleChangeTab} className="w-fullX mt-2 flex flex-col justify-start gap-2 h-[75vh] overflow-y-auto">
                <div className="flex items-center justify-between px-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="general">General</TabsTrigger>
                    <TabsTrigger value="ad-groups">Ad Groups & Assets</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="general" className="relative">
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
          <TabsContent value="ad-groups" className="relative">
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
                    onSwitchToImagesTab={handleSwitchToImagesTab}
                    onSwitchToVideosTab={handleSwitchToVideosTab}
            />
          </TabsContent>
              </Tabs>
              <Separator className="my-2" />
              <DialogFooter className="mt-auto">
                <Button disabled={!allowSave} onClick={handleUpdate}>
                  Update campaign
                </Button>
              </DialogFooter>
            </div>
          </div>

          {/* Right Side Panel with Tabs */}
          {tab === "ad-groups" && <div className="w-2/3 border-l bg-gray-50 flex flex-col h-full">
            <div className="p-4 border-b bg-white flex-shrink-0">
              <div className="flex space-x-1">
                <button
                  onClick={() => setActiveTab("content")}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "content"
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                >
                  <FileTextIcon className="w-4 h-4" />
                  Content Generator
                </button>
                <button
                  onClick={() => setActiveTab("images")}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "images"
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  Image Library
                </button>
                <button
                  onClick={() => setActiveTab("videos")}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === "videos"
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                >
                  <VideoIcon className="w-4 h-4" />
                  Video Library
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-hidden">
              {activeTab === "images" && (
                <div className="h-full flex flex-col">
                  <div className="flex-1 overflow-y-auto p-4">
                    <ImageLibrary
                      workspaceCode={params.get("workspaceCode") ?? ""}
                      adAccountId={adAccountId}
                      selectedImages={selectedImages}
                      onImageSelect={handleImageSelect}
                      onUploadClick={() => setUploadDrawerOpen(true)}
                      maxImages={20}
                      onImageDataUpdate={setLibraryImages}
                    />
                  </div>
                </div>
              )}

              {activeTab === "content" && (
                <div className="h-full overflow-y-auto p-4">
                  {/* {renderContentGenerator()} */}
                </div>
              )}

              {activeTab === "videos" && (
                <div className="h-full overflow-y-auto p-4">
                  <VideoLibrary
                    workspaceCode={params.get("workspaceCode") ?? ""}
                    adAccountId={adAccountId}
                    selectedVideos={selectedVideos}
                    onVideoSelect={handleVideoSelect}
                    onUploadClick={() => setUploadVideoDrawerOpen(true)}
                    onVideoPlay={openYouTubeVideo}
                    maxVideos={20}
                    onVideoDataUpdate={setLibraryVideos}
                  />
                </div>
              )}
            </div>
          </div>
          }
        </div>
      </DialogContent>

      {/* Inline YouTube Video Player */}
      {selectedVideoToPlay && (
        <Dialog open={!!selectedVideoToPlay} onOpenChange={() => closeVideoPlayer()}>
          <DialogContent className="max-w-4xl max-h-[80vh] p-5">
            <DialogHeader>
              <DialogTitle>YouTube Video Player</DialogTitle>
            </DialogHeader>
            <div className="relative">
              {/* Close button */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-16 right-2 z-10 bg-black bg-opacity-50 text-white hover:bg-black hover:bg-opacity-70"
                onClick={closeVideoPlayer}
              >
                <XIcon className="w-4 h-4" />
              </Button>

              {/* YouTube iframe */}
              <div className="aspect-video w-full">
                <iframe
                  src={`https://www.youtube.com/embed/${selectedVideoToPlay}?autoplay=1&rel=0`}
                  title="YouTube video player"
                  frameBorder="2"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
};
