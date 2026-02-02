"use client";
import { useEffect, useState, Suspense, useRef } from "react";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { EyeIcon, PlusIcon, XIcon, Loader2Icon, CheckCircle2Icon, SlashIcon, EditIcon, LightbulbIcon, SettingsIcon, DatabaseIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn, formatCurrency, formatNameCampaign, getCurrentDomain, joinNameCampaign, randomString } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ButtonUpdateCampaignModal, ButtonUpdateCampaignModalRef } from "./update-campaign";
import { ButtonUpdateAdsetModal, ButtonUpdateAdsetModalRef } from "./update-adset";
import { AssetBrowser } from "./../campaign-manage/asset-browser";
import { CreateQueue } from "@/components/layout/pages/campaign-manage/create-queue";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { useRouter } from "next/navigation";
import { ObjectiveBadge } from "@/components/custom/objective-badge";


import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { EditGroupAd } from "./edit-group-ad";
import { ButtonClearDrafts } from "./clear-drafts";

import { useKeys } from "@/providers/keys-provider";
import { AssetConfig, DataConfigCreator, QueueGroupConfig } from "@/lib/types";
import { useApiCampaign } from "@/lib/hooks/use-api-campaign";
import { EditCampaign } from "./edit-campaign";
import { EditAdset } from "./edit-adset";
import HoverZoomImage from "@/components/custom/hover-zoom-image";
import { FeaturesConst } from "@/constants/build-config";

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
  const router = useRouter();
  const { keys, setKeys } = useKeys();

  const limits = keys?.limits ?? [];
  const limitBudgetCampaignInput = (Number(limits?.find(l => l.code === 'campaign_budget')?.maxValue) ?? 20000) / 100;
  const limitBudgetAdsetInput = (Number(limits?.find(l => l.code === 'adset_budget')?.maxValue) ?? 20000) / 100;


  // Refs for the modals
  const buttonUpdateCampaignModalRef = useRef<ButtonUpdateCampaignModalRef>(null);
  const buttonUpdateAdsetModalRef = useRef<ButtonUpdateAdsetModalRef>(null);

  const [openEditDefineCampaigns, setOpenEditDefineCampaigns] = useState(false);
  const [openEditDefineAdsets, setOpenEditDefineAdsets] = useState(false);
  const [dataConfig, setDataConfig] = useState<DataConfigCreator | null>(keys?.creator ?? null);
  const [openAssetBrowser, setOpenAssetBrowser] = useState(false);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [selectedAdGroup, setSelectedAdGroup] = useState(-1);
  const [defaultAssetsSelected, setDefaultAssetsSelected] = useState<AssetConfig[]>([]);
  const [selectAdset, setSelectAdset] = useState<any>(null);
  // const [savedAssets, saveSavedAsset] = useState<AssetConfig[]>([]);

  // const [openEditCampaign, setOpenEditCampaign] = useState(false);
  const [campaignIndex, setCampaignIndex] = useState<number>(-1);
  const [adsetIndex, setAdsetIndex] = useState<number>(-1);


  const [openEditGroupAd, setOpenEditGroupAd] = useState(false);
  const [groupAd, setGroupAd] = useState<any>(null);
  const [groupAdIndex, setGroupAdIndex] = useState<number>(-1);
  const [openCopyDialog, setOpenCopyDialog] = useState(false);
  const { isLoading: isLoadingQueue, doCreateQueueFacebook, getQueueGroup } = useApiQueue();

  const [restructureMode, setRestructureMode] = useState<string>(keys?.creator?.restructureMode ?? '');

  const handleRestructure = (checked: boolean) => {
    // setRestructure(checked === true);
    let mode = '';
    if (checked === false) {
      setRestructureMode('');
    } else {
      if (restructureMode == '') {
        setRestructureMode('A');
        mode = 'A';
      }
    }

    setupRestructure(mode);
  }
  const handleRestructureMode = (mode: string) => {
    setRestructureMode(mode);
    setupRestructure(mode);
  }

  const setupRestructure = (mode: string) => {

    const newData: any = {
      ...dataConfig,
      restructureMode: mode,
    };
    const campaigns = generateCampaigns(mode, newData);
    newData.campaigns = campaigns;
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData },
    }));
    if (mode != '') {
      toast.success("Campaigns have been restructured!");
    } else {
      toast.warning("Campaigns have been restructured to default!");
    }

  }


  const {
    isLoading: isLoadingCampaign,
    getFbSavedAudiences,
  } = useApiCampaign();

  const searchParams = useSearchParams();

  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const idQueueGroup = parseInt(params.get("id") ?? "0");


  const workspace = keys.workspace;
  const userInfo = keys.userInfo;
  const games = keys?.games ?? [];
  // const apps = keys?.apps ? keys.apps.filter((app) => app.workspaceCode === workspaceCode) : [];
  // const pages = keys?.pages ? keys.pages.filter((page) => page.workspaceCode === workspaceCode) : [];
  const apps = keys?.apps ?? [];
  const pages = keys?.pages ?? [];

  const countries = keys?.countries ?? [];

  const filteredCountries =
    countries.filter(
      (country: any) =>
        workspace?.manageCountries.includes(country.code)
    );


  const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];
  const filteredGames =
    Array.isArray(games) &&
      Array.isArray(workspace?.manageGames)
      // && Array.isArray(userManageGames)
      ? games.filter(
        (game: any) =>
          workspace.manageGames.includes(game.appNameID)
        // && userManageGames.includes(game.appNameID)
      )
      : [];


  const userManageApps = userInfo?.permission.admin ? workspace?.manageApps : userInfo?.manageApps ?? [];

  const filteredApps = Array.isArray(apps) && Array.isArray(workspace?.manageApps)
    // && Array.isArray(userManageApps)
    ? apps.filter((app: any) =>
      (workspace.manageApps.includes(app.applicationId) || workspace.manageApps.includes(app.appCode))
      // && userManageApps.includes(app.applicationId)
    )
    : [];

  const userManagePages = userInfo?.permission.admin ? workspace?.managePages : userInfo?.managePages ?? [];

  const filteredPages = Array.isArray(pages) && Array.isArray(workspace?.managePages)
    // && Array.isArray(userManagePages)
    ? pages.filter((page: any) =>
      workspace.managePages.includes(page.pageId)
      // && userManagePages.includes(page.pageId)
    )
    : [];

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


  // const [isExpanded, setIsExpanded] = useState(true)
  const [tempChangeAccountId, setTempChangeAccountId] = useState(adAccountId);

  const [viewCampaignId, setViewCampaignId] = useState(-1)




  const [queueGroup, setQueueGroup] = useState<QueueGroupConfig | null>(null);

  useEffect(() => {

    if (idQueueGroup <= 0) return;

    const fetchList = async () => {
      const responseData = await getQueueGroup({
        idQueueGroup
      });
      const queueGroup = responseData?.queueGroup;
      if (queueGroup) {
        setQueueGroup(queueGroup);
      }

      const dataConfig = responseData?.dataConfig;
      setDataConfig(dataConfig);
      if (dataConfig?.restructureMode) {
        setRestructureMode(dataConfig.restructureMode);
        setupRestructure(dataConfig.restructureMode);
      } else {
        setRestructureMode('');
      }

    };
    fetchList();

  }, [idQueueGroup]);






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
        budgets: data.budgets.length > 0 ? [] : data?.adsetConfig?.budgets ?? [],
      },
    };

    const campaigns = generateCampaigns(restructureMode, newData);

    // Update optimizationGoal
    const newCampaigns = campaigns.map((campaign: any) => ({
      ...campaign,
      optimization_goal: data.optimizationGoal || "APP_INSTALLS",
    }));

    // console.log("newCampaigns", newCampaigns);

    newData.campaigns = newCampaigns;
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData },
    }));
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
      dataConfig?.countries?.length &&
      dataConfig?.game &&
      validName()
    );


  const handleUpdateStatus = (e: React.MouseEvent, camp: any, i: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dataConfig || !dataConfig.campaigns) return;
    const newCampaigns = [...dataConfig.campaigns];
    newCampaigns[i] = {
      ...newCampaigns[i],
      status: camp.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
    };

    const newData = {
      ...dataConfig,
      campaigns: newCampaigns
    }
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }
  const handleOpenEditCampaign = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();

    setCampaignIndex(index);
  }
  const handleOpenEditAdset = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setAdsetIndex(index);
  }
  const handleUpdateCampaign = (data: any) => {
    if (!dataConfig || !dataConfig.campaigns) return;
    const newCampaigns = [...dataConfig.campaigns];
    newCampaigns[campaignIndex].nameObj.note = data.customName;
    newCampaigns[campaignIndex].name = joinNameCampaign(newCampaigns[campaignIndex].nameObj, 0);

    const newData = {
      ...dataConfig,
      campaigns: newCampaigns
    };
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }
  const handleUpdateAdset = (data: any) => {
    if (!dataConfig || !dataConfig.campaigns) return;
    const newCampaigns = [...dataConfig.campaigns];
    newCampaigns[viewCampaignId].adsets[adsetIndex].name = data.name;

    const newData = {
      ...dataConfig,
      campaigns: newCampaigns
    };
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }

  const styleName = (name: string) => {
    const nameObj = formatNameCampaign(name.split("|")) as any;
    nameObj.country = `<b>${nameObj.country}</b>`;

    return joinNameCampaign(nameObj, 0);
  }

  const totalCampaigns = dataConfig?.campaigns?.filter((campaign: any) => campaign.status == "ACTIVE")?.length ?? 0;
  const totalCampaignBudget = dataConfig?.campaigns
    ?.filter((campaign: any) => campaign.status === "ACTIVE")
    ?.reduce((acc: number, campaign: any) => acc + (campaign.daily_budget || 0), 0) ?? 0;

  const totalAdsets = dataConfig?.campaigns?.filter((campaign: any) => campaign.status == "ACTIVE").reduce((acc: number, campaign: any) => {
    if (campaign.adsets) {
      return acc + campaign.adsets.filter((adset: any) => adset.status == "ACTIVE")?.length;
    }
    return acc;
  }, 0);

  // Calculate total ad set budget (sum of all active adset daily budgets)
  const totalAdsetBudget =
    dataConfig?.campaigns
      ?.filter((campaign: any) => campaign.status === "ACTIVE")
      ?.reduce((acc: number, campaign: any) => {
        if (campaign.adsets) {
          return (
            acc +
            campaign.adsets
              .filter((adset: any) => adset.status === "ACTIVE")
              .reduce(
                (adsetAcc: number, adset: any) =>
                  adsetAcc + (adset.daily_budget || 0),
                0
              )
          );
        }
        return acc;
      }, 0) ?? 0;

  const totalDailyBudget = totalCampaignBudget + totalAdsetBudget;

  // const totalAdsetGroup = (dataConfig?.adsetConfig?.budgets?.length || 1) * (dataConfig?.adsetConfig?.savedAudiences?.length || 1);
  // const totalAdGroups = dataConfig?.adGroupConfig?.groups?.length || 1;

  const totalAds = dataConfig?.campaigns?.filter((campaign: any) => campaign.status == "ACTIVE").reduce((acc: number, campaign: any) => {
    if (campaign.adsets) {
      return acc + campaign.adsets.filter((adset: any) => adset.status == "ACTIVE").reduce((adAcc: number, adset: any) => {
        if (adset.adGroups) {
          return adAcc + adset.adGroups.reduce((groupAcc: number, group: any) => {
            if (group.assets) {
              return groupAcc + group.assets?.length;
            }
            return groupAcc;
          }, 0);
        }
        /* if (adset.ads) {
          return adAcc + adset.ads.length;
        } */
        return adAcc;
      }, 0);
    }
    return acc;
  }, 0);

  const handleCreateGroupAd = () => {
    setOpenAssetBrowser(true);
    setIsNewGroup(true);
    setSelectedAdGroup(-1);
    setDefaultAssetsSelected([]);
  }

  const handleAddMoreAd = (indx: number) => {
    setOpenAssetBrowser(true);
    setSelectedAdGroup(indx);
    setDefaultAssetsSelected(dataConfig?.adGroupConfig?.groups[indx]?.dataAssets ?? []);
  }

  const handleRemoveAd = (i: number, j: number) => {
    if (!dataConfig) return;
    const updatedGroups = [...(dataConfig.adGroupConfig?.groups ?? [])];
    const currentGroup = updatedGroups[i];
    if (currentGroup) {
      currentGroup.assets.splice(j, 1);
      currentGroup.dataAssets.splice(j, 1);
      updatedGroups[i] = currentGroup;
    }
    if (currentGroup.assets.length == 0) {
      updatedGroups.splice(i, 1);
    }
    const newData = {
      ...dataConfig,
      adGroupConfig: {
        ...dataConfig.adGroupConfig,
        groups: updatedGroups,
      },
    };
    newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }

  const handleAddAds = (assets: AssetConfig[]) => {
    if (!dataConfig || assets.length == 0) {
      toast.error("No assets selected");
      return;
    }

    if (selectedAdGroup > -1) {
      const updatedGroups = [...(dataConfig.adGroupConfig?.groups ?? [])];
      const currentGroup = updatedGroups[selectedAdGroup];
      if (currentGroup) {
        currentGroup.assets = assets.map(asset => asset.assetCode);
        currentGroup.dataAssets = assets;
        /* currentGroup.assets.push(...assets.map(asset => asset.assetCode));
        currentGroup.dataAssets.push(...assets);
        // Remove duplicates
        currentGroup.assets = Array.from(new Set(currentGroup.assets));
        currentGroup.dataAssets = Array.from(new Set(currentGroup.dataAssets)); */
        updatedGroups[selectedAdGroup] = currentGroup;
      }
      const newData = {
        ...dataConfig,
        adGroupConfig: {
          ...dataConfig.adGroupConfig,
          groups: updatedGroups,
        },
      };
      newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];
      setDataConfig(newData);

      // save to local storage
      setKeys((prev) => ({
        ...prev,
        creator: { ...newData }
      }));


    } else {
      const prevGroups = dataConfig.adGroupConfig?.groups ?? [];
      let updatedGroups: { name: string; assets: string[], dataAssets: any[], titles: string[], bodies: string[], callToAction: string }[] = [];

      const totalGroups = prevGroups.length;
      // Generate a unique name for the new Ad Group
      const baseName = "Ad Group";
      let name = `${baseName} #${totalGroups + 1}`;
      let suffix = totalGroups + 1;
      // Loop to ensure the name is unique among prevGroups
      while (prevGroups.some((group: any) => group.name === name)) {
        suffix += 1;
        name = `${baseName} #${suffix}`;
      }

      updatedGroups = [...prevGroups, { name, assets: assets.map(asset => asset.assetCode), dataAssets: assets, titles: [], bodies: [], callToAction: "" }];

      const newData = {
        ...dataConfig,
        adGroupConfig: {
          ...dataConfig.adGroupConfig,
          groups: updatedGroups.filter((group) => group.assets.length > 0),
          // groups: updatedGroups,
        },
      };
      newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];
      setDataConfig(newData);

      // save to local storage
      setKeys((prev) => ({
        ...prev,
        creator: { ...newData }
      }));

      // Create temporary data adset
      const latestGroup = updatedGroups[updatedGroups.length - 1];
      const adsetTemporary: any = { ads: [] };
      latestGroup.assets.forEach((assetCode: string) => {
        adsetTemporary.ads.push({ creative: { asset_code: assetCode } });
      });
      setSelectAdset(adsetTemporary);
    }
  }

  const handleAddAd = (asset: AssetConfig) => {
    if (!dataConfig) return;


    const prevGroups = dataConfig.adGroupConfig?.groups ?? [];
    let updatedGroups: { name: string; assets: string[], dataAssets: any[], titles: string[], bodies: string[], callToAction: string }[] = [];

    const totalGroups = prevGroups.length;


    if (isNewGroup) {
      // Generate a unique name for the new Ad Group
      const baseName = "Ad Group";
      let name = `${baseName} #${totalGroups + 1}`;
      let suffix = totalGroups + 1;
      // Loop to ensure the name is unique among prevGroups
      while (prevGroups.some((group: any) => group.name === name)) {
        suffix += 1;
        name = `${baseName} #${suffix}`;
      }

      updatedGroups = [...prevGroups, { name, assets: [asset.assetCode], dataAssets: [asset], titles: [], bodies: [], callToAction: "" }];
      setIsNewGroup(false);
      toast.success("Create new Ad Group and add asset successfully");
    } else if (prevGroups.length > 0) {
      prevGroups.map((group: any, idx: number) => {
        if (idx === prevGroups.length - 1) {
          if (group.assets.includes(asset.assetCode)) {
            toast.success("Remove asset successfully");
          } else {
            toast.success("Add asset successfully");
          }
        }
      });
      updatedGroups = prevGroups.map((group: any, idx: number) =>
        idx === prevGroups.length - 1
          ? group.assets.includes(asset.assetCode)
            ? { ...group, assets: group.assets.filter((assetCode: string) => assetCode !== asset.assetCode), dataAssets: group.dataAssets.filter((a: AssetConfig) => a.assetCode !== asset.assetCode), titles: [...group.titles], bodies: [...group.bodies], callToAction: group.callToAction }
            : { ...group, assets: [...group.assets, asset.assetCode], dataAssets: [...group.dataAssets, asset], titles: [...group.titles], bodies: [...group.bodies], callToAction: group.callToAction }
          : group
      );

    } else {
      updatedGroups = [{ name: `Ad Group #${totalGroups + 1}`, assets: [asset.assetCode], dataAssets: [asset], titles: [], bodies: [], callToAction: "" }];
      toast.success("Add asset successfully");
    }

    // check last group empty or not
    if (updatedGroups.length > 0 && updatedGroups[updatedGroups.length - 1].assets.length == 0) {
      setIsNewGroup(true);
    }

    const newData = {
      ...dataConfig,
      adGroupConfig: {
        ...dataConfig.adGroupConfig,
        groups: updatedGroups.filter((group) => group.assets.length > 0),
        // groups: updatedGroups,
      },
    };
    newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));

    // Create temporary data adset
    const latestGroup = updatedGroups[updatedGroups.length - 1];
    const adsetTemporary: any = { ads: [] };
    latestGroup.assets.forEach((assetCode: string) => {
      adsetTemporary.ads.push({ creative: { asset_code: assetCode } });
    });
    setSelectAdset(adsetTemporary);

  };

  const handleShowBrowser = (show: boolean) => {
    setOpenAssetBrowser(show);
    if (!show) {
      setIsNewGroup(false);
      setSelectAdset(null);
      setSelectedAdGroup(-1);
      setDefaultAssetsSelected([]);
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
    newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }
  const handleShowEditGroupAd = (index: number) => {

    setOpenEditGroupAd(true);

    setGroupAdIndex(index);
    setDefaultAssetsSelected(dataConfig?.adGroupConfig?.groups[index]?.dataAssets ?? []);
    setGroupAd(dataConfig?.adGroupConfig?.groups[index]);

  }
  const handleEditGroupAd = (updatedGroupAd: any, applyAll: boolean = false) => {
    if (!dataConfig) return;

    const prevGroups = dataConfig.adGroupConfig?.groups ?? [];

    const { name, ...otherProps } = updatedGroupAd;

    const groups = prevGroups.map((group: any, idx: number) => {
      if (idx === groupAdIndex) return { ...group, ...otherProps, name };
      return applyAll ? { ...group, ...otherProps } : group;
    });

    const newData = {
      ...dataConfig,
      adGroupConfig: {
        ...dataConfig.adGroupConfig,
        groups,
      },
    };
    newData.campaigns = generateCampaigns(restructureMode, newData) ?? [];

    setDataConfig(newData);


    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }


  const handleAdsetStatusChange = (index: number, checked: boolean) => {
    if (!dataConfig) return;
    // Deep clone campaigns to avoid reference mutation
    const campaignsCopy = dataConfig.campaigns.map((campaign) => ({
      ...campaign,
      adsets: campaign.adsets.map((adset: any) => ({ ...adset })),
    }));

    // Update the selected adset status
    campaignsCopy[viewCampaignId].adsets[index].status = checked ? "ACTIVE" : "PAUSED";

    const newData = {
      ...dataConfig,
      campaigns: campaignsCopy,
    };
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }

  const handleAdGroupStatusChange = (adsetIndex: number, adGroupIndex: number, checked: boolean) => {
    if (!dataConfig) return;
    // Deep clone campaigns to avoid reference mutation
    const campaignsCopy = dataConfig.campaigns.map((campaign) => ({
      ...campaign,
      adsets: campaign.adsets.map((adset: any) => ({
        ...adset,
        adGroups: adset.adGroups.map((adGroup: any) => ({ ...adGroup })),
      })),
    }));

    // Update the selected adset status
    campaignsCopy[viewCampaignId].adsets[adsetIndex].adGroups[adGroupIndex].status = checked ? "ACTIVE" : "PAUSED";

    const newData = {
      ...dataConfig,
      campaigns: campaignsCopy,
    };
    setDataConfig(newData);

    // save to local storage
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData }
    }));
  }

  const handleClearDrafts = () => {
    setDataConfig(null)
    setRestructureMode('');
    setKeys((prev) => ({
      ...prev,
      creator: null,
    }));
  }


  const selectedCampaign = viewCampaignId > -1 ? dataConfig?.campaigns[viewCampaignId] : null;
  if (selectedCampaign) {
    selectedCampaign.adsets.forEach((adset: any) => {
      /* adset.ads.forEach((ad: any) => {
        const asset = savedAssets.find((asset) => asset.assetCode == ad.creative.asset_code);
        if (asset) {
          ad.creative.thumbImage = asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
        }
      }); */
    });
  }

  const validPublish = (): [boolean, string] => {
    let message = "";
    let valid = true;
    if (!validDataConfig()) {
      message = "Please fill in all required fields before proceeding.";
      valid = false;
    }

    /* if (totalDailyBudget > 1000_00) {
      message = "Please reduce budget below $1,000";
      valid = false;
    } else if (totalCampaigns > 20) {
      message = "Please reduce campaigns below 20";
      valid = false;
    } */
    if (totalAdsets === 0) {
      message = "Please add at least one ad set";
      valid = false;
    } else if (totalAds === 0) {
      message = "Please add at least one ad group";
      valid = false;
    }
    if (dataConfig?.budgets?.length == 0 && dataConfig?.adsetConfig?.budgets?.length == 0) {
      message = "Please add at least one budget for Ad set";
      valid = false;
    }

    // Check adset budget level much have >1 adset
    if (totalCampaigns == totalAdsets && dataConfig?.adsetConfig?.budgets?.length == 1 && dataConfig?.adsetConfig?.savedAudiences?.length == 1) {
      message = "Please add at least two Adset, because you are using Adset budget level";
      valid = false;
    }


    // Không còn gặp lỗi này
    /* const overAdsViaBudget = dataConfig?.campaigns?.some((campaign: any) =>
      campaign.adsets?.some(
        (adset: any) =>
          (adset.daily_budget ?? 0) > 0 && adset.adGroups.reduce((acc: number, adGroup: any) => acc + (adGroup.assets?.length ?? 0), 0) > (adset.daily_budget / 100)
      )
    );
    if (overAdsViaBudget) {
      message = "Total daily budget must be greater than or equal to the number of ads.";
      valid = false;
    } */

    // Maximum number of ads per ad set, 50 non-archived ads
    const overAdsPerAdset = dataConfig?.campaigns?.some((campaign: any) =>
      campaign.adsets?.some(
        (adset: any) =>
          adset.adGroups.reduce((acc: number, adGroup: any) => acc + (adGroup.assets?.length ?? 0), 0) > 50
      )
    );
    if (overAdsPerAdset) {
      message = "Total number of ads per ad set must be less than or equal to 50.";
      valid = false;
    }

    /* if ((totalDailyBudget / 100) < totalAds) {
      message = "Total daily budget must be greater than or equal to the number of ads.";
      valid = false;
    } */

    // Check config Limits
    // Mỗi group campaign <= 20 campaign
    const limitCampaign = keys?.limits?.find(l => l.code === 'group_campaign')?.maxValue ?? 20;
    if (totalCampaigns > Number(limitCampaign)) {
      message = `Please reduce campaigns below ${limitCampaign}`;
      valid = false;
    }

    // Mỗi group campaign có số adset <= 100
    const limitAdset = keys?.limits?.find(l => l.code === 'group_adset')?.maxValue ?? 100;
    if (totalAdsets > Number(limitAdset)) {
      message = `Please reduce adsets below ${limitAdset}`;
      valid = false;
    }

    // Mỗi group campaign có số ads <= 1,000
    const limitAds = keys?.limits?.find(l => l.code === 'group_ad')?.maxValue ?? 1000;
    if (totalAds > Number(limitAds)) {
      message = `Please reduce ads below ${limitAds}`;
      valid = false;
    }

    // Mỗi group campaign có budget daily tổng <$1,000
    const limitBudget = keys?.limits?.find(l => l.code === 'group_budget')?.maxValue ?? 1000_00;
    if (totalDailyBudget > Number(limitBudget)) {
      message = `Please reduce budget below ${formatCurrency(Number(limitBudget))}`;
      valid = false;
    }

    // Each campaign in the group must have a daily budget less than $300
    const limitCampaignBudget = keys?.limits?.find(l => l.code === 'campaign_budget')?.maxValue ?? 300_00;
    // Check if any campaign's daily budget exceeds the limit
    const overBudgetCampaign = dataConfig?.campaigns?.find(
      (campaign: any) =>
        campaign.status === "ACTIVE" &&
        (campaign.daily_budget ?? 0) > Number(limitCampaignBudget)
    );
    if (overBudgetCampaign) {
      message = `Please reduce campaign budget below ${formatCurrency(Number(limitCampaignBudget))} for all campaigns.`;
      valid = false;
    }

    // Each adset in the group must have a daily budget less than $300
    const limitAdsetBudget = keys?.limits?.find(l => l.code === 'adset_budget')?.maxValue ?? 300_00;
    // Check if any adset's daily budget exceeds the limit
    const overBudgetAdset = dataConfig?.campaigns?.some((campaign: any) =>
      campaign.status === "ACTIVE" &&
      campaign.adsets?.some(
        (adset: any) =>
          adset.status === "ACTIVE" &&
          (adset.daily_budget ?? 0) > Number(limitAdsetBudget)
      )
    );
    if (overBudgetAdset) {
      message = `Please reduce ad set budget below ${formatCurrency(Number(limitAdsetBudget))} for each ad set.`;
      valid = false;
    }

    return [valid, message];
  };
  const [isValidPublish, errorMessage] = validPublish();

  const reFormatCampaigns = () => {

    const storeAppInfo = dataConfig?.storeAppInfo;
    const pageInfo = dataConfig?.pageInfo;

    const campaignDefault = {
      name: "",
      objective: "OUTCOME_APP_PROMOTION", // https://developers.facebook.com/docs/marketing-api/reference/ad-campaign-group#odax-mapping
      status: "ACTIVE",
      special_ad_categories: [],
      is_skadnetwork_attribution: storeAppInfo?.platform === "iOS",
      promoted_object: {
        application_id: storeAppInfo?.applicationId,
        object_store_url: storeAppInfo?.storeUrl,
      },
      adsets: [],
      storeAppInfo,
      pageInfo,
      zps_action: "create_campaign",
      optimization_goal: dataConfig?.optimizationGoal || "APP_INSTALLS",
    };

    const campaigns = dataConfig?.campaigns?.filter(camp => camp.status == "ACTIVE").map((camp: any) => {
      return {
        ...campaignDefault,
        name: camp.name,
        country: camp.country,
        ...(camp.daily_budget && { daily_budget: camp.daily_budget }),
        ...(camp.bid_strategy && { bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
        adsets: camp.adsets.filter((adset: any) => adset.status == "ACTIVE").map((adset: any) => {
          return {
            name: adset.name,
            zps_action: "create_adset",
            ...(adset.daily_budget && { daily_budget: adset.daily_budget }),
            ...(adset.bid_strategy && { bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
            ...(adset.targeting && { targeting: adset.targeting }),
            ...(adset.saved_audience && { saved_audience: adset.saved_audience }),
            ...(adset.optimization_goal && { optimization_goal: adset.optimization_goal }),

            ads: adset.adGroups.filter((adGroup: any) => adGroup.status == "ACTIVE").flatMap((adGroup: any) =>
              adGroup.assets.map((assetCode: string) => {
                const asset = adGroup?.dataAssets?.find((asset: any) => asset.assetCode == assetCode);
                return {
                  zps_action: "create_ad",
                  name: asset.assetName,
                  creative: {
                    asset_code: assetCode,
                    zps_action: "create_creative",
                    titles: adGroup.titles ?? [],
                    bodies: adGroup.bodies ?? [],
                    call_to_action: adGroup.callToAction ?? "",
                    advantage_creative: adGroup.advantageCreative ?? [],
                  },
                }
              }
              )
            ),
          };
        }),
      }
    });
    // console.log("reFormatCampaigns campaigns", campaigns);
    return campaigns;
  }

  const cloneCampaigns = reFormatCampaigns();

  const handleCopyNow = async () => {
    // DEBUG: check values
    if (1 != 1) {
      console.log(cloneCampaigns);
    } else {

      const res = await doCreateQueueFacebook({
        workspaceCode,
        adAccountId: tempChangeAccountId,
        originalAdAccountId: tempChangeAccountId,
        fbCampaign: [],
        cloneCampaigns,
        logType: 'creator',
        dataConfig
      });
      if (res.result === "success") {
        if (res.stats.total) {
          toast.success(
            res.stats.total + " queues created successfully." + (res.allowAutoApprove ? " Auto-approved" : " Waiting for approval (" + res.finalApproveRole + ")"),
          );
        } else {
          toast.error("No queues created. Please check your selection.");
        }


        setOpenCopyDialog(false);
        // if (action == "create") {
        // const url = `/fb/campaigns?workspaceCode=${workspaceCode}&adAccountId=${tempChangeAccountId}`;
        // router.push(url);
        // }

        // Reset data
        setDataConfig(null);
        // save to local storage
        setKeys((prev) => ({
          ...prev,
          creator: null,
        }));
      }
    }
  };



  const generateCampaigns = (mode: string, data: any) => {
    if (mode != '') {
      return generateCampaignsRestructure(mode, data);
    } else {
      return generateCampaignsNonRestructure(data);
    }
  }
  const generateCampaignsRestructure = (mode: string, data: any) => {
    if (mode == "A") {
      return generateCampaignsModeA(data);
    } else if (mode == "B") {
      return generateCampaignsModeB(data);
    }/*  else if (mode == "C") {
      return generateCampaignsModeC(data);
    } */

    return generateCampaignsNonRestructure(data);

  }
  const generateCampaignsModeA = (data: any) => {

    const campaignTemplates: any[] = [];
    const adsetTemplates: any[] = [];
    const adGroupTemplates: any[] = [];
    const newNameCampaigns: any[] = [];



    // AdsetsV = TA*Budget
    // Campaigns = Countries*CampBudget*AdsetsV
    const totalAdsetGroup = (data?.adsetConfig?.budgets?.length || 1) * (data?.adsetConfig?.savedAudiences?.length || 1);
    const totalAdGroups = data?.adGroupConfig?.groups?.length || 1;
    const totalCampaigns = (data?.countries?.length || 1) * (data?.budgets?.length || 1);

    // Create Campaign Templates
    for (let i = 0; i < totalAdsetGroup; i++) {
      // const budgetIndex = i >= data?.budgets?.length ? i % data?.budgets?.length : i;
      data?.countries.forEach((country: any) => {

        const newCampaign: any = {
          name: data?.temporaryName,
          country,
          adsets: [],
          status: "ACTIVE",
        };

        if (data?.budgets?.length > 0) {
          // let budgets = i % 2 == 0 ? data?.budgets : data?.budgets.reverse();
          data?.budgets.forEach((budget: any, indx: number) => {
            newCampaign.daily_budget = budget;
            campaignTemplates.push({ ...newCampaign });
          });
          /* newCampaign.daily_budget = data?.budgets[budgetIndex];
          campaignTemplates.push({ ...newCampaign }); */

        } else {
          campaignTemplates.push({ ...newCampaign });
        }

      });
    }

    // Create Adset Templates
    if (data?.adsetConfig?.savedAudiences?.length > 0) {
      data?.adsetConfig?.savedAudiences.forEach((audience: any, indx: number) => {
        const savedAudience = fbSavedAudiences.find((a: any) => a.id === audience.id);
        if (!savedAudience) {
          return;
        }
        const adset: any = {
          name: savedAudience.name,
          savedAudienceId: savedAudience.id,
          ...(savedAudience && { targeting: savedAudience.targeting }),
          status: "ACTIVE",
          adGroups: [],
          saved_audience: savedAudience,
          optimization_goal: data?.adsetConfig?.optimizationGoal
        };

        if (data?.adsetConfig?.budgets?.length > 0) {
          data?.adsetConfig?.budgets.forEach((budget: number, indx2: number) => {
            adsetTemplates.push({
              ...adset,
              daily_budget: budget,
            });
          });
        } else {
          adsetTemplates.push({
            ...adset
          });
        }
      });
    }
    // Create AdGroup Templates
    if (data?.adGroupConfig?.groups?.length > 0) {
      data?.adGroupConfig?.groups.forEach((group: any, index: number) => {
        adGroupTemplates.push({ ...group, status: "ACTIVE", index });
      });
    }

    const pollAdsets = [];
    // Create a new array where each adset from adsetTemplates is repeated totalCampaigns times
    for (let indexAdset = 0; indexAdset < totalAdsetGroup; indexAdset++) {
      const adset = adsetTemplates[indexAdset];
      for (let i = 0; i < totalCampaigns; i++) {
        pollAdsets.push(adset);
      }
    }

    let indexCampaign = 0;
    let indexA = -1;
    for (let i = 0; i < totalCampaigns; i++) {
      for (let indexAdset = 0; indexAdset < totalAdsetGroup; indexAdset++) {
        indexA++;
        // const index = i >= totalAdsetGroup ? i - totalAdsetGroup : i;

        console.log('A ------- #' + indexCampaign);
        // Deep clone campaign to avoid object reuse across campaigns
        const campaign = JSON.parse(JSON.stringify(campaignTemplates[indexCampaign]));
        const n = formatNameCampaign(campaign.name.split("|"));
        n.country = campaign.country.code.toUpperCase();
        n.note = n.note + " #" + (indexCampaign + 1);
        campaign.nameObj = n;
        campaign.name = joinNameCampaign(n, 0);

        // console.log('#' + (indexCampaign + 1) + ' Campaign' + " " + campaign.country.code.toUpperCase());
        indexCampaign++;

        for (let indexAdGroup = 0; indexAdGroup < totalAdGroups; indexAdGroup++) {
          if (!adGroupTemplates[indexAdGroup]) {
            continue;
          }
          // Deep clone adset to avoid object reuse across campaigns/adsets
          // const adset = JSON.parse(JSON.stringify(adsetTemplates[indexAdset]));
          const adset = JSON.parse(JSON.stringify(pollAdsets[indexA]));
          // Deep clone adGroup to avoid object reuse across adsets
          const adGroup = JSON.parse(JSON.stringify(adGroupTemplates[indexAdGroup]));
          adset.adGroups.push(adGroup);
          campaign.adsets.push(adset);
        }


        newNameCampaigns.push(campaign);
      }
    }

    // console.log(newNameCampaigns);

    return newNameCampaigns;
  }
  const generateCampaignsModeB = (data: any) => {

    console.log("generateCampaignsModeB", data);

    const campaignTemplates: any[] = [];
    const adsetTemplates: any[] = [];
    const adGroupTemplates: any[] = [];
    const newNameCampaigns: any[] = [];

    // AdsetsV = TA*Budget
    // Campaigns = Countries*CampBudget*AdsetsV
    const totalAdsetGroup = (data?.adsetConfig?.budgets?.length || 1) * (data?.adsetConfig?.savedAudiences?.length || 1);
    const totalAdGroups = data?.adGroupConfig?.groups?.length || 1;
    const totalCampaigns = (data?.countries?.length || 1) * (data?.budgets?.length || 1);

    // Create Campaign Templates
    for (let i = 0; i < totalCampaigns; i++) {
      data?.countries.forEach((country: any) => {

        const newCampaign: any = {
          name: data?.temporaryName,
          country,
          adsets: [],
          status: "ACTIVE",
        };

        if (data?.budgets?.length > 0) {
          data?.budgets.forEach((budget: any) => {
            newCampaign.daily_budget = budget;
            campaignTemplates.push({ ...newCampaign });
          });
        } else {
          campaignTemplates.push({ ...newCampaign });
        }

      });
    }
    // Create Adset Templates
    if (data?.adsetConfig?.savedAudiences?.length > 0) {
      data?.adsetConfig?.savedAudiences.forEach((audience: any) => {
        const savedAudience = fbSavedAudiences.find((a: any) => a.id === audience.id);
        if (!savedAudience) {
          return;
        }
        const adset: any = {
          name: savedAudience.name, // here
          savedAudienceId: savedAudience.id,
          ...(savedAudience && { targeting: savedAudience.targeting }),
          status: "ACTIVE",
          adGroups: [],
          saved_audience: savedAudience,
        };

        if (data?.adsetConfig?.budgets?.length > 0) {
          data?.adsetConfig?.budgets.forEach((budget: number) => {
            adsetTemplates.push({
              ...adset,
              daily_budget: budget,
            });
          });
        } else {
          adsetTemplates.push({
            ...adset
          });
        }


      });
    }
    // Create AdGroup Templates
    if (data?.adGroupConfig?.groups?.length > 0) {
      data?.adGroupConfig?.groups.forEach((group: any, index: number) => {
        adGroupTemplates.push({ ...group, status: "ACTIVE", index });
      });
    }





    let indexCampaign = 0;
    for (let i = 0; i < totalCampaigns; i++) {

      console.log('B ------- #' + indexCampaign);
      // Deep clone campaign to avoid object reuse across campaigns
      const campaign = JSON.parse(JSON.stringify(campaignTemplates[indexCampaign]));
      const n = formatNameCampaign(campaign.name.split("|"));
      n.country = campaign.country.code.toUpperCase();
      n.note = n.note + " #" + (indexCampaign + 1);
      campaign.nameObj = n;
      campaign.name = joinNameCampaign(n, 0);

      // console.log('#' + (indexCampaign + 1) + ' Campaign' + " " + campaign.country.code.toUpperCase());
      indexCampaign++;

      for (let indexAdset = 0; indexAdset < totalAdsetGroup; indexAdset++) {

        for (let indexAdGroup = 0; indexAdGroup < totalAdGroups; indexAdGroup++) {
          if (!adGroupTemplates[indexAdGroup]) {
            continue;
          }
          // console.log('Adset #' + (indexAdset + 1));
          // Deep clone adset to avoid object reuse across campaigns/adsets
          const adset = JSON.parse(JSON.stringify(adsetTemplates[indexAdset]));
          // console.log('#' + (indexAdset + 1) + ' Adset' + " " + adset.name + " $" + adset?.daily_budget);
          // console.log('AdGroup #' + (indexAdGroup + 1));
          // Deep clone adGroup to avoid object reuse across adsets
          const adGroup = JSON.parse(JSON.stringify(adGroupTemplates[indexAdGroup]));
          // console.log('#' + (indexAdGroup + 1) + ' AdGroup' + " assets: " + adGroup.assets.length);

          adset.adGroups.push(adGroup);
          campaign.adsets.push(adset);
        }
      }
      newNameCampaigns.push(campaign);

    }


    return newNameCampaigns;
  }
  /* const generateCampaignsModeC = (data: any) => {


    const campaignTemplates: any[] = [];
    const adsetTemplates: any[] = [];
    const adGroupTemplates: any[] = [];
    const newNameCampaigns: any[] = [];

    // Not Work

    // AdsetsV = TA*Budget
    // Campaigns = Countries*CampBudget*AdsetsV
    const totalAdsetGroup = (data?.adsetConfig?.budgets?.length || 1) * (data?.adsetConfig?.savedAudiences?.length || 1);
    const totalAdGroups = data?.adGroupConfig?.groups?.length || 1;
    const totalCampaigns = (data?.countries?.length || 1) * (data?.budgets?.length || 1);

    // Create Campaign Templates
    for (let i = 0; i < totalCampaigns; i++) {
      data?.countries.forEach((country: any) => {

        const newCampaign: any = {
          name: data?.temporaryName,
          country,
          adsets: [],
          status: "ACTIVE",
        };

        if (data?.budgets?.length > 0) {
          data?.budgets.forEach((budget: any) => {
            newCampaign.daily_budget = budget;
            campaignTemplates.push({ ...newCampaign });
          });
        } else {
          campaignTemplates.push({ ...newCampaign });
        }

      });
    }
    // Create Adset Templates
    if (data?.adsetConfig?.savedAudiences?.length > 0) {
      data?.adsetConfig?.savedAudiences.forEach((audience: any) => {
        const savedAudience = fbSavedAudiences.find((a: any) => a.id === audience.id);
        if (!savedAudience) {
          return;
        }
        const adset: any = {
          name: savedAudience.name,
          savedAudienceId: savedAudience.id,
          ...(savedAudience && { targeting: savedAudience.targeting }),
          status: "ACTIVE",
          adGroups: [],
          saved_audience: savedAudience,
        };

        if (data?.adsetConfig?.budgets?.length > 0) {
          data?.adsetConfig?.budgets.forEach((budget: number) => {
            adsetTemplates.push({
              ...adset,
              daily_budget: budget,
            });
          });
        } else {
          adsetTemplates.push({
            ...adset
          });
        }


      });
    }
    // Create AdGroup Templates
    if (data?.adGroupConfig?.groups?.length > 0) {
      data?.adGroupConfig?.groups.forEach((group: any) => {
        adGroupTemplates.push({ ...group, status: "ACTIVE" });
      });
    }
    console.log(campaignTemplates);

    let indexCampaign = 0;
    for (let i = 0; i < totalCampaigns; i++) {

      console.log('------- #' + indexCampaign);
      // Deep clone campaign to avoid object reuse across campaigns
      const campaign = JSON.parse(JSON.stringify(campaignTemplates[indexCampaign]));
      const n = formatNameCampaign(campaign.name.split("|"));
      n.country = campaign.country.code.toUpperCase();
      n.note = n.note + " #" + (indexCampaign + 1);
      campaign.nameObj = n;
      campaign.name = joinNameCampaign(n, 0);

      // console.log('#' + (indexCampaign + 1) + ' Campaign' + " " + campaign.country.code.toUpperCase());
      indexCampaign++;

      for (let indexAdset = 0; indexAdset < totalAdsetGroup; indexAdset++) {
        // Deep clone adset to avoid object reuse across campaigns/adsets
        const adset = JSON.parse(JSON.stringify(adsetTemplates[indexAdset]));

        for (let indexAdGroup = 0; indexAdGroup < totalAdGroups; indexAdGroup++) {
          if (!adGroupTemplates[indexAdGroup]) {
            continue;
          }
          // Deep clone adGroup to avoid object reuse across adsets
          const adGroup = JSON.parse(JSON.stringify(adGroupTemplates[indexAdGroup]));

          adset.adGroups.push(adGroup);
        }
        campaign.adsets.push(adset);
      }
      newNameCampaigns.push(campaign);

    }

    console.log(newNameCampaigns);

    return newNameCampaigns;
  } */

  const generateCampaignsNonRestructure = (data: any) => {
    const camps: any[] = [];
    data?.countries.forEach((country: any) => {


      const newCampaign: any = {
        name: data?.temporaryName,
        country,
        adsets: [],
        status: "ACTIVE",
      };

      // Update adsets
      if (data?.adsetConfig?.savedAudiences?.length > 0) {
        data?.adsetConfig?.savedAudiences.forEach((audience: any) => {
          const savedAudience = fbSavedAudiences.find((a: any) => a.id === audience.id);
          if (!savedAudience) {
            return;
          }
          const adset: any = {
            name: savedAudience.name,
            savedAudienceId: savedAudience.id,
            ...(savedAudience && { targeting: savedAudience.targeting }),
            status: "ACTIVE",
            adGroups: [],
            saved_audience: savedAudience,
            optimization_goal: data?.adsetConfig?.optimizationGoal,
            // ads: [],
          };


          // update ads from Group Ad
          if (data?.adGroupConfig?.groups?.length > 0) {
            data?.adGroupConfig?.groups.forEach((group: any, index: number) => {
              adset.adGroups.push({ ...group, status: "ACTIVE", index });
              /* group.assets.forEach((assetCode: string) => {
                adset.ads.push({
                  creative: { asset_code: assetCode },
                  // titles:
                });
              }); */
            });
          }

          /* if (data?.adGroupConfig?.groups?.length > 0) {
            data?.adGroupConfig?.groups.forEach((group: any, index: number) => {
              adGroupTemplates.push({ ...group, status: "ACTIVE", index });
            });
          } */

          if (data?.adsetConfig?.budgets?.length > 0) {
            data?.adsetConfig?.budgets.forEach((budget: number) => {
              newCampaign.adsets.push({
                ...adset,
                daily_budget: budget,
              });
            });
          } else {
            newCampaign.adsets.push({
              ...adset
            });
          }


        });
      }

      if (data?.budgets?.length > 0) {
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
      n.country = camp.country.code.toUpperCase();
      n.note = n.note + " #" + (indx + 1);
      camp.name = joinNameCampaign(n, 0);
      camp.nameObj = n;
      return { ...camp };
    });

    return newNameCampaigns;
  }

  const gotoUrl = (str: string) => {
    const url = `${str}/?workspaceCode=${workspaceCode}&adAccountId=${tempChangeAccountId}`;
    router.push(url);
  };

  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <div className="flex flex-col h-full justify-between">
            <div>
              <Header />

              <div className="p-3 light:bg-gray-50">

                <div className="flex items-start justify-center gap-5 mt-10">
                  {!validDataConfig() &&
                    <div className="rounded-lg w-[33%] shadow p-4 bg-secondary/30 text-center">
                      <h1 className="text-2xl font-bold mb-4">Campaign Creator</h1>
                      <p className="text-sm text-gray-500 mb-4">
                        Create bulk campaigns, ad sets, ad groups.
                      </p>
                      <div className="flex items-center justify-center gap-2 m-2 p-4 rounded-lg mb-2">
                        <Button
                          disabled={isLoadingCampaign}
                          variant="outline"
                          size="sm"
                          className={cn("flex items-center gap-2", "relative group")}
                          // onClick={() => buttonUpdateCampaignModalRef.current?.openModal(true)}
                          onClick={() => setOpenEditDefineCampaigns(true)}
                        >
                          {isLoadingCampaign ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <LightbulbIcon className="w-4 h-4" />}
                          Start by defining your campaigns

                          {/* Sparkle effects */}
                          <div className="absolute inset-0 group-hover:opacity-0 opacity-100 transition-opacity duration-300">
                            <div className="absolute top-1 left-2 w-1 h-1 bg-yellow-400 rounded-full animate-ping"></div>
                            <div
                              className="absolute top-3 right-3 w-1 h-1 bg-blue-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.5s" }}
                            ></div>
                            <div
                              className="absolute bottom-2 left-4 w-1 h-1 bg-purple-400 rounded-full animate-ping"
                              style={{ animationDelay: "1s" }}
                            ></div>
                            <div
                              className="absolute bottom-1 right-2 w-1 h-1 bg-pink-400 rounded-full animate-ping"
                              style={{ animationDelay: "1.5s" }}
                            ></div>
                            <div
                              className="absolute top-2 left-1/2 w-1 h-1 bg-green-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.3s" }}
                            ></div>
                          </div>

                          {/* Shimmer effect */}
                          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>


                        </Button>
                      </div>
                    </div>
                  }
                  {false && !validDataConfig() &&
                    <div className="rounded-lg w-[33%] shadow p-4 bg-secondary/30 text-center">
                      <h1 className="text-2xl font-bold mb-4">Adset Creator</h1>
                      <p className="text-sm text-gray-500 mb-4">
                        Create bulk ad sets, ad groups.
                      </p>
                      <div className="flex items-center justify-center gap-2 m-2 p-4 rounded-lg mb-2">
                        <Button
                          disabled={isLoadingCampaign}
                          variant="outline"
                          size="sm"
                          className={cn("flex items-center gap-2", "relative group")}
                          onClick={() => gotoUrl('/fb/adset-creator')}
                        >
                          <LightbulbIcon className="w-4 h-4" />
                          Start by defining your adsets

                          {/* Sparkle effects */}
                          <div className="absolute inset-0 group-hover:opacity-0 opacity-100 transition-opacity duration-300">
                            <div className="absolute top-1 left-2 w-1 h-1 bg-yellow-400 rounded-full animate-ping"></div>
                            <div
                              className="absolute top-3 right-3 w-1 h-1 bg-blue-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.5s" }}
                            ></div>
                            <div
                              className="absolute bottom-2 left-4 w-1 h-1 bg-purple-400 rounded-full animate-ping"
                              style={{ animationDelay: "1s" }}
                            ></div>
                            <div
                              className="absolute bottom-1 right-2 w-1 h-1 bg-pink-400 rounded-full animate-ping"
                              style={{ animationDelay: "1.5s" }}
                            ></div>
                            <div
                              className="absolute top-2 left-1/2 w-1 h-1 bg-green-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.3s" }}
                            ></div>
                          </div>

                          {/* Shimmer effect */}
                          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                        </Button>
                      </div>
                    </div>
                  }
                  {false && !validDataConfig() &&
                    <div className="rounded-lg w-[33%] shadow p-4 bg-secondary/30 text-center">
                      <h1 className="text-2xl font-bold mb-4">Ad Creator</h1>
                      <p className="text-sm text-gray-500 mb-4">
                        Create bulk ad groups.
                      </p>
                      <div className="flex items-center justify-center gap-2 m-2 p-4 rounded-lg mb-2">
                        <Button
                          disabled={isLoadingCampaign}
                          variant="outline"
                          size="sm"
                          className={cn("flex items-center gap-2", "relative group")}
                          onClick={() => gotoUrl('/fb/ad-creator')}
                        >
                          <LightbulbIcon className="w-4 h-4" />
                          Start by defining your ads

                          {/* Sparkle effects */}
                          <div className="absolute inset-0 group-hover:opacity-0 opacity-100 transition-opacity duration-300">
                            <div className="absolute top-1 left-2 w-1 h-1 bg-yellow-400 rounded-full animate-ping"></div>
                            <div
                              className="absolute top-3 right-3 w-1 h-1 bg-blue-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.5s" }}
                            ></div>
                            <div
                              className="absolute bottom-2 left-4 w-1 h-1 bg-purple-400 rounded-full animate-ping"
                              style={{ animationDelay: "1s" }}
                            ></div>
                            <div
                              className="absolute bottom-1 right-2 w-1 h-1 bg-pink-400 rounded-full animate-ping"
                              style={{ animationDelay: "1.5s" }}
                            ></div>
                            <div
                              className="absolute top-2 left-1/2 w-1 h-1 bg-green-400 rounded-full animate-ping"
                              style={{ animationDelay: "0.3s" }}
                            ></div>
                          </div>

                          {/* Shimmer effect */}
                          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
                        </Button>
                      </div>
                    </div>
                  }
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
                  {/* Left sidebar */}
                  <div className={cn("light:bg-white rounded-lg shadow ", !validDataConfig() && "hidden")}>
                    <h2 className="text-lg font-medium mb-4 px-4 pt-4">New Campaign{totalCampaigns > 1 ? "s" : ""} ({totalCampaigns})</h2>
                    <div className="">
                      {
                        !validDataConfig() && (
                          <div className="flex items-center gap-2 m-2 p-4 bg-red-50 text-red-800 rounded-lg mb-2">
                            <LightbulbIcon className="h-5 w-5 text-red-600 mt-1 flex-shrink-0" />
                            <p className="text-sm ">
                              Please click <EditIcon className="w-4 h-4 inline" /> to fill in all required fields before proceeding.
                            </p>

                          </div>
                        )
                      }
                      <div onClick={() => setViewCampaignId(-1)} className={cn("px-4 py-1 mb-2 flex items-center justify-between cursor-pointer ", !selectedCampaign && "bg-card bg-secondary/50 dark:bg-secondary/10 dark:rounded")}>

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
                          {isLoadingCampaign ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <EditIcon className="w-4 h-4" />}
                        </Button>
                        {openEditDefineCampaigns && <ButtonUpdateCampaignModal
                          ref={buttonUpdateCampaignModalRef}
                          open={openEditDefineCampaigns}
                          setOpen={setOpenEditDefineCampaigns}
                          countries={filteredCountries}
                          games={filteredGames}
                          userManageGames={userManageGames ?? []}
                          userManageApps={userManageApps ?? []}
                          userManagePages={userManagePages ?? []}
                          apps={filteredApps}
                          pages={filteredPages}
                          dataConfig={dataConfig}
                          handleUpdateConfig={handleUpdateConfig}
                          limitBudgetCampaignInput={limitBudgetCampaignInput}
                          workspaceCode={workspaceCode}
                        />}


                      </div>
                      <div className="text-xs color-grey-100 px-2 italic mb-2">{dataConfig?.temporaryName}</div>

                      {dataConfig?.campaigns?.map((camp, i) => (
                        <div onClick={() => setViewCampaignId(i)} key={`campaign-bid-${i}`} className={cn("group cursor-pointer px-2 py-1 mb-2 flex items-center justify-between", i == viewCampaignId ? "bg-card bg-secondary/50  dark:bg-secondary/10 dark:rounded" : "light:bg-white")}>
                          <div className="flex items-center gap-2 truncate mr-2">
                            {/* <span className="text-sm" dangerouslySetInnerHTML={{ __html: styleName(camp.name) }}></span> */}
                            <Badge variant="secondary">{camp.nameObj.country}</Badge>
                            <span className="text-sm">{camp.nameObj.note}</span>
                            {camp.daily_budget > 0 && <Badge variant="secondary">{formatCurrency(camp.daily_budget, false)}</Badge>}
                          </div>
                          <div className="flex items-center">
                            <Button
                              disabled={isLoadingCampaign}
                              variant="ghost"
                              size="sm"
                              className="h-5 hidden group-hover:block"
                              onClick={(e) => handleOpenEditCampaign(e, i)}
                            >
                              <EditIcon className="w-4 h-4" />
                            </Button>
                            <Switch checked={camp.status == "ACTIVE"} onClick={(e) => handleUpdateStatus(e, camp, i)} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Main content */}
                  <div className={cn("col-span-3 space-y-3", !validDataConfig() && "hidden")} >
                    <div className="flex items-top flex-row gap-4">
                      {/* Campaign section */}
                      <Card>
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <EyeIcon className="h-8 w-8 bg-primary text-white p-1 rounded" />
                              <CardTitle>Campaign Variations</CardTitle>
                            </div>
                            {/* <Select value={tempChangeAccountId} onValueChange={handleSelectAccount}>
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
                            </Select> */}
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
                                  {dataConfig?.countries?.map((country, indx) => (
                                    <Badge key={`country-${country.code}-${indx}`} variant="secondary">{country.name}</Badge>
                                  ))}
                                </span>
                              </div>
                              <div className="flex  items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">Budgets:</span>
                                <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                  {dataConfig?.budgets?.length == 0 && <span >No budgets</span>}
                                  {dataConfig?.budgets?.map((budget: number, indx) => (
                                    <Badge key={`budget-${indx}`} variant="secondary">{formatCurrency(budget, false)}</Badge>
                                  ))}
                                </span>
                              </div>
                              {FeaturesConst.campaignAEO && (<div className="flex  items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">Objective:</span>
                                <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                  <ObjectiveBadge value={dataConfig?.optimizationGoal || ''} />
                                </span>
                              </div>)}
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">Platform:</span>
                                <span className="text-sm text-gray-600 flex gap-2">
                                  {dataConfig?.storeAppInfo?.platform == "iOS" && <><AppleIcon size={18} /> iOS</>}
                                  {dataConfig?.storeAppInfo?.platform == "Android" && <><GoogleIcon size={16} /> Android</>}
                                </span>
                              </div>
                              <div className="flex items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">Game:</span>
                                <span className="text-sm text-gray-600">
                                  {dataConfig?.game?.appName}
                                </span>
                              </div>
                              <div className="flex items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">App:</span>
                                <span className="text-sm text-gray-600 truncate">
                                  {dataConfig?.storeAppInfo?.name}
                                </span>
                              </div>
                              <div className="flex items-start gap-2">
                                <span className="text-sm font-medium">•</span>
                                <span className="text-sm font-medium">Page:</span>
                                <span className="text-sm text-gray-600 truncate">
                                  {dataConfig?.pageInfo?.name}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Configuration section */}
                      <Card className={cn(restructureMode != '' && "bg-yellow-50/25 dark:bg-yellow-50/10")}>
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-full flex items-center gap-2">
                              <SettingsIcon className="h-8 w-8 bg-primary text-white p-1 rounded" />
                              <CardTitle >Configuration</CardTitle>
                            </div>
                            <Checkbox
                              id="restructure"
                              checked={restructureMode != ''}
                              onCheckedChange={(checked) => handleRestructure(checked === true)}
                            />

                          </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-1">
                          <div className="space-y-4">
                            <div className="mb-0 text-sm">
                              Restructure created campaign
                            </div>

                            {/* <div className="mb-0">
                              <span className="text-sm">Create campaigns with:</span>
                            </div> */}
                            <div className="flex items-center gap-2 mb-0">
                              <ToggleGroup onValueChange={handleRestructureMode} size={"sm"} value={`${restructureMode}`} type="single" disabled={restructureMode == ''}>
                                <ToggleGroupItem value="A" aria-label="Toggle bold" className={cn(restructureMode == 'A' && "font-bold")}>
                                  Split by Adset
                                </ToggleGroupItem>
                                <ToggleGroupItem value={`B`} aria-label="Toggle italic" className={cn(restructureMode == 'B' && "font-bold")}>
                                  Split by Ad Group
                                </ToggleGroupItem>
                                {/* <ToggleGroupItem value={`C`} aria-label="Toggle italic" className={cn(restructureMode == 'C' && "font-bold")}>
                                  Mode C
                                </ToggleGroupItem> */}
                              </ToggleGroup>

                              {/* <ToggleGroup onValueChange={handleRestructureAdset} size={"sm"} value={`${restructureAdset > 0 ? restructureAdset : totalAdsetGroup}`} type="single" disabled={!restructure}>
                                <ToggleGroupItem value="1" aria-label="Toggle bold" className={cn(restructureAdset == 1 && "font-bold")}>
                                  1
                                </ToggleGroupItem>
                                <ToggleGroupItem value={`${totalAdsetGroup}`} aria-label="Toggle italic" className={cn(restructureAdset == totalAdsetGroup && "font-bold")}>
                                  {totalAdsetGroup}
                                </ToggleGroupItem>
                              </ToggleGroup>
                              <span className="text-sm">Ad Sets and</span>
                              <ToggleGroup onValueChange={handleRestructureAdGroup} size={"sm"} value={`${restructureAdGroup > 0 ? restructureAdGroup : totalAdGroups}`} type="single" disabled={!restructure}>
                                <ToggleGroupItem value="1" aria-label="Toggle bold">
                                  1
                                </ToggleGroupItem>
                                <ToggleGroupItem value={`${totalAdGroups}`} aria-label="Toggle italic">
                                  {totalAdGroups}
                                </ToggleGroupItem>
                              </ToggleGroup>
                              <span className="text-sm">Ad Groups for <br />each Ad Set</span> */}
                            </div>

                            <div className="text-sm">
                              A total of <span className="font-medium">{totalCampaigns}</span> Campaigns, <span className="font-medium">{totalAdsets}</span> Ad Sets and <span className="font-medium">{totalAds}</span> Ads will be created
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                    <div>
                      {/* Ad Sets and Ads section */}
                      <Card>
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center gap-2">
                            <DatabaseIcon className="h-8 w-8 bg-primary text-white p-1 rounded" />
                            <CardTitle>Ad Sets And Ads - Variations</CardTitle>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <div className="space-y-4">
                            {selectedCampaign && <>
                              <div className="flex items-start gap-2 bg-secondary/10 dark:bg-secondary/10 p-4 rounded-lg">
                                <LightbulbIcon className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                                <p className="text-sm">
                                  Here, you can toggle through different combinations of Ad Sets and Ads to customize your campaign. Turn off combinations you don&apos;t like and tailor your advertising strategy to perfection.
                                </p>
                              </div>
                            </>}

                            <Collapsible open={true}>
                              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 light:bg-gray-50 rounded-md">
                                <div className="flex items-center gap-2">
                                  <DatabaseIcon className="h-4 w-4 text-primary" />
                                  <span className="font-medium">New Adset</span>
                                  {/* <span className="text-gray-500 text-sm">(Ad Set Variations: 1)</span> */}
                                </div>
                                {/* {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} */}
                              </CollapsibleTrigger>

                              <CollapsibleContent>

                                <div className="flex gap-3 pl-2 light:bg-gray-50">
                                  <div className={cn(selectedCampaign ? "w-full" : "w-2/3")}>
                                    {!selectedCampaign &&
                                      <div className="border light:bg-white rounded-lg p-3 mb-3">
                                        <div className="w-full flex items-center justify-between mb-2">
                                          <span className="text-sm font-medium">New Ad Set - <span className="text-gray-500">Variations ({totalAdsets})</span></span>

                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className={cn((dataConfig?.budgets?.length == 0 && dataConfig?.adsetConfig?.budgets?.length == 0) || (totalAdsets == 0) && "text-red-500")}
                                            onClick={() => setOpenEditDefineAdsets(true)}
                                          >
                                            <EditIcon className="w-4 h-4" />
                                          </Button>
                                          {openEditDefineAdsets && <ButtonUpdateAdsetModal
                                            ref={buttonUpdateAdsetModalRef}
                                            open={openEditDefineAdsets}
                                            setOpen={setOpenEditDefineAdsets}
                                            savedAudiences={fbSavedAudiences}
                                            countries={countries}
                                            games={filteredGames}
                                            apps={filteredApps}
                                            pages={filteredPages}
                                            dataConfig={dataConfig}
                                            handleUpdateConfig={handleUpdateConfig}
                                            limitBudgetAdsetInput={limitBudgetAdsetInput}
                                          />}
                                        </div>

                                        <div className="grid grid-cols-1 gap-2 overflow-hidden">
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
                                                  <Badge className="justify-start" key={`savedAudiences-${indx}`} variant="secondary">{audience.name}</Badge>
                                                ))}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>}

                                    {selectedCampaign && <>
                                      <div className="pt-3 pl-2 light:bg-gray-50 pb-2">
                                        <h3 className="text-sm font-medium mb-0">Variations ({selectedCampaign.adsets?.length})</h3>
                                      </div>
                                      {selectedCampaign.adsets.map((adset: any, i: number) => (
                                        <div key={`adset-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                          <div className="flex items-center justify-between mb-2">
                                            <div className="group flex items-center gap-2">
                                              <Switch checked={adset.status == "ACTIVE"} onCheckedChange={(checked) => handleAdsetStatusChange(i, checked)} />
                                              <span className="text-sm font-medium">{adset.name}</span>
                                              <Button
                                                disabled={isLoadingCampaign}
                                                variant="ghost"
                                                size="sm"
                                                className="h-5 hidden group-hover:block"
                                                onClick={(e) => handleOpenEditAdset(e, i)}
                                              >
                                                <EditIcon className="w-4 h-4" />
                                              </Button>
                                            </div>

                                          </div>

                                          <div className="flex flex-row  justify-between gap-4">
                                            <div className="flex flex-col gap-4">
                                              {adset.daily_budget > 0 && <div className="flex w-[100px] items-start gap-1">
                                                <span className="text-sm">Budget:</span>
                                                <span className="text-sm text-gray-600 flex flex-wrap gap-1"><Badge variant="secondary">{formatCurrency(adset.daily_budget, false)}</Badge></span>
                                              </div>}
                                              <div className="flex flex-col items-start gap-1">
                                                <span className="text-sm">Saved audiences:</span>
                                                <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                                  {fbSavedAudiences.filter((audience) => audience.id == adset.savedAudienceId).map((audience: any, indx: number) => (
                                                    <Badge className="justify-start" key={`savedAudiences-${indx}`} variant="secondary">{audience.name}</Badge>
                                                  ))}
                                                </span>
                                              </div>
                                            </div>

                                            <div className="flex flex-wrap gap-2 w-3/5">
                                              {adset.adGroups?.map((adGroup: any, ii: number) => (
                                                <div key={`ad-${i}-${ii}`} className="border w-full xl:w-fit light:bg-white rounded-lg p-3">
                                                  <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                      <Switch checked={adGroup.status == "ACTIVE"} onCheckedChange={(checked) => handleAdGroupStatusChange(i, ii, checked)} />
                                                      {/* <span className="text-sm font-medium">New Ad Group #{adGroup.index + 1}</span> */}
                                                      <span className="text-sm font-medium">{adGroup.name}</span>
                                                    </div>
                                                  </div>

                                                  <div className="flex mt-2">
                                                    <div className="flex gap-2">
                                                      {adGroup?.assets?.map((assetCode: string, j: number) => {
                                                        const asset = adGroup?.dataAssets?.find((asset: any) => asset.assetCode == assetCode);
                                                        if (!asset) return null;
                                                        const thumbImage = asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
                                                        return (
                                                          <div key={`ad-${i}-${j}`} className="w-8 h-8 bg-gray-200 rounded flex-shrink-0">
                                                            <img src={thumbImage} alt="Ad preview" className="w-full h-full object-cover rounded" />
                                                          </div>
                                                        )
                                                      })}
                                                    </div>
                                                    {/* <div>
                                                      {adGroup?.titles?.map((title: string, j: number) => (
                                                        <div key={`ad-${i}-${j}`} className="flex items-start gap-1">
                                                          <span className="text-sm">Title {j + 1}:</span>
                                                          <span className="text-sm text-gray-600">{title}</span>
                                                        </div>
                                                      ))}
                                                    </div> */}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>

                                          </div>
                                        </div>
                                      ))}</>}
                                  </div>

                                  {!selectedCampaign && <div className="w-1/3 ">
                                    <div className="flex items-center justify-between">
                                      <h4 className="text-sm font-medium">
                                        Ad Group - <span className="text-gray-500">Variations ({totalAds} ads)</span>
                                      </h4>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleCreateGroupAd}
                                      >
                                        <PlusIcon className="w-4 h-4" />
                                      </Button>
                                    </div>

                                    {!selectedCampaign && <>
                                      {dataConfig?.adGroupConfig?.groups.map((adGroup: any, i: number) => (
                                        <div key={`ad-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center">
                                              <Button size="sm" variant="ghost" onClick={() => handleShowEditGroupAd(i)}><EditIcon /></Button>
                                              {/* <span className="text-sm font-medium">{adGroup.name}Ad Group #{i + 1} ({adGroup?.assets?.length ?? 0})</span> */}
                                              <span className="text-sm font-medium">{adGroup.name}</span>
                                            </div>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleRemoveGroupAd(i)}
                                            >
                                              <XIcon className="w-4 h-4" />
                                            </Button>
                                          </div>

                                          <div className="flex">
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
                                            <div className="flex items-center gap-2 overflow-y-auto pt-2">
                                              {adGroup?.assets?.map((assetCode: string, j: number) => {
                                                // const asset = savedAssets.find((asset) => asset.assetCode == assetCode);
                                                const asset = adGroup?.dataAssets?.find((asset: any) => asset.assetCode == assetCode);
                                                if (!asset) return null;
                                                const thumbImage = asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
                                                return (
                                                  <div key={`ad-${i}-${j}`} className="rounded flex-shrink-0 relative group">
                                                    {/* <img src={thumbImage} alt="Ad preview" className="w-full h-full object-cover rounded" /> */}
                                                    <HoverZoomImage width={40} height={40} src={thumbImage} alt={""} />
                                                    <a
                                                      className="absolute -top-2 -right-2 p-0.5 cursor-pointer group-hover:opacity-100 opacity-0 transition rounded"
                                                      onClick={() => handleRemoveAd(i, j)}
                                                      href="#"
                                                    >
                                                      <XIcon className="w-4 h-4 text-red-500 bg-white" />
                                                    </a>
                                                  </div>
                                                )
                                              })}
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleAddMoreAd(i)}
                                              >
                                                <PlusIcon className="w-4 h-4" />
                                              </Button>
                                            </div>
                                            {/* <div>
                                              {adGroup?.titles?.map((title: string, j: number) => (
                                                <div key={`ad-${i}-${j}`} className="flex items-start gap-1">
                                                  <span className="text-sm">Title {j + 1}:</span>
                                                  <span className="text-sm text-gray-600">{title}</span>
                                                </div>
                                              ))}
                                            </div> */}
                                          </div>
                                        </div>
                                      ))}
                                    </>}
                                    {selectedCampaign && <>
                                      {selectedCampaign?.adsets?.map((adset: any, i: number) => (<div key={`adset-${i}`} >{adset.adGroups?.map((adGroup: any, ii: number) => (
                                        <div key={`ad-${i}-${ii}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center">
                                              {/* <span className="text-sm font-medium">New Ad Group #{i + 1}</span> */}
                                              <span className="text-sm font-medium">{adGroup.name}</span>
                                            </div>
                                          </div>

                                          <div className="flex mt-2">
                                            <div className="flex gap-2">
                                              {adGroup?.assets?.map((assetCode: string, j: number) => {
                                                // const asset = savedAssets.find((asset) => asset.assetCode == assetCode);
                                                const asset = adGroup?.dataAssets?.find((asset: any) => asset.assetCode == assetCode);
                                                if (!asset) return null;
                                                const thumbImage = asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
                                                return (
                                                  <div key={`ad-${i}-${j}`} className="w-8 h-8 bg-gray-200 rounded flex-shrink-0">
                                                    <img src={thumbImage} alt="Ad preview" className="w-full h-full object-cover rounded" />
                                                  </div>
                                                )
                                              })}
                                            </div>
                                            {/* <div>
                                              {adGroup?.titles?.map((title: string, j: number) => (
                                                <div key={`ad-${i}-${j}`} className="flex items-start gap-1">
                                                  <span className="text-sm">Title {j + 1}:</span>
                                                  <span className="text-sm text-gray-600">{title}</span>
                                                </div>
                                              ))}
                                            </div> */}
                                          </div>
                                        </div>
                                      ))}</div>))}
                                    </>}
                                  </div>}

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
            </div>
            <div className="p-3 flex items-end justify-between">
              <div>
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <CheckCircle2Icon className="h-4 w-4 text-primary" /> Setup Campaigns Variations
                    </BreadcrumbItem>
                    <BreadcrumbSeparator>
                      <SlashIcon />
                    </BreadcrumbSeparator>
                    <BreadcrumbItem>
                      <div className="text-sm">
                        A total of <span className="font-medium">{totalCampaigns}</span> Campaigns, <span className="font-medium">{totalAdsets}</span> Ad Sets and <span className="font-medium">{totalAds}</span> Ads will be created
                      </div>
                    </BreadcrumbItem>

                    {validDataConfig() && <BreadcrumbItem>
                      <ButtonClearDrafts isLoadingCampaign={isLoadingCampaign} handleClearDrafts={handleClearDrafts} />
                    </BreadcrumbItem>}
                  </BreadcrumbList>
                </Breadcrumb>

              </div>

              {validDataConfig() && <div className="flex items-end flex-col gap-2">
                <CreateQueue
                  openCopyDialog={openCopyDialog}
                  setOpenCopyDialog={setOpenCopyDialog}
                  isLoadingQueue={isLoadingQueue}
                  disableAction={!isValidPublish}
                  handleCopyNow={handleCopyNow}
                  nameAction={`Publish (${formatCurrency(totalDailyBudget, false)})`}
                  cloneCampaigns={cloneCampaigns ?? []}
                  games={games}
                  errorMessage={errorMessage}
                  countries={countries}
                />

              </div>}

            </div>
          </div>
        </>
      )}
      <AssetBrowser
        open={openAssetBrowser}
        setOpen={handleShowBrowser}
        handleAddAd={handleAddAd}
        handleAddAds={handleAddAds}
        selectAdset={selectAdset}
        defaultAssetsSelected={defaultAssetsSelected}
      />
      {openEditGroupAd && (
        <EditGroupAd
          openEditGroupAd={openEditGroupAd}
          setOpenEditGroupAd={setOpenEditGroupAd}
          groupAd={groupAd}
          handleEditGroupAd={handleEditGroupAd}
          advantageCreatives={keys?.advantageCreatives}
          defaultAssetsSelected={defaultAssetsSelected}
          workspaceCode={workspaceCode}
        />
      )}
      {campaignIndex > -1 && (
        <EditCampaign
          campaignIndex={campaignIndex}
          setCampaignIndex={setCampaignIndex}
          campaign={dataConfig?.campaigns[campaignIndex]}
          handleUpdateCampaign={handleUpdateCampaign}
        />
      )}
      {adsetIndex > -1 && (
        <EditAdset
          adsetIndex={adsetIndex}
          setAdsetIndex={setAdsetIndex}
          adset={dataConfig?.campaigns[viewCampaignId]?.adsets[adsetIndex]}
          handleUpdateAdset={handleUpdateAdset}
        />
      )}
    </>
  );
}
