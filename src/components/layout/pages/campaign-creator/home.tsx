"use client";
import { useEffect, useState, Suspense, useRef } from "react";

import { useSearchParams } from "next/navigation";
import { ConfigurationForm } from "./form";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { Eye, Settings, Database, ChevronDown, ChevronUp, Lightbulb, Edit, PlusIcon, XIcon, Loader2Icon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn, formatCurrency, formatNameCampaign, joinNameCampaign } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ButtonUpdateCampaignModal, ButtonUpdateCampaignModalRef } from "./update-campaign";
import { ButtonUpdateAdsetModal, ButtonUpdateAdsetModalRef } from "./update-adset";
import { AssetBrowser } from "./../campaign-manage/asset-browser";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useKeys } from "@/providers/keys-provider";
import { AssetConfig, DataConfigCreator } from "@/lib/types";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";

export const CampaignCreatorSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  // const searchParams = useSearchParams();
  // const params = new URLSearchParams(searchParams.toString());
  // const workspaceCode = params.get("workspaceCode") ?? "";

  // Refs for the modals
  const buttonUpdateCampaignModalRef = useRef<ButtonUpdateCampaignModalRef>(null);
  const buttonUpdateAdsetModalRef = useRef<ButtonUpdateAdsetModalRef>(null);

  const [openEditDefineCampaigns, setOpenEditDefineCampaigns] = useState(false);
  const [openEditDefineAdsets, setOpenEditDefineAdsets] = useState(false);
  const [dataConfig, setDataConfig] = useState<DataConfigCreator | null>(null);
  const [openAssetBrowser, setOpenAssetBrowser] = useState(false);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [selectAdset, setSelectAdset] = useState<any>(null);
  const [savedAssets, saveSavedAsset] = useState<AssetConfig[]>([]);

  const {
    isLoading: isLoadingCampaign,
    getFbSavedAudiences,
  } = useApiCampaign();

  const searchParams = useSearchParams();

  const params = new URLSearchParams(searchParams.toString());

  const campaignCode = params.get("campaignCode") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const { keys } = useKeys();

  const workspace = keys.workspace;
  const userInfo = keys.userInfo;
  const games = keys?.games ?? [];
  const apps = keys?.apps ?? [];
  const pages = keys?.pages ?? [];
  const countries = keys?.countries ?? [];

  // const adAccounts = userInfo?.manageAdAccounts;

  // const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  // const adAccountId = params.get("adAccountId") ?? "";
  const [fbSavedAudiences, setFbSavedAudiences] = useState<any[]>([]);

  const getFbSavedAudiencesRef = useRef(getFbSavedAudiences);
  // Update the ref when getListCampaigns changes
  useEffect(() => {
    getFbSavedAudiencesRef.current = getFbSavedAudiences;
  }, [getFbSavedAudiences]);

  useEffect(() => {
    if (!adAccountId) return;

    const fetchCampaignAndGatherData = async () => {
      // Get saved audiences
      const fbSavedAudiencesResponse = await getFbSavedAudiencesRef.current({
        workspaceCode,
        adAccountId,
      });
      if (fbSavedAudiencesResponse?.result !== "success") {
        return;
      }
      const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? null;
      setFbSavedAudiences(fbSavedAudiencesData);
    }
    fetchCampaignAndGatherData();

  }, [adAccountId, workspaceCode]);


  const [adSets, setAdSets] = useState(5)
  const [ads, setAds] = useState(20)
  const [isExpanded, setIsExpanded] = useState(true)
  const [tempChangeAccountId, setTempChangeAccountId] = useState(adAccountId);

  const [viewCampaignId, setViewCampaignId] = useState(-1)


  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspace) return;

  const handleSelectAccount = (value: string) => {
    setTempChangeAccountId(value);

    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", value);
    window.history.pushState({}, "", url.toString());
  };

  const isLoading = false;



  const handleUpdateConfig = (data: any) => {

    const newData = {
      ...data,
      adsetConfig: {
        ...data.adsetConfig,
        budgets: data.budgets.length > 0 ? [] : data.adsetConfig.budgets,
      },
    };

    const campaigns = generateCampaigns(newData);
    newData.campaigns = campaigns;
    setDataConfig(newData);

    // Update data Campaign
  }

  const validName = () => {
    const nameParts = dataConfig?.temporaryName.split("|") ?? [];
    if (nameParts.length != 12) {
      return false;
    }
    return true;
  }
  const validDataConfig = () =>
    !!(
      dataConfig?.temporaryName &&
      dataConfig?.storeAppInfo &&
      dataConfig?.pageInfo &&
      dataConfig?.countries.length &&
      dataConfig?.game &&
      validName()
    );

  const generateCampaigns = (data: any) => {
    const camps: any[] = [];
    data?.countries.forEach((country: any, indx: number) => {

      const stt = indx;

      const newCampaign: any = {
        name: data?.temporaryName,
        adsets: [],
        status: "ACTIVE",
      };

      // Update adsets
      if (data?.adsetConfig?.savedAudiences?.length > 0) {
        data?.adsetConfig?.savedAudiences.forEach((audience: any) => {

          if (data?.adsetConfig?.budgets?.length > 0) {
            data?.adsetConfig?.budgets.forEach((budget: number) => {
              newCampaign.adsets.push({
                name: audience.name,
                saved_audience_id: audience.id,
                status: "ACTIVE",
                daily_budget: budget,
              });
            });
          } else {
            newCampaign.adsets.push({
              name: audience.name,
              saved_audience_id: audience.id,
              status: "ACTIVE",
            });
          }
        });
      }

      if (data?.budgets.length > 0) {
        data?.budgets.forEach((budget: any) => {
          newCampaign.daily_budget = budget;
          camps.push({ ...newCampaign });
        });
      } else {
        camps.push({ ...newCampaign });
      }
    });

    // Update Name with index
    const newNameCampaigns = camps.map((camp: any, indx: number) => {
      const n = formatNameCampaign(camp.name.split("|"));
      n.note = n.note + " #" + (indx + 1);
      camp.name = joinNameCampaign(n, 0);
      return { ...camp };
    });


    return newNameCampaigns;
  }

  const handleUpdateStatus = (e: React.MouseEvent, camp: any, i: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dataConfig || !dataConfig.campaigns) return;
    const newCampaigns = [...dataConfig.campaigns];
    newCampaigns[i] = {
      ...newCampaigns[i],
      status: camp.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
    };
    setDataConfig({
      ...dataConfig,
      campaigns: newCampaigns
    });
  }

  const styleName = (name: string) => {
    const nameObj = formatNameCampaign(name.split("|")) as any;
    nameObj.country = `<b>${nameObj.country}</b>`;

    return joinNameCampaign(nameObj, 0);
  }

  const totalAdsets = dataConfig?.campaigns.reduce((acc: number, campaign: any) => {
    if (campaign.adsets) {
      return acc + campaign.adsets.length;
    }
    return acc;
  }, 0);

  const handleCreateGroupAd = () => {
    setOpenAssetBrowser(true);
    setIsNewGroup(true);
  }

  const handleAddAd = (asset: AssetConfig) => {
    if (!dataConfig) return;
    saveSavedAsset((prev) => [...prev, asset]);

    const prevGroups = dataConfig.adGroupConfig?.groups ?? [];
    let updatedGroups: string[][];

    if (isNewGroup) {
      updatedGroups = [...prevGroups, [asset.assetCode]];
      setIsNewGroup(false);
    } else if (prevGroups.length > 0) {
      updatedGroups = prevGroups.map((group: any, idx: number) =>
        idx === prevGroups.length - 1
          ? group.includes(asset.assetCode)
            ? group.filter((assetCode: string) => assetCode !== asset.assetCode)
            : [...group, asset.assetCode]
          : group
      );
    } else {
      updatedGroups = [[asset.assetCode]];
    }

    const newData = {
      ...dataConfig,
      adGroupConfig: {
        ...dataConfig.adGroupConfig,
        groups: updatedGroups,
      },
    };
    newData.campaigns = generateCampaigns(newData);
    setDataConfig(newData);

    // Create temporary data adset
    const currentGroup = updatedGroups[updatedGroups.length - 1];
    const adset: any = { ads: [] };
    currentGroup.forEach((assetCode: string) => {
      adset.ads.push({ creative: { asset_code: assetCode } });
    });
    setSelectAdset(adset);

  };

  const handleShowBrowser = (show: boolean) => {
    setOpenAssetBrowser(show);
    if (!show) {
      setIsNewGroup(false);
      setSelectAdset(null);
    }
  }

  const handleRemoveGroupAd = (index: number) => {
    if (!dataConfig) return;

    const prevGroups = dataConfig.adGroupConfig?.groups ?? [];
    const updatedGroups = prevGroups.filter((_: any, idx: number) => idx !== index);

    const newData = {
      ...dataConfig,
      adGroupConfig: {
        ...dataConfig.adGroupConfig,
        groups: updatedGroups,
      },
    };
    newData.campaigns = generateCampaigns(newData);
    setDataConfig(newData);
  }


  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <Header />

          <div className="p-3 light:bg-gray-50">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
              {/* Left sidebar */}
              <div className="light:bg-white rounded-lg shadow">
                <h2 className="text-lg font-medium mb-4 px-4 pt-4">New Campaign</h2>
                <div className="">
                  <div onClick={() => setViewCampaignId(-1)} className={cn("px-4 py-1 mb-2 flex items-center justify-between cursor-pointer ", viewCampaignId == -1 && "bg-blue-100 dark:bg-gray-800 dark:rounded")}>
                    <div className="flex items-center gap-2">
                      {/* <Database className="h-4 w-4 text-gray-500" /> */}
                      <span className="text-sm">Define All Campaigns</span>
                    </div>
                    <Button
                      disabled={isLoadingCampaign}
                      variant="outline"
                      size="sm"
                      className={cn("flex items-center gap-2", !validDataConfig() && "text-red-500")}
                      // onClick={() => buttonUpdateCampaignModalRef.current?.openModal(true)}
                      onClick={() => setOpenEditDefineCampaigns(true)}
                    >
                      {isLoadingCampaign ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <Edit className="w-4 h-4" />}
                    </Button>
                    {openEditDefineCampaigns && <ButtonUpdateCampaignModal
                      ref={buttonUpdateCampaignModalRef}
                      open={openEditDefineCampaigns}
                      setOpen={setOpenEditDefineCampaigns}
                      countries={countries}
                      games={games}
                      apps={apps}
                      pages={pages}
                      dataConfig={dataConfig}
                      handleUpdateConfig={handleUpdateConfig}
                    />}
                  </div>
                  {dataConfig?.campaigns.map((camp, i) => (
                    <div onClick={() => setViewCampaignId(i)} key={`campaign-bid-${i}`} className={cn("cursor-pointer px-4 py-1 mb-2 flex items-center justify-between", i == viewCampaignId ? "bg-blue-100 dark:bg-gray-800 dark:rounded" : "light:bg-white")}>
                      <div className="flex items-center gap-2">
                        {/* <Database className="h-4 w-4 text-gray-500" /> */}
                        <span className="text-sm" dangerouslySetInnerHTML={{ __html: styleName(camp.name) }}></span>
                      </div>
                      <Switch checked={camp.status == "ACTIVE"} onClick={(e) => handleUpdateStatus(e, camp, i)} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Main content */}
              <div className={cn("col-span-3 space-y-3", !validDataConfig() && "opacity-10 pointer-events-none")} >
                <div className="flex items-top flex-row gap-4">
                  {/* Campaign section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Eye className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                          <CardTitle>Campaign Variations</CardTitle>
                        </div>
                        <Select value={tempChangeAccountId} onValueChange={handleSelectAccount}>
                          <SelectTrigger className="w-[230px] overflow-hidden text-nowrap">
                            <SelectValue placeholder="" />
                          </SelectTrigger>
                          <SelectContent>
                            {workspace.manageAdAccounts?.map((adAccount) => (
                              <SelectItem key={adAccount.id} value={adAccount.id}>
                                {adAccount.name} ({adAccount.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      {/* <h3 className="font-medium mb-2">New CampaignBid Cap</h3> */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">

                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Countries:</span>
                            <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                              {dataConfig?.countries.map((country, indx) => (
                                <Badge key={`country-${country.code}-${indx}`} variant="secondary">{country.name}</Badge>
                              ))}
                            </span>
                          </div>
                          <div className="flex  items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Budgets:</span>
                            <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                              {dataConfig?.budgets.length == 0 && <span >No budgets</span>}
                              {dataConfig?.budgets.map((budget: number, indx) => (
                                <Badge key={`budget-${indx}`} variant="secondary">{formatCurrency(budget, false)}</Badge>
                              ))}
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Platform:</span>
                            <span className="text-sm text-gray-600 flex gap-2">
                              {dataConfig?.storeAppInfo.platform == "iOS" && <><AppleIcon size={18} /> iOS</>}
                              {dataConfig?.storeAppInfo.platform == "Android" && <><GoogleIcon size={16} /> Android</>}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Game:</span>
                            <span className="text-sm text-gray-600">
                              {dataConfig?.game.appName}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">App:</span>
                            <span className="text-sm text-gray-600 truncate">
                              {dataConfig?.storeAppInfo.name}
                            </span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-sm font-medium">•</span>
                            <span className="text-sm font-medium">Page:</span>
                            <span className="text-sm text-gray-600 truncate">
                              {dataConfig?.pageInfo.name}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Configuration section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-full flex items-center gap-2">
                          <Settings className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                          <CardTitle>Configuration</CardTitle>
                        </div>
                        <Checkbox id="restructure" />

                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <label htmlFor="restructure" className="text-sm">Restructure created campaign</label>
                        </div>

                        <div className="mb-0">
                          <span className="text-sm">Create campaigns with:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            id="name"
                            defaultValue="0"
                            className="w-10 text-center text-sm"
                          />
                          <span className="text-sm">AdSets and</span>
                          <Input
                            id="name"
                            defaultValue="0"
                            className="w-10 text-center text-sm"
                          />
                          <span className="text-sm">Ads for each AdSet</span>
                        </div>

                        <div className="text-sm">
                          A total of <span className="font-medium">{adSets}</span> Campaigns, <span className="font-medium">{adSets}</span> AdSets and <span className="font-medium">{ads}</span> Ads will be created
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <div>
                  {/* AdSets and Ads section */}
                  <Card>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center gap-2">
                        <Database className="h-8 w-8 bg-blue-600 text-white p-1 rounded" />
                        <CardTitle>AdSets And Ads - Variations</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="space-y-4">
                        {viewCampaignId > -1 && <>
                          <div className="flex items-start gap-2 bg-blue-50 p-4 rounded-lg">
                            <Lightbulb className="h-5 w-5 text-blue-600 mt-1 flex-shrink-0" />
                            <p className="text-sm">
                              Here, you can toggle through different combinations of AdSets and Ads to customize your campaign. Turn off combinations you don&apos;t like and tailor your advertising strategy to perfection.
                            </p>
                          </div>
                        </>}

                        <Collapsible open={true}>
                          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 light:bg-gray-50 rounded-md">
                            <div className="flex items-center gap-2">
                              <Database className="h-4 w-4 text-blue-600" />
                              <span className="font-medium">New Adset</span>
                              {/* <span className="text-gray-500 text-sm">(AdSet Variations: 1)</span> */}
                            </div>
                            {/* {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} */}
                          </CollapsibleTrigger>

                          <CollapsibleContent>

                            <div className="flex gap-3 pl-2 light:bg-gray-50">
                              <div className="w-2/3 ">
                                {viewCampaignId == -1 &&
                                  <div className="border light:bg-white rounded-lg p-3 mb-3">
                                    <div className="w-full flex items-center justify-between mb-2">
                                      <span className="text-sm font-medium">New AdSet Variations ({totalAdsets})</span>

                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className={cn(dataConfig?.budgets.length == 0 && dataConfig?.adsetConfig?.budgets?.length == 0 && "text-red-500")}
                                        onClick={() => setOpenEditDefineAdsets(true)}
                                      >
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                      {openEditDefineAdsets && <ButtonUpdateAdsetModal
                                        ref={buttonUpdateAdsetModalRef}
                                        open={openEditDefineAdsets}
                                        setOpen={setOpenEditDefineAdsets}
                                        savedAudiences={fbSavedAudiences}
                                        countries={countries}
                                        games={games}
                                        apps={apps}
                                        pages={pages}
                                        dataConfig={dataConfig}
                                        handleUpdateConfig={handleUpdateConfig}
                                      />}
                                    </div>

                                    <div className="grid grid-cols-1 gap-2">
                                      {dataConfig?.adsetConfig?.budgets?.length > 0 && <div className="">
                                        <div className="flex items-start gap-1">
                                          <span className="text-sm">Budgets:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                            {dataConfig?.adsetConfig?.budgets.map((budget: number, indx: number) => (
                                              <Badge key={`budget-${indx}`} variant="secondary">{formatCurrency(budget, false)}</Badge>
                                            ))}
                                          </span>
                                        </div>
                                      </div>}
                                      <div className="">
                                        <div className="flex items-start gap-1">
                                          <span className="text-sm text-nowrap">Saved audiences:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                            {dataConfig?.adsetConfig?.savedAudiences?.map((audience: any, indx: number) => (
                                              <Badge key={`savedAudiences-${indx}`} variant="secondary">{audience.name}</Badge>
                                            ))}
                                            {/* <Badge variant="secondary">MPTE - ZPS - FRESHER | Pokdeng</Badge><Badge variant="secondary">Chinchón | card game segment</Badge><Badge variant="secondary">Chinchón ver 1</Badge> */}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>}

                                {viewCampaignId > -1 && <>
                                  <div className="pt-3 pl-2 light:bg-gray-50 pb-2">
                                    <h3 className="text-sm font-medium mb-0">Variations (3)</h3>
                                  </div>
                                  {Array.from({ length: 3 }).map((_, i) => (
                                    <div key={`adset-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                          <Switch checked />
                                          <span className="text-sm font-medium">New AdSet</span>
                                        </div>

                                      </div>

                                      <div className="flex gap-4">
                                        <div className="flex w-[100px] items-start gap-1">
                                          <span className="text-sm">Budget:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">$10</Badge></span>
                                        </div>
                                        <div className="flex flex-warp items-start gap-1">
                                          <span className="text-sm">Saved audiences:</span>
                                          <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">Chinchón | card game segment</Badge></span>
                                        </div>

                                      </div>
                                    </div>
                                  ))}</>}
                              </div>

                              <div className="w-1/3 ">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-sm font-medium">
                                    Ad Group - <span className="text-gray-500">Variations ({dataConfig?.adGroupConfig?.groups.length ?? 0})</span>
                                  </h4>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleCreateGroupAd}
                                  >
                                    <PlusIcon className="w-4 h-4" />
                                  </Button>
                                </div>

                                {viewCampaignId == -1 && <>
                                  {dataConfig?.adGroupConfig?.groups.map((adGroup: any, i: number) => (
                                    <div key={`ad-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          {/* <Switch checked /> */}
                                          <span className="text-sm font-medium">New Ad Group #{i + 1}</span>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => handleRemoveGroupAd(i)}
                                        >
                                          <XIcon className="w-4 h-4" />
                                        </Button>
                                        {/* <button className="text-sm text-blue-600 flex items-center gap-1">
                                        Show More <ChevronDown className="h-3 w-3" />
                                      </button> */}
                                      </div>

                                      <div className="flex mt-2">
                                        {/* <div className="flex-1">
                                        <div className="space-y-2">
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Name:</span>
                                            <span className="text-sm text-gray-600">New Ad</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Link URL:</span>
                                            <span className="text-sm text-gray-600 truncate">http://theopt...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Pixel:</span>
                                            <span className="text-sm text-gray-600 truncate">630572961445...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Facebook Page:</span>
                                            <span className="text-sm text-gray-600">3089...</span>
                                          </div>
                                        </div>
                                      </div> */}
                                        <div className="flex gap-2">
                                          {adGroup.map((assetCode: string, j: number) => {
                                            const asset = savedAssets.find((asset) => asset.assetCode == assetCode);
                                            if (!asset) return null;
                                            const thumbImage = asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
                                            return (
                                              <div key={`ad-${i}-${j}`} className="w-12 h-12 bg-gray-200 rounded flex-shrink-0">
                                                <img src={thumbImage} alt="Ad preview" className="w-full h-full object-cover rounded" />
                                              </div>
                                            )
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </>}
                                {viewCampaignId > -1 && <>
                                  {Array.from({ length: 2 }).map((_, i) => (
                                    <div key={`ad-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <Switch checked />
                                          <span className="text-sm font-medium">New Ad Group #{i + 1}</span>
                                        </div>
                                        {/* <Button
                                          variant="ghost"
                                          size="sm"
                                        >
                                          <XIcon className="w-4 h-4" />
                                        </Button> */}
                                        {/* <button className="text-sm text-blue-600 flex items-center gap-1">
                                        Show More <ChevronDown className="h-3 w-3" />
                                      </button> */}
                                      </div>

                                      <div className="flex mt-2">
                                        {/* <div className="flex-1">
                                        <div className="space-y-2">
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Name:</span>
                                            <span className="text-sm text-gray-600">New Ad</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Link URL:</span>
                                            <span className="text-sm text-gray-600 truncate">http://theopt...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Pixel:</span>
                                            <span className="text-sm text-gray-600 truncate">630572961445...</span>
                                          </div>
                                          <div className="flex items-start gap-1">
                                            <span className="text-sm">Facebook Page:</span>
                                            <span className="text-sm text-gray-600">3089...</span>
                                          </div>
                                        </div>
                                      </div> */}
                                        <div className="flex gap-2">
                                          <div className="w-12 h-12 light:bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-11.fna.fbcdn.net/v/t45.1600-4/476278784_120213975390280705_923284810709447616_n.png?_nc_cat=105&ccb=1-7&_nc_ohc=pcMRScYw2mUQ7kNvwFwnPiw&_nc_oc=AdlLy2SEl63ONJ7cuBB_aaRKmZudOQuGmQbdtzGHCyLNsgdeF_lJ-JesMg3KBW5kyqs&_nc_zt=1&_nc_ht=scontent.fsgn2-11.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=4c02d7&_nc_sid=58080a&oh=00_AfG5UjtLCFbE0OQxsUVPPgNi7kHOnt7SWK4T_0AFLyroHg&oe=68028355" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 light:bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-4.fna.fbcdn.net/v/t15.13418-10/485039517_1177219850472226_5576381057960095426_n.jpg?_nc_cat=101&ccb=1-7&_nc_ohc=s_BMXghOjh0Q7kNvwFKCdBk&_nc_oc=AdnIXU6C8MBjNyjVgz6LtQ4ISKqtKmI8x7l3B3XyXRIE0NxWx7fD2UQnCqRdCN5P3YM&_nc_zt=23&_nc_ht=scontent.fsgn2-4.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfFTwplU6CU-lBTxo-j0uFUxXms8U2NrjiBTK979GXynWw&oe=68028732" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                          <div className="w-12 h-12 light:bg-gray-200 rounded flex-shrink-0">
                                            <img src="https://scontent.fsgn2-8.fna.fbcdn.net/v/t15.13418-10/481666295_508455222088565_3620879563336137060_n.jpg?_nc_cat=102&ccb=1-7&_nc_ohc=b7S5Sau6yPgQ7kNvwGqweqY&_nc_oc=Adln6F6SNw5hlo0-xCyrlWJJy_XsdTpK2eyt4plWFDKy8ieNEOSbuTIA8Gq04kUqs3c&_nc_zt=23&_nc_ht=scontent.fsgn2-8.fna&edm=ANIILHsEAAAA&_nc_gid=popEjrmHXVMqSPZC9-PQWg&stp=c0.5000x0.5000f_dst-emg0_p64x64_q75_tt6&ur=1727f7&_nc_sid=58080a&oh=00_AfHMyWOsHqciN_iG7pRM5r-KCxqCxjuP4GBF3OnFvIqnvQ&oe=680270EB" alt="Ad preview" className="w-full h-full object-cover rounded" />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </>}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      <AssetBrowser
        open={openAssetBrowser}
        setOpen={handleShowBrowser}
        handleAddAd={handleAddAd}
        selectAdset={selectAdset}
      />
    </>
  );
}
