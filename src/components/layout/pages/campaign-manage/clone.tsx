"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// import { convertCampaignToFacebookPayload } from "@/lib/utils";
import { TrashIcon, Loader2Icon, PlusIcon, EditIcon } from "lucide-react";
import { Adset } from "@/components/layout/pages/campaign-manage/adset";
import {
  CampaignConfig,
  UserConfig,
  AssetConfig,
  AppConfig,
  CountryConfig,
} from "@/lib/types";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { ButtonUpdateCampaign } from "./update-campaign";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { CampaignButtons } from "./campaign-buttons";
import { AssetBrowser } from "./asset-browser";
import { ActionStatus } from "./action-status";

import {
  cn,
  formatDateTime,
  formatCurrency,
  formatNumberWithThousandSeparator,
  parseCampaignFacebook,
  formatNameCampaign,
  joinNameCampaign,
  validSavedAudiences,
} from "@/lib/utils";
import { CreateQueue } from "./create-queue";
// import OptimizationGoal from "@/components/custom/optimization-goal";
import { ObjectiveBadge } from "@/components/custom/objective-badge";
import { FeaturesConst } from "@/constants/build-config";
import { buildCampaignManageAgentContext } from "./agent-preview-adapter";
import { useGlobalChat } from "@/features/global-chat/GlobalChatContext";

export const Clone = ({
  campaign,
  campaignCode,
  userInfo,
  workspaceCode,
  fbCampaign,
  fbAdsets,
  fbAds,
  fbAudiences,
  fbSavedAudiences,
  handleChangeAccount,
  isLoading,
  action,
}: {
  campaign: CampaignConfig;
  campaignCode: string;
  userInfo: UserConfig;
  workspaceCode: string;
  fbCampaign: any;
  fbAdsets: any;
  fbAds: any;
  fbAudiences: any[];
  fbSavedAudiences: any[];
  handleChangeAccount: (accountId: string) => void;
  isLoading: boolean;
  action: "copy" | "create" | "edit";
}) => {
  const router = useRouter();
  const { keys } = useKeys();
  const { setAgentContext } = useGlobalChat();

  const [cloneCampaigns, setCloneCampaigns] = useState<any[]>([]);

  // Start clone from workflow
  const params = useSearchParams();

  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */
  const idQueueGroup = parseInt(params.get("id") ?? "0");
  const { isLoading: isLoadingQueue, doCreateQueueFacebook, getQueueGroup } = useApiQueue();

  useEffect(() => {
    if (idQueueGroup <= 0) return;

    const fetchList = async () => {
      const responseData = await getQueueGroup({
        idQueueGroup,
      });

      const dataConfig = responseData?.dataConfig;
      if (dataConfig && Array.isArray(dataConfig)) {
        setCloneCampaigns(dataConfig);
      } else {
        setCloneCampaigns([]);
      }
    };
    fetchList();
  }, [getQueueGroup, idQueueGroup]);
  const [openCopyDialog, setOpenCopyDialog] = useState(false);
  const [openChangeAccountDialog, setOpenChangeAccountDialog] = useState(false);
  const [tempChangeAccountId, setTempChangeAccountId] = useState(campaign.adAccountId);

  const [animationFadeOutAsset, setAnimationFadeOutAsset] = useState<string>("");
  const [indexCampaign, setIndexCampaign] = useState(-1);
  const [indexAdset, setIndexAdset] = useState(-1);

  const [openAssetBrowser, setOpenAssetBrowser] = useState(false);

  const [openEditCampaign, setOpenEditCampaign] = useState(-1);

  const games = keys?.games ?? [];
  const apps = keys?.apps ?? [];
  const pages = keys?.pages ?? [];
  const workspace = keys.workspace;
  const countries = keys?.countries ?? [];

  const filteredCountries = countries.filter((country: any) =>
    workspace?.manageCountries.includes(country.code),
  );

  const userManageGames = userInfo.permission.admin
    ? workspace?.manageGames
    : (userInfo?.manageGames ?? []);

  const filteredGames =
    Array.isArray(games) && Array.isArray(workspace?.manageGames) && Array.isArray(userManageGames)
      ? games.filter(
          (game: any) =>
            workspace.manageGames.includes(game.appNameID) &&
            userManageGames.includes(game.appNameID),
        )
      : [];

  const userManageApps = userInfo.permission.admin
    ? workspace?.manageApps
    : (userInfo?.manageApps ?? []);

  const filteredApps =
    Array.isArray(apps) && Array.isArray(workspace?.manageApps) && Array.isArray(userManageApps)
      ? apps.filter(
          (app: any) =>
            (workspace.manageApps.includes(app.applicationId) ||
              workspace.manageApps.includes(app.appCode)) &&
            (userManageApps.includes(app.applicationId) || userManageApps.includes(app.appCode)),
        )
      : [];

  const userManagePages = userInfo.permission.admin
    ? workspace?.managePages
    : (userInfo?.managePages ?? []);

  const filteredPages =
    Array.isArray(pages) && Array.isArray(workspace?.managePages) && Array.isArray(userManagePages)
      ? pages.filter(
          (page: any) =>
            workspace.managePages.includes(page.pageId) && userManagePages.includes(page.pageId),
        )
      : [];

  const limits = keys?.limits ?? [];
  const limitBudgetCampaignInput =
    Number(limits?.find((l) => l.code === "campaign_budget")?.maxValue) ?? 20000;
  const limitBudgetAdsetInput =
    Number(limits?.find((l) => l.code === "adset_budget")?.maxValue) ?? 20000;

  const [adAccountIdClone, setAdAccountIdClone] = useState(campaign.adAccountId);
  const handleAccountChange = (accountId: string) => {
    setAdAccountIdClone(accountId);
    handleChangeAccount(accountId);
    if (action == "copy") {
      setCloneCampaigns([]);
    }
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", accountId);
    window.history.pushState({}, "", url.toString());
    setOpenChangeAccountDialog(false);
  };

  const handleSelectAccount = (value: string) => {
    setTempChangeAccountId(value);
    if (cloneCampaigns.length === 0) {
      handleAccountChange(value);
    } else {
      setOpenChangeAccountDialog(true);
    }
  };
  const handleCancelSelectAccount = () => {
    setOpenChangeAccountDialog(false);
    setTempChangeAccountId(adAccountIdClone);
  };

  const handleAddCampaign = () => {
    // Campaign
    const indx = cloneCampaigns.length + 1;

    let newCampaign = parseCampaignFacebook(
      fbCampaign,
      {
        nameObj: action == "copy" ? { note: "- Copy " + indx } : {},
        objective: fbCampaign.objective,
        special_ad_categories: fbCampaign.special_ad_categories,
        is_skadnetwork_attribution: fbCampaign.is_skadnetwork_attribution,
        status: fbCampaign.status ?? "PAUSED",
        id: fbCampaign.id,
        // ...(action == "edit" && { id: fbCampaign.id }),
        ...(action == "create" && { daily_budget: 1000, bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
        optimization_goal: fbCampaign.optimization_goal ?? "APP_INSTALLS",
      },
      fbAdsets,
      fbAds,
      keys.apps,
      keys.countries,
      keys.pages,
    );

    newCampaign = {
      ...newCampaign,
      adsets: newCampaign?.adsets.map((adset: any) => {
        const newAdset = {
          ...adset,
          zps_action: action == "edit" ? "no_change" : "create_adset",
          ads: adset.ads.map((ad: any) => {
            return {
              ...ad,
              zps_action: action == "edit" ? "no_change" : "create_ad",
              creative: {
                ...ad.creative,
                zps_action: action == "edit" ? "no_change" : "create_creative",
              },
            };
          }),
        };
        return newAdset;
      }),
      // zps_action: action == "edit" ? "no_change" : "create_campaign",
      zps_action: action == "edit" ? "update_campaign" : "create_campaign",
    };

    // Fix daily_budget
    if (newCampaign.daily_budget) {
      // convert string to number if it's a string
      newCampaign.daily_budget = parseFloat(newCampaign.daily_budget.toString()) || 0;
    }

    setCloneCampaigns((campaigns) => [...campaigns, newCampaign]);
  };

  const handleRemoveCampaign = (indx: number) => {
    setCloneCampaigns((campaigns) => campaigns.slice(0, indx).concat(campaigns.slice(indx + 1)));
  };
  const handleCopyCampaign = (campaign: any) => {
    const indx = cloneCampaigns.length + 1;

    const nameParts = campaign.name?.split("|") ?? [];
    const nameFormatted = formatNameCampaign(nameParts);

    const note = `${nameFormatted.note} - Copy ${indx}`;
    const nameObj = {
      ...nameFormatted,
      note,
    };

    const newCampaign = {
      ...campaign,
      adsets: campaign.adsets.map((adset: any) => {
        const newAdset = {
          ...adset,
          zps_action: "create_adset",
          ads: adset.ads.map((ad: any) => {
            return {
              ...ad,
              zps_action: "create_ad",
              creative: {
                ...ad.creative,
                zps_action: "create_creative",
              },
            };
          }),
        };
        return newAdset;
      }),
      nameObj: nameFormatted,
      name: joinNameCampaign(nameObj, 0),
      zps_action: "create_campaign",
    };

    setCloneCampaigns((campaigns) => [...campaigns, newCampaign]);
  };
  const handleCopyNow = async () => {
    // DEBUG: check values
    if (1 != 1) {
      console.log(cloneCampaigns);
    } else {
      // Start create queue
      const res = await doCreateQueueFacebook({
        workspaceCode,
        adAccountId: adAccountIdClone,
        originalAdAccountId: campaign.adAccountId,
        fbCampaign,
        cloneCampaigns,
        logType: action == "edit" ? "" : "manage-campaign",
        dataConfig: cloneCampaigns,
      });
      if (res.result === "success") {
        if (res.stats.total) {
          toast.success(
            res.stats.total +
              " queues created successfully." +
              (res.allowAutoApprove
                ? " Auto-approved"
                : " Waiting for approval (" + res.finalApproveRole + ")"),
          );
        } else {
          toast.error("No queues created. Please check your selection.");
        }

        setOpenCopyDialog(false);
        setCloneCampaigns([]);
        // if (action == "create") {
        const url = `/fb/campaigns?workspaceCode=${workspaceCode}&adAccountId=${adAccountIdClone}`;
        router.push(url);
        // }
      }
    }
  };

  const totalCampaigns = cloneCampaigns.length;
  const totalAdsets = cloneCampaigns.reduce((total, campaign) => total + campaign.adsets.length, 0);
  const totalAds = cloneCampaigns.reduce(
    (total, campaign) =>
      total +
      campaign.adsets.reduce((totalAdset: number, adset: any) => totalAdset + adset.ads.length, 0),
    0,
  );

  const handleUpdateCampaign = (indx: number, campaign: any) => {
    setCloneCampaigns((campaigns) => {
      // const index = campaigns.findIndex((c) => c.id === campaign.id);
      // if (index === -1) return campaigns;

      return [...campaigns.slice(0, indx), campaign, ...campaigns.slice(indx + 1)];
    });
  };
  const handleCampaignStatus = (active: boolean, campaign: any, indx: number) => {
    const newCampaign = {
      ...campaign,
      status: active ? "ACTIVE" : "PAUSED",
      zps_action:
        campaign.zps_action != "create_campaign" ? "update_campaign" : campaign.zps_action,
    };
    setCloneCampaigns((campaigns) => {
      return [...campaigns.slice(0, indx), newCampaign, ...campaigns.slice(indx + 1)];
    });
  };
  const handleUpdateAdset = (indx: number, indx2: number, dataUpdate: any) => {
    setCloneCampaigns((campaigns) => {
      const currentAdset = campaigns[indx].adsets[indx2];
      const newCampaigns = [...campaigns];
      const zps_action =
        currentAdset.zps_action === "create_adset"
          ? "create_adset"
          : action === "edit"
            ? "update_adset"
            : "create_adset";

      newCampaigns[indx].adsets[indx2] = {
        ...newCampaigns[indx].adsets[indx2],
        ...dataUpdate,
        zps_action,
      };
      return newCampaigns;
    });

    /* setCloneCampaigns((campaigns) => {
      const index = campaigns.findIndex((c) => c.id === campaign.id);
      if (index === -1) return campaigns;

      return [
        ...campaigns.slice(0, index),
        campaign,
        ...campaigns.slice(index + 1),
      ];
    }); */
  };
  const handleCopyAdset = (indx: number, adset: any, numberOfCopies: number) => {
    for (let i = 0; i < numberOfCopies; i++) {
      copyAdset(indx, adset);
    }
  };

  const handleCopyAdsetCampaigns = (
    adset: any,
    numberOfCopies: number,
    selectedCampaigns: any[],
  ) => {
    const currentCampaigns = [...cloneCampaigns];

    selectedCampaigns.forEach((campaign) => {
      // Check if campaign already exists
      if (currentCampaigns.some((newCampaign) => newCampaign.id === campaign.campaignPlatformId)) {
        for (let i = 0; i < numberOfCopies; i++) {
          const indx = currentCampaigns.findIndex(
            (newCampaign) => newCampaign.id === campaign.campaignPlatformId,
          );
          copyAdset(indx, adset);
        }
        return;
      }

      const randomNumber = Math.floor(Math.random() * 1000);
      const newAdset = {
        ...adset,
        name: `${adset.name} - New Adset ${randomNumber}`,
        zps_action: "create_adset",
        ads: [
          ...adset.ads.map((ad: any) => {
            return {
              ...ad,
              zps_action: "create_ad",
              creative: {
                ...ad.creative,
                zps_action: "create_creative",
              },
            };
          }),
        ],
      };

      // update number copies
      const newAdsetCopies = [];
      for (let i = 0; i < numberOfCopies; i++) {
        const newAdsetCopy = {
          ...newAdset,
          name: `${newAdset.name} - Copy ${i + 1}`,
        };
        newAdsetCopies.push(newAdsetCopy);
      }

      const firstAppInAdsets = adset?.promoted_object ?? {};
      // const appInfo = apps?.find((app: any) => app.applicationId === firstAppInAdsets.application_id);
      const platform = firstAppInAdsets?.object_store_url?.includes("play.google.com")
        ? "Android"
        : "iOS";
      const appInfo =
        apps?.find(
          (app: AppConfig) =>
            app.applicationId === firstAppInAdsets.application_id && app.platform === platform,
        ) ?? {};

      const firstPageInAd = adset.ads[0]?.creative?.object_story_spec ?? {};
      const pageInfo = pages?.find((page: any) => page.pageId === firstPageInAd.page_id);

      const campaignName = campaign.name ?? campaign.campaignName;
      const nameFormatted = formatNameCampaign(campaignName?.split("|") ?? []);
      const firstCountry =
        filteredCountries?.find(
          (country: any) => country.code === nameFormatted.country.toLocaleUpperCase(),
        ) ?? {};

      const newCampaign = {
        name: campaignName,
        id: campaign.campaignPlatformId,
        daily_budget: campaign.dailyBudget,
        // objective: fbCampaign.objective,
        // special_ad_categories: fbCampaign.special_ad_categories,
        // is_skadnetwork_attribution: fbCampaign.is_skadnetwork_attribution,
        // status: "PAUSED",
        adsets: [...newAdsetCopies],
        zps_action: "no_change",
        storeAppInfo: appInfo,
        pageInfo,
        country: firstCountry,
        optimization_goal: campaign.optimizationGoal,
      };
      currentCampaigns.push(newCampaign);
    });

    setCloneCampaigns([...currentCampaigns]);
  };
  const handleAddAdset = (indx: number) => {
    const adset = {
      name: `New Adset ${indx}`,
      zps_action: "create_adset",
      ads: [],
    };
    copyAdset(indx, adset);
  };

  const copyAdset = (indx: number, adset: any) => {
    const newCampaigns = [...cloneCampaigns];
    const stt = newCampaigns[indx].adsets ? newCampaigns[indx].adsets.length : 1;

    const newAdset = {
      ...adset,
      name: `${adset.name} - Copy ${stt}`,
      zps_action: "create_adset",
      ads: adset.ads.map((ad: any) => {
        return {
          ...ad,
          zps_action: "create_ad",
          creative: {
            ...ad.creative,
            zps_action: "create_creative",
          },
        };
      }),
    };
    if (!newCampaigns[indx].adsets) {
      newCampaigns[indx].adsets = [];
    }
    newCampaigns[indx].adsets = [...newCampaigns[indx].adsets, newAdset];
    setCloneCampaigns(newCampaigns);
  };

  const handleRemoveAdset = (indx: number, indx2: number) => {
    const campaign = cloneCampaigns[indx];
    const adset = cloneCampaigns[indx].adsets[indx2];
    if (action == "edit" && adset.zps_action !== "create_adset") {
      const newCampaigns = [...cloneCampaigns];
      newCampaigns[indx].adsets[indx2].zps_action = "delete_adset";
      setCloneCampaigns(newCampaigns);
    } else {
      setAnimationFadeOutAsset(`${indx}-${indx2}`);

      // settimeout 300ms
      setTimeout(() => {
        const newCampaigns = [...cloneCampaigns];
        if (Array.isArray(newCampaigns[indx].adsets)) {
          newCampaigns[indx].adsets.splice(indx2, 1);
        }

        // trường hợp duplicate adset vào 1 campaign khác rồi xóa adset đó
        if (campaign.zps_action == "no_change" && campaign.adsets.length <= 1) {
          console.log("no_change", campaign);
          setCloneCampaigns((campaigns) =>
            campaigns.slice(0, indx).concat(campaigns.slice(indx + 1)),
          );
        } else {
          setCloneCampaigns(newCampaigns);
        }
        setAnimationFadeOutAsset("");
      }, 500);
    }
  };

  const handleAddAd = (asset: AssetConfig) => {
    const newCampaigns = [...cloneCampaigns];
    const selectCampaign = newCampaigns[indexCampaign];
    const selectAdset = selectCampaign.adsets[indexAdset];
    const findExistAd = selectAdset.ads.find(
      (ad: any) => ad.creative.asset_code === asset.assetCode,
    );
    if (findExistAd) {
      // remove it
      const newAds = selectAdset.ads.filter(
        (ad: any) => ad.creative.asset_code !== asset.assetCode,
      );
      setCloneCampaigns((campaigns) => {
        const updatedCampaigns = [...campaigns];
        updatedCampaigns[indexCampaign] = {
          ...updatedCampaigns[indexCampaign],
          adsets: updatedCampaigns[indexCampaign].adsets.map((adset: any, idx: number) =>
            idx === indexAdset ? { ...adset, ads: newAds } : adset,
          ),
        };
        return updatedCampaigns;
      });
    } else {
      const newAd = {
        // name: "Ad " + (selectAdset.ads.length + 1),
        // name: asset.assetName + " " + (selectAdset.ads.length + 1),
        name: asset.assetName,
        creative: {
          asset_code: asset.assetCode,
          thumbnail_url: asset.videoThumbnailPathFull || asset.filePathFull,
          zps_action: "create_creative",
        },
        zps_action: "create_ad",
        // id: selectAdset.id ?? "",
      };
      const updatedAdset = {
        ...selectAdset,
        ads: [...selectAdset.ads, newAd],
      };

      setCloneCampaigns((campaigns) => {
        const updatedCampaigns = [...campaigns];
        updatedCampaigns[indexCampaign] = {
          ...updatedCampaigns[indexCampaign],
          adsets: updatedCampaigns[indexCampaign].adsets.map((adset: any, idx: number) =>
            idx === indexAdset ? updatedAdset : adset,
          ),
        };
        return updatedCampaigns;
      });
      console.log("add ad");
    }
    // Clear asset browser
    // setOpenAssetBrowser(false);
    // setIndexCampaign(-1);
    // setIndexAdset(-1);
  };

  const handleAddAds = (assets: AssetConfig[]) => {
    const newCampaigns = [...cloneCampaigns];
    const selectCampaign = newCampaigns[indexCampaign];
    const selectAdset = selectCampaign.adsets[indexAdset];

    const ads = assets.map((asset: AssetConfig) => {
      return {
        // name: "Ad " + (selectAdset.ads.length + 1),
        // name: asset.assetName + " " + (selectAdset.ads.length + 1),
        name: asset.assetName,
        creative: {
          asset_code: asset.assetCode,
          thumbnail_url: asset.videoThumbnailPathFull || asset.filePathFull,
          zps_action: "create_creative",
        },
        zps_action: "create_ad",
        // id: selectAdset.id ?? "",
      };
    });

    const updatedAdset = {
      ...selectAdset,
      ads: [...selectAdset.ads, ...ads],
    };

    setCloneCampaigns((campaigns) => {
      const updatedCampaigns = [...campaigns];
      updatedCampaigns[indexCampaign] = {
        ...updatedCampaigns[indexCampaign],
        adsets: updatedCampaigns[indexCampaign].adsets.map((adset: any, idx: number) =>
          idx === indexAdset ? updatedAdset : adset,
        ),
      };
      return updatedCampaigns;
    });
  };

  const handleOpenBrowser = (indx: number, indx2: number, open: boolean) => {
    setOpenAssetBrowser(open);
    setIndexCampaign(indx);
    setIndexAdset(indx2);
  };
  const handleRemoveAdMain = (indx: number, indx2: number, indx3: number) => {
    const ad = cloneCampaigns[indx].adsets[indx2].ads[indx3];
    if (action == "edit" && ad.zps_action !== "create_ad") {
      const newCampaigns = [...cloneCampaigns];
      newCampaigns[indx].adsets[indx2].ads[indx3].zps_action = "update_ad";
      setCloneCampaigns(newCampaigns);
    } else {
      const newCampaigns = [...cloneCampaigns];
      newCampaigns[indx].adsets[indx2].ads.splice(indx3, 1);
      setCloneCampaigns(newCampaigns);
    }
  };
  const handleUpdateAdMain = (indx: number, indx2: number, indx3: number, ad: any) => {
    const adOld = cloneCampaigns[indx].adsets[indx2].ads[indx3];
    const newCampaigns = [...cloneCampaigns];

    const zps_action =
      adOld.zps_action == "create_ad"
        ? adOld.zps_action
        : action === "edit"
          ? "update_ad"
          : adOld.zps_action;

    newCampaigns[indx].adsets[indx2].ads[indx3] = { ...adOld, ...ad, zps_action };

    setCloneCampaigns(newCampaigns);
  };

  let errorMessage = "";
  const checkValidCampaign = () => {
    let valid = true;
    let updateCounter = 0;
    cloneCampaigns.forEach((campaign) => {
      const campaignDailyBudget = parseFloat(campaign.daily_budget) || 0;
      // check in adsets empty ads then invalid
      campaign.adsets.forEach((adset: any) => {
        if (adset.ads.length == 0) {
          valid = false;
          errorMessage = "Adset " + adset.name + " has no ads";
        }
      });
      if (campaign.zps_action != "no_change") {
        const checkGame = filteredGames.find(
          (game: any) => game.appNameID === campaign.nameObj.appCode,
        );

        if (!checkGame) {
          valid = false;
          errorMessage = "Permission denied for game " + campaign.nameObj.appCode;
        }

        if (campaign.adsets.length == 0) {
          valid = false;
          errorMessage = "Campaign has no adsets";
        }
        // App
        if (!campaign.storeAppInfo) {
          valid = false;
          errorMessage = "App is required";
        }
        // page
        if (!campaign.pageInfo) {
          valid = false;
          errorMessage = "Page is required";
        }
      }

      // Check budget
      if (campaign.zps_action != "no_change") {
        if (campaignDailyBudget <= 0) {
          // Adset budget
          campaign.adsets.forEach((adset: any) => {
            if (adset.daily_budget < 0 || !adset.daily_budget) {
              valid = false;
              errorMessage = "Adset " + adset.name + " has no budget";
            }
          });

          if (campaign.adsets.length == 1) {
            valid = false;

            errorMessage = "Ad set budget not available for campaigns with a single ad set";
          }
        } else if (campaignDailyBudget > 0) {
          // Check if campaign budget is greater than 0
          if (campaign.adsets.length > campaignDailyBudget) {
            valid = false;
            errorMessage = `Your campaign budget must be at least US$${campaign.adsets.length}.00 to account for all ad sets in this campaign.`;
          }
        }
      }

      // Check update

      if (!campaign.zps_action.includes("no_change")) {
        updateCounter++;
      }
      campaign.adsets.forEach((adset: any) => {
        if (!adset.zps_action.includes("no_change")) {
          updateCounter++;
        }

        adset.ads.forEach((ad: any) => {
          if (!ad.zps_action.includes("no_change")) {
            updateCounter++;
          }
        });

        // Check valid saved audiences with Country campaign
        if (adset.saved_audience) {
          const saved_audience_id = adset.saved_audience.id;
          const convertedValidSavedAudiences = fbSavedAudiences.map((audience) => {
            const dataConfig = {
              countries: [campaign.country] as CountryConfig[],
            };
            const { valid, message } = validSavedAudiences(audience, dataConfig);
            return { ...audience, valid, message };
          });

          const findSavedAudience = convertedValidSavedAudiences.find(
            (audience) => audience.id === saved_audience_id,
          );
          if (findSavedAudience) {
            if (!findSavedAudience.valid) {
              valid = false;
              errorMessage = `Saved Audience "${findSavedAudience.name}" is not valid for country ${campaign.country.name}.`;
            }
          } else {
            valid = false;
            errorMessage = `Saved Audience not found`;
          }
        }
      });

      if (campaign.zps_action.includes("create_campaign")) {
        if (!campaign.optimization_goal) {
          valid = false;
          errorMessage = "Please edit Objective Type";
        }
      } else if (!campaign.zps_action.includes("no_change")) {
        if (!campaign.optimization_goal) {
          valid = false;
          errorMessage = "Optimization goal got error";
        }
      }
    });
    // Check if no changes made
    if (updateCounter == 0) {
      valid = false;
      errorMessage = "No changes made";
    }
    if (isLoadingQueue) {
      valid = false;
    }
    if (totalAds == 0) {
      valid = false;
    }
    if (totalCampaigns >= 20) {
      errorMessage = "Please reduce campaigns below 20";
      valid = false;
    }

    return valid;
  };
  const disableAction = !checkValidCampaign();

  /* useEffect(() => {
    console.log("action", action);
    if (action == "edit" && cloneCampaigns.length == 0) {
      handleAddCampaign();
    }
  }, [action]); */

  if ((action == "edit" || action == "create") && cloneCampaigns.length == 0) {
    handleAddCampaign();
  }

  const nameAction =
    {
      copy: "Copy now",
      create: "Create now",
      edit: "Update now",
    }[action] || "Copy now";

  const actionPage =
    {
      copy: "Clone Campaign(s)",
      create: "Create Campaign(s)",
      edit: "Edit Campaign",
    }[action] || "Clone Campaign(s)";

  const agentContext = useMemo(
    () =>
      buildCampaignManageAgentContext({
        action,
        workspaceCode,
        campaignCode,
        currentAdAccountId: adAccountIdClone,
        campaign,
        fbCampaign,
        fbAdsets,
        fbAds,
        cloneCampaigns,
      }),
    [
      action,
      workspaceCode,
      campaignCode,
      adAccountIdClone,
      campaign,
      fbCampaign,
      fbAdsets,
      fbAds,
      cloneCampaigns,
    ],
  );

  useEffect(() => {
    setAgentContext(agentContext);
    return () => setAgentContext(null);
  }, [agentContext, setAgentContext]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-6">
      {/* Header Navigation */}
      {/* <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Campaigns</span>
        <span>/</span>
        <span>Clone Campaign</span>
      </div> */}

      {/* Original Campaign Section */}
      {action != "create" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card className="md:col-span-1">
            <CardContent className="pt-6">
              <h2 className="mb-2 text-lg font-semibold">Original Campaign</h2>
              <div className="light:text-blue-600">{fbCampaign.name}</div>
              <div className="mt-2 flex gap-2">
                {FeaturesConst.campaignAEO && (
                  <ObjectiveBadge value={fbCampaign.optimization_goal} />
                )}
                {/* <Button variant="outline" size="sm">
                Truco ?
              </Button>
              <Button variant="outline" size="sm">
                Clone #22 ?
              </Button> */}
              </div>
              {/* <Button
              variant="outline"
              size="sm"
              className="mt-4 flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Campaign
            </Button> */}
            </CardContent>
          </Card>

          {/* Campaign Details */}
          <Card className="md:col-span-1">
            <CardContent className="pt-6">
              <h2 className="mb-4 text-lg font-semibold">Campaign Details</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Status</span>
                  <span>{fbCampaign.status}</span>
                </div>
                <div className="flex justify-between">
                  <span>Daily Budget</span>
                  <span>{formatCurrency(fbCampaign.stats?.total_daily_budget)}</span>
                </div>
                {/* <div className="flex justify-between">
                <span>Spend</span>
                <span>
                  {formatCurrency(fbCampaign.insights?.spend)}
                </span>
              </div> */}
                <div className="flex justify-between">
                  <span>Created At</span>
                  <span>{formatDateTime(fbCampaign.created_time)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Results */}
          <Card className="md:col-span-1">
            <CardContent className="pt-6">
              <h2 className="mb-4 text-lg font-semibold">Result</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Reach</span>
                  <span>{formatNumberWithThousandSeparator(fbCampaign.insights?.reach)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Impression</span>
                  <span>{formatNumberWithThousandSeparator(fbCampaign.insights?.impressions)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cost per result</span>
                  <span>{formatCurrency(fbCampaign.insights?.cpc)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount spend</span>
                  <span>{formatCurrency(fbCampaign.insights?.spend)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Clone Configuration */}
      {true ? (
        <div className="mt-8 flex items-center gap-4">
          <div className="flex-1">
            <h2 className="mb-2 text-lg font-semibold">{actionPage}</h2>
            {/* <p className="text-sm text-gray-500">Configuration</p> */}
          </div>
          {action != "edit" && (
            <div className="flex items-center gap-4">
              <Select value={tempChangeAccountId} onValueChange={handleSelectAccount}>
                <SelectTrigger className="w-[300px] hidden">
                  <SelectValue placeholder="" />
                </SelectTrigger>
                <SelectContent>
                  {workspace?.manageAdAccounts?.map((adAccount) => (
                    <SelectItem key={adAccount.id} value={adAccount.id}>
                      {adAccount.name} ({adAccount.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {action == "copy" && (
                <Button
                  onClick={handleAddCampaign}
                  disabled={isLoading || cloneCampaigns.length > 5}
                  className="w-[70px]"
                >
                  {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Copy</span>}
                </Button>
              )}
            </div>
          )}
          <Dialog open={openChangeAccountDialog} onOpenChange={setOpenChangeAccountDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Are you absolutely sure?</DialogTitle>
                <DialogDescription>Your campaigns copied will be cleared.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant={"outline"} onClick={handleCancelSelectAccount}>
                  Cancel
                </Button>
                <Button onClick={() => handleAccountChange(tempChangeAccountId)}>
                  <span>Change Account</span>
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      ) : (
        <div className="mt-8 flex items-center gap-4">
          <div className="flex-1">
            <h2 className="mb-2 text-lg font-semibold">Manage Campaigns</h2>
            {action != "create" && <p className="text-sm text-gray-500">No adset found</p>}
          </div>
        </div>
      )}

      {/* Clones Section */}
      <div className="space-y-6">
        {/* Clone Cards */}
        {cloneCampaigns.map((camp: any, indx: number) => {
          const totalAdsetBudget =
            camp.adsets.reduce((total: number, adset: any) => {
              return total + (parseFloat(adset.daily_budget) ?? 0);
            }, 0) || 0;
          const totalAdsetBudgetFormatted = totalAdsetBudget;
          const totalCampaignBudget = parseFloat(camp.daily_budget) || 0;
          const totalCampaignBudgetFormatted = totalCampaignBudget;
          const totalBudget =
            camp.daily_budget > 0 ? totalCampaignBudgetFormatted : totalAdsetBudgetFormatted;
          const totalBudgetText =
            camp.daily_budget > 0
              ? `Campaign budget: ${formatCurrency(totalBudget)}`
              : `Total adset budget: ${formatCurrency(totalBudget)}`;

          return (
            <Card key={`camp-${indx}`} className="relative mb-4">
              <CardHeader className="light:bg-sky-50 flex flex-row items-center justify-between rounded-t-xl pb-0">
                <div className="flex flex-col">
                  <h3 className="font-bold">
                    <div className="flex items-center gap-2">
                      {camp.zps_action != "no_change" && (
                        <Switch
                          checked={camp.status === "ACTIVE"}
                          onCheckedChange={(checked) => handleCampaignStatus(checked, camp, indx)}
                        />
                      )}{" "}
                      {FeaturesConst.campaignAEO && (
                        <ObjectiveBadge value={camp.optimization_goal} />
                      )}
                      {camp.name} <ActionStatus zpsAction={camp.zps_action} />
                    </div>
                  </h3>

                  {camp.storeAppInfo && (
                    <small className="mt-2 flex flex-row items-center gap-2">
                      {camp.storeAppInfo?.platform == "iOS" ? (
                        <AppleIcon size={18} />
                      ) : (
                        <GoogleIcon size={16} />
                      )}{" "}
                      {camp.storeAppInfo?.name}
                    </small>
                  )}
                  <span
                    className={cn(
                      "mt-1",
                      totalCampaignBudget <= 0 && totalAdsetBudget <= 0 && "text-red-500",
                    )}
                  >
                    {totalBudgetText}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {camp.zps_action != "no_change" && (
                    <>
                      <Button variant="outline" onClick={() => setOpenEditCampaign(indx)}>
                        <EditIcon
                          className={cn((!camp.storeAppInfo || !camp.pageInfo) && "text-red-500")}
                        />
                      </Button>
                      {openEditCampaign == indx && (
                        <ButtonUpdateCampaign
                          limitBudgetCampaignInput={limitBudgetCampaignInput}
                          limitBudgetAdsetInput={limitBudgetAdsetInput}
                          open={openEditCampaign > -1}
                          setOpen={(open) => setOpenEditCampaign(open ? indx : -1)}
                          indx={indx}
                          countries={filteredCountries}
                          apps={filteredApps}
                          pages={filteredPages}
                          games={filteredGames}
                          campaign={camp}
                          action={action}
                          handleUpdateCampaign={handleUpdateCampaign}
                          workspaceCode={workspaceCode}
                        />
                      )}

                      <CampaignButtons
                        indx={indx}
                        campaign={camp}
                        totalCampaigns={totalCampaigns}
                        action={action}
                        handleCopyCampaign={handleCopyCampaign}
                        handleRemoveCampaign={handleRemoveCampaign}
                        handleAddAdset={handleAddAdset}
                      />
                    </>
                  )}
                  {false && action == "copy" && (
                    <Button onClick={() => handleRemoveCampaign(indx)} variant="outline">
                      <TrashIcon />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {camp.adsets.length == 0 && (
                  <div className="flex items-center gap-2">
                    <small className="text-red-500">No adset found.</small>
                    <Button onClick={() => handleAddAdset(indx)} variant="ghost" size="sm">
                      <PlusIcon />
                    </Button>
                  </div>
                )}
                {camp.adsets.map((adset: any, indx2: number) => (
                  <Adset
                    key={`adset-${indx}-${indx2}`}
                    workspaceCode={workspaceCode}
                    adAccountId={adAccountIdClone}
                    adset={adset}
                    campaign={camp}
                    fbAudiences={fbAudiences}
                    fbSavedAudiences={fbSavedAudiences}
                    indx={indx}
                    indx2={indx2}
                    handleUpdateAdset={handleUpdateAdset}
                    handleCopyAdset={handleCopyAdset}
                    handleCopyAdsetCampaigns={handleCopyAdsetCampaigns}
                    handleRemoveAdset={handleRemoveAdset}
                    animationFadeOutAsset={animationFadeOutAsset}
                    handleOpenBrowser={handleOpenBrowser}
                    handleRemoveAdMain={handleRemoveAdMain}
                    handleUpdateAdMain={handleUpdateAdMain}
                    action={action}
                    budgetType={camp.daily_budget > 0 ? "campaign" : "adset"}
                    limitBudgetAdsetInput={limitBudgetAdsetInput}
                  />
                ))}
              </CardContent>
            </Card>
          );
        })}

        {/* Summary */}
        {cloneCampaigns.length > 0 && (
          <div className="mt-8 flex items-center justify-between">
            <div className="grid grid-cols-3 gap-8">
              <div className="text-center">
                <div className="font-medium">Campaigns</div>
                <div className="text-2xl">{totalCampaigns}</div>
              </div>
              <div className="text-center">
                <div className="font-medium">Ad sets</div>
                <div className="text-2xl">{totalAdsets}</div>
              </div>
              <div className="text-center">
                <div className="font-medium">Ads</div>
                <div className="text-2xl">{totalAds}</div>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <CreateQueue
                openCopyDialog={openCopyDialog}
                setOpenCopyDialog={setOpenCopyDialog}
                isLoadingQueue={isLoadingQueue}
                disableAction={disableAction}
                handleCopyNow={handleCopyNow}
                nameAction={nameAction}
                cloneCampaigns={cloneCampaigns}
                games={games}
                errorMessage={errorMessage}
                countries={countries}
              />
              {/* <Dialog open={openCopyDialog} onOpenChange={setOpenCopyDialog}>
                <DialogTrigger asChild>
                  <Button disabled={disableAction} className="light:bg-blue-700">
                    {nameAction}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Are you absolutely sure?</DialogTitle>
                    <DialogDescription>This action cannot be undone.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button
                      variant={"outline"}
                      disabled={isLoadingQueue}
                      onClick={() => setOpenCopyDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button disabled={disableAction} onClick={handleCopyNow}>
                      {isLoadingQueue ? (
                        <Loader2Icon className="h-5 w-5 animate-spin" />
                      ) : (
                        <span>{nameAction}</span>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog> */}
              {/* {errorMessage && <small className="text-red-500">{errorMessage}</small>} */}
            </div>
          </div>
        )}
      </div>
      <AssetBrowser
        open={openAssetBrowser}
        setOpen={setOpenAssetBrowser}
        handleAddAd={handleAddAd}
        selectAdset={cloneCampaigns[indexCampaign]?.adsets[indexAdset]}
        handleAddAds={handleAddAds}
      />
    </div>
  );
};
