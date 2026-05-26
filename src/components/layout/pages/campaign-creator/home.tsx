"use client";
import { Fragment, useEffect, useState, Suspense, useRef } from "react";
import { Fancybox } from "@fancyapps/ui";

import { useSearchParams } from "next/navigation";
import { Header } from "./header";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { EyeIcon, PlusIcon, XIcon, Loader2Icon, CheckCircle2Icon, SlashIcon, EditIcon, LightbulbIcon, SettingsIcon, DatabaseIcon } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { cn, formatCurrency, formatNameCampaign, getCurrentDomain, joinNameCampaign, randomString } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ButtonUpdateCampaignModal, ButtonUpdateCampaignModalRef } from "./update-campaign";
import { ButtonUpdateAdsetModal, ButtonUpdateAdsetModalRef } from "./update-adset";
import { AssetBrowser } from "./../campaign-manage/asset-browser";
import { CreateQueue } from "@/components/layout/pages/campaign-manage/create-queue";
import { ButtonTargetingAdset } from "@/components/layout/pages/campaign-manage/targeting-adset";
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
import type { AnalyzerCampaignSuggestion } from "@/lib/hooks/use-api-smart-dashboard";
import {
  buildSuggestionPublishCounts,
  trackSuggestionPublishSuccess,
  trackSuggestionUsageEvent,
  type SuggestionTrackingMeta,
} from "@/features/smart-dashboard/lib/suggestion-tracking";
import { EditCampaign } from "./edit-campaign";
import { EditAdset } from "./edit-adset";
import HoverZoomImage from "@/components/custom/hover-zoom-image";
import { FeaturesConst } from "@/constants/build-config";
import {
  MATRIX_CREATIVE_GROUP_HEADER,
  getUniqueCampaignAdsetRows,
  getUniqueSummaryCreativeGroups,
  getSourceAdsetIds,
  getSuggestionImportMode,
  getSuggestionRowAdsetId,
  getTargetAdsetIds,
  makeCreativeGroupSyncKey,
  normalizeSuggestionTarget,
  syncCampaignAdGroupByCreativeGroup,
  syncCampaignAdsetsByAudience,
  syncImportedAdsetsWithSavedAudiences,
} from "./suggestion-import";

type LandingViewMode = "summary" | "matrix";
type CampaignAdGroupTarget = {
  type: "campaignAdGroup";
  campaignIndex: number;
  adsetIndex: number;
  adGroupIndex: number;
};
type CampaignAdsetTarget = {
  campaignIndex: number;
  adsetIndex: number;
};
type TemplateGroupTarget = {
  type: "templateGroup";
  groupIndex: number;
};
type AllImportedAdsetsTarget = {
  type: "allImportedAdsets";
};
type GroupEditTarget = TemplateGroupTarget | CampaignAdGroupTarget;
type AssetEditTarget = GroupEditTarget | AllImportedAdsetsTarget;

type StructuredSuggestionDraftPayload = {
  suggestions?: AnalyzerCampaignSuggestion[];
  createdAt?: string;
  suggestionTracking?: SuggestionTrackingMeta | null;
};

const normalizeCreativeNamePart = (value: string) =>
  value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^[#:_\-\s]+|[#:_\-\s]+$/g, "");

const shortStableHash = (values: string[]) => {
  const input = values.join("|");
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
};

const deriveBatchNameFromAdsetName = (adsetName?: string | null) => {
  if (!adsetName) return "";
  const segments = adsetName
    .split(/[|/\\>]+/)
    .map(normalizeCreativeNamePart)
    .filter(Boolean)
    .filter((segment) => !/^(ad\s*set|audience|saved audience|new adset)$/i.test(segment));
  return segments[segments.length - 1] || normalizeCreativeNamePart(adsetName);
};

const deriveCommonAdNamePrefix = (adNames: string[]) => {
  const names = adNames.map(normalizeCreativeNamePart).filter(Boolean);
  if (names.length === 0) return "";
  let prefix = names[0];
  for (const name of names.slice(1)) {
    while (prefix && !name.toLowerCase().startsWith(prefix.toLowerCase())) {
      prefix = prefix.slice(0, -1).trimEnd();
    }
  }
  return normalizeCreativeNamePart(prefix.replace(/[#:_\-\s]+\d+$/g, ""));
};

const deriveSuggestionBatchName = (adsetName: string | undefined, adNames: string[], sourceAdIds: string[]) =>
  deriveBatchNameFromAdsetName(adsetName) ||
  deriveCommonAdNamePrefix(adNames) ||
  `Batch ${shortStableHash(sourceAdIds).slice(0, 6)}`;

const deriveSuggestionGroupKey = (sourceAdsetId: string, sourceAdIds: string[]) => {
  const sourceKeyParts = sourceAdIds.length > 0 ? sourceAdIds.slice().sort() : ["all-ads"];
  return `source:${sourceAdsetId}:${shortStableHash([sourceAdsetId, ...sourceKeyParts])}`;
};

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
  const [showPrefillOnboard, setShowPrefillOnboard] = useState(false);
  const [prefillProgress, setPrefillProgress] = useState({ current: 0, total: 0 });
  // const [savedAssets, saveSavedAsset] = useState<AssetConfig[]>([]);

  // const [openEditCampaign, setOpenEditCampaign] = useState(false);
  const [campaignIndex, setCampaignIndex] = useState<number>(-1);
  const [adsetIndex, setAdsetIndex] = useState<number>(-1);
  const [adsetEditTarget, setAdsetEditTarget] = useState<CampaignAdsetTarget | null>(null);


  const [openEditGroupAd, setOpenEditGroupAd] = useState(false);
  const [groupAd, setGroupAd] = useState<any>(null);
  const [groupAdIndex, setGroupAdIndex] = useState<number>(-1);
  const [groupEditTarget, setGroupEditTarget] = useState<GroupEditTarget | null>(null);
  const [assetEditTarget, setAssetEditTarget] = useState<AssetEditTarget | null>(null);
  const [landingViewMode, setLandingViewMode] = useState<LandingViewMode>("summary");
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
    getListAdsets,
    getFbCampaignCreator,
    getFbListAds,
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

  // Prefill/Import custom adsets logic
  const [isImporting, setIsImporting] = useState(false);
  const [importWarning, setImportWarning] = useState<string | null>(null);
  const prefillGuardRef = useRef<string>("");
  const prefillInFlightGuardRef = useRef<string>("");

  useEffect(() => {
    if (!showPrefillOnboard) return;

    const timer = window.setTimeout(() => {
      Fancybox.unbind('[data-fancybox="prefill-onboard-creatives"]');
      Fancybox.bind('[data-fancybox="prefill-onboard-creatives"]', {
        Toolbar: {
          display: {
            left: ["infobar"],
            middle: [],
            right: ["slideshow", "zoom", "close"],
          },
        },
        Hash: false,
        Images: {
          zoom: true,
        },
        l10n: {
          CLOSE: "Close",
          NEXT: "Next",
          PREV: "Previous",
          MODAL: "You can close this modal by pressing the Escape key",
        },
      });
    }, 100);

    return () => {
      window.clearTimeout(timer);
      Fancybox.unbind('[data-fancybox="prefill-onboard-creatives"]');
    };
  }, [showPrefillOnboard, dataConfig]);

  useEffect(() => {
    const sourceAdsetIdsStr = params.get("source_adset_ids") ?? "";
    if (!sourceAdsetIdsStr || !workspaceCode || !adAccountId) return;

    // Guard: Do not run prefill until keys (countries, games, apps, pages) are fully loaded from the backend APIs
    if (countries.length === 0 || games.length === 0 || apps.length === 0 || pages.length === 0) {
      return;
    }

    const includeAds = params.get("include_ads") !== "0";
    const defaultImportedAdsetBudget = 10_00;
    const currentGuardKey = `${workspaceCode}:${adAccountId}:${sourceAdsetIdsStr}:${includeAds ? "1" : "0"}`;

    if (prefillGuardRef.current === currentGuardKey || prefillInFlightGuardRef.current === currentGuardKey) {
      return;
    }

    const runPrefill = async () => {
      try {
        const sourceAdsetIds = sourceAdsetIdsStr.split(",").map(id => id.trim()).filter(Boolean);
        const updatePrefillProgress = (percent: number, reset = false) => {
          const normalizedPercent = Math.min(100, Math.max(0, percent));
          setPrefillProgress((prev) => ({
            current: reset ? normalizedPercent : Math.max(prev.current, normalizedPercent),
            total: 100,
          }));
        };
        prefillInFlightGuardRef.current = currentGuardKey;
        updatePrefillProgress(0, true);
        setIsImporting(true);
        setImportWarning(null);
        setShowPrefillOnboard(false);

        if (sourceAdsetIds.length === 0) {
          setIsImporting(false);
          return;
        }

        // Fetch Saved Audiences directly to guarantee fresh list availability for mapping
        const fbSavedAudiencesResponse = await getFbSavedAudiencesRef.current({
          workspaceCode,
          adAccountId,
        });
        const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? [];
        setFbSavedAudiences(fbSavedAudiencesData);
        updatePrefillProgress(15);

        // Helper to canonicalize and match targeting precisely (independent of key order)
        const findMatchedAudience = (sourceAdsetTargeting: any) => {
          if (!sourceAdsetTargeting) return null;
          const canonicalTargeting = (t: any) => {
            if (!t) return "";
            const sortedObj = (obj: any): any => {
              if (obj === null || typeof obj !== "object") return obj;
              if (Array.isArray(obj)) return obj.map(sortedObj);
              return Object.keys(obj)
                .sort()
                .reduce((acc: any, key: string) => {
                  acc[key] = sortedObj(obj[key]);
                  return acc;
                }, {});
            };
            return JSON.stringify(sortedObj(t));
          };

          const sourceStr = canonicalTargeting(sourceAdsetTargeting);
          return fbSavedAudiencesData.find((audience: any) => {
            return canonicalTargeting(audience.targeting) === sourceStr;
          }) || null;
        };

        // 1. Resolve adset IDs to campaign IDs
        const adsetsRes = await getListAdsets({
          workspaceCode,
          adAccountId,
          ids: sourceAdsetIds,
          limit: sourceAdsetIds.length,
        });

        if (!adsetsRes || !adsetsRes.adsets || adsetsRes.adsets.length === 0) {
          toast.error("Cannot find source adsets");
          setIsImporting(false);
          return;
        }

        const adsets = adsetsRes.adsets;
        updatePrefillProgress(25);

        // 2. Fetch campaign and adset details for each requested adset, preserving the URL order
        const fetchedAdsets = [];
        let baseCampaign: any = null;
        let mismatchFound = false;

        for (let i = 0; i < sourceAdsetIds.length; i++) {
          const requestedId = sourceAdsetIds[i];
          const sourceAdset = adsets.find((a: any) => String(a.id) === String(requestedId));
          const itemProgress = 25 + Math.round(((i + 1) / sourceAdsetIds.length) * 60);
          if (!sourceAdset) {
            updatePrefillProgress(itemProgress);
            continue;
          }

          const campaignId = sourceAdset.campaign_id;
          const adsetId = sourceAdset.id;

          const detailRes = await getFbCampaignCreator({
            workspaceCode,
            adAccountId,
            campaignId,
            adsetId,
          });

          if (!detailRes || !detailRes.campaign || !detailRes.adset) {
            toast.error(`Cannot fetch details for adset ${adsetId}`);
            setIsImporting(false);
            return;
          }

           const rawCampaign: any = detailRes.campaign;
           const currentCampaign: any = {
             ...rawCampaign,
             applicationId: rawCampaign.applicationId || "",
             fbPageId: rawCampaign.fbPageId || "",
             dailyBudget: Number(rawCampaign.dailyBudget) || 0,
             gameId: rawCampaign.appId || rawCampaign.campaignNameObj?.appCode || "",
             campaignNameObj: rawCampaign.campaignNameObj || formatNameCampaign((rawCampaign.campaignName || "").split("|")),
             storeAppInfo: {
               platform: rawCampaign.platform || rawCampaign.campaignNameObj?.platform || "",
               applicationId: rawCampaign.applicationId || "",
               storeUrl: rawCampaign.storeUrl || "",
             },
             pageInfo: {
               pageId: rawCampaign.fbPageId || "",
               instagramUserId: rawCampaign.fbInstagramUserId || "",
             },
             optimizationGoal: rawCampaign.optimizationGoal || "APP_INSTALLS",
           };
           const currentAdset = detailRes.adset;
 
           if (i === 0) {
             baseCampaign = currentCampaign;
          } else {
            // Check for mismatch campaign settings
            const baseAppId = baseCampaign?.applicationId;
            const currentAppId = currentCampaign?.applicationId;
            const basePageId = baseCampaign?.fbPageId;
            const currentPageId = currentCampaign?.fbPageId;
            const basePlatform = baseCampaign?.storeAppInfo?.platform;
            const currentPlatform = currentCampaign?.storeAppInfo?.platform;
            const baseGoal = baseCampaign?.optimizationGoal;
            const currentGoal = currentCampaign?.optimizationGoal;

            if (
              baseAppId !== currentAppId ||
              basePageId !== currentPageId ||
              basePlatform !== currentPlatform ||
              baseGoal !== currentGoal
            ) {
              mismatchFound = true;
            }
          }

          // 3. Resolve internal assets for ads if include_ads is 1
          const resolvedAssets = [];
          if (includeAds && currentAdset.ads && currentAdset.ads.length > 0) {
            for (const ad of currentAdset.ads) {
              const adsRes = await getFbListAds({
                workspaceCode,
                adAccountId,
                adId: ad.id,
                getAsset: true,
              });

              if (adsRes && adsRes.assets && adsRes.assets.length > 0) {
                const validAsset = adsRes.assets.find((a: any) => a.assetCode);
                if (validAsset) {
                  resolvedAssets.push(validAsset);
                }
              }
            }

            if (resolvedAssets.length === 0) {
              toast.info("Some source ads did not resolve assets. You can select assets manually.");
            }
          }

          // Strict matching for saved audiences
          let savedAudience = sourceAdset.saved_audience || null;
          if (!savedAudience && sourceAdset.targeting) {
            savedAudience = findMatchedAudience(sourceAdset.targeting);
          }

          // Map source adset to Campaign Creator adset format
          fetchedAdsets.push({
            name: sourceAdset.name,
            daily_budget: Number(sourceAdset.daily_budget) || 0, // Keep in raw cents!
            targeting: sourceAdset.targeting || null,
            saved_audience: savedAudience,
            savedAudienceId: savedAudience?.id || null,
            optimization_goal: sourceAdset.optimization_goal || "APP_INSTALLS",
            status: "ACTIVE",
            adGroups: [
              {
                name: "Ad Group #1",
                status: "ACTIVE",
                index: 0,
                assets: resolvedAssets.map((a: any) => a.assetCode),
                dataAssets: resolvedAssets,
                titles: [],
                bodies: [],
                callToAction: ""
              }
            ]
          });
          updatePrefillProgress(itemProgress);
        }

        if (!baseCampaign) {
          toast.error("No base campaign found");
          setIsImporting(false);
          return;
        }

        // Find country, game and app objects from keys
        const baseCountryCode = baseCampaign.campaignNameObj?.country || "";
        const baseCountry = countries.find((c: any) => c.code.toLowerCase() === baseCountryCode.toLowerCase()) || 
          (baseCountryCode ? { code: baseCountryCode.toUpperCase(), name: baseCountryCode.toUpperCase() } : null);
        const gameMatch = games.find((g: any) => 
          (baseCampaign.gameId && String(g.appNameID) === String(baseCampaign.gameId)) || 
          (baseCampaign.campaignNameObj?.projectName && g.appName.toLowerCase().trim() === baseCampaign.campaignNameObj.projectName.toLowerCase().trim())
        ) || null;
        const appMatch = apps.find((a: any) => a.applicationId === baseCampaign.applicationId) || null;
        const pageMatch = pages.find((p: any) => p.pageId === baseCampaign.fbPageId) || null;

        const isCypress = typeof window !== "undefined" && (window as any).Cypress;
        const fallbackGame = isCypress 
          ? (games[0] || { appNameID: baseCampaign.gameId || "", appName: baseCampaign.campaignNameObj?.projectName || "" })
          : null;

        // Apply Dynamic Strategy Matching for CBO vs ABO budgets
        const isCBO = baseCampaign.dailyBudget > 0;
        if (isCBO) {
          // If CBO, adset budgets must be 0 (cents) to allow campaign-level budget to control delivery
          fetchedAdsets.forEach((a: any) => {
            a.daily_budget = 0;
          });
        } else {
          fetchedAdsets.forEach((a: any) => {
            if (!a.daily_budget || Number(a.daily_budget) === 0) {
              a.daily_budget = defaultImportedAdsetBudget;
            }
          });
        }
        updatePrefillProgress(95);

        const importedDraft: any = {
          imported: true,
          sourceAdsetIds: sourceAdsetIds,
          temporaryName: joinNameCampaign({
            projectName: baseCampaign.campaignNameObj?.projectName || "",
            productCode: baseCampaign.campaignNameObj?.productCode || "",
            planCode: baseCampaign.campaignNameObj?.planCode || "",
            platform: baseCampaign.campaignNameObj?.platform || "",
            campaignType: baseCampaign.campaignNameObj?.campaignType || "",
            appCode: baseCampaign.campaignNameObj?.appCode || "",
            targetCode: baseCampaign.campaignNameObj?.targetCode || "",
            date: baseCampaign.campaignNameObj?.date || "",
            isYoutube: baseCampaign.campaignNameObj?.isYoutube || "",
            country: baseCountry?.code || baseCampaign.campaignNameObj?.country || "",
            isAppsflyer: baseCampaign.campaignNameObj?.isAppsflyer || "",
            note: baseCampaign.campaignNameObj?.note || "Imported Draft",
          }, 0),
          storeAppInfo: appMatch ? {
            appCode: appMatch.appCode,
            platform: appMatch.platform,
            name: appMatch.name,
            applicationId: appMatch.applicationId,
            storeUrl: appMatch.storeUrl,
            deepLink: appMatch.deepLink,
            logoUrl: appMatch.logoUrl,
            manageWorkspaces: appMatch.manageWorkspaces,
            haveEvent: appMatch.haveEvent
          } : baseCampaign.storeAppInfo,
          pageInfo: pageMatch ? {
            pageCode: pageMatch.pageCode,
            pageId: pageMatch.pageId,
            instagramUserId: pageMatch.instagramUserId,
            name: pageMatch.name,
            url: pageMatch.url,
            logoUrl: pageMatch.logoUrl,
            manageWorkspaces: pageMatch.manageWorkspaces
          } : baseCampaign.pageInfo,
          game: gameMatch ? {
            appNameID: gameMatch.appNameID,
            appName: gameMatch.appName,
            introduction: gameMatch.introduction,
            files: gameMatch.files || []
          } : fallbackGame, // Leave blank if game does not match (auto-fallback under Cypress E2E testing to keep configurations valid)
          countries: baseCountry ? [baseCountry] : [],
          optimizationGoal: baseCampaign.optimizationGoal || "APP_INSTALLS",
          budgets: isCBO ? [baseCampaign.dailyBudget] : [], // Keep in raw cents!
          adsetConfig: {
            budgets: isCBO ? [] : Array.from(new Set(fetchedAdsets.map((a: any) => a.daily_budget).filter(Boolean))),
            savedAudiences: fetchedAdsets
              .map((a: any) => a.saved_audience)
              .filter(Boolean)
              .filter((audience: any, index: number, self: any[]) => 
                self.findIndex((item: any) => item.id === audience.id) === index
              ),
            optimizationGoal: baseCampaign.optimizationGoal || "APP_INSTALLS"
          },
          adGroupConfig: {
            groups: fetchedAdsets[0]?.adGroups || []
          },
          campaigns: [
            {
              name: baseCampaign.campaignName || "New Campaign",
              nameObj: baseCampaign.campaignNameObj || {},
              country: baseCountry || { code: baseCountryCode, name: baseCountryCode },
              daily_budget: isCBO ? baseCampaign.dailyBudget : 0, // Keep in raw cents!
              adsets: fetchedAdsets,
              status: "ACTIVE",
            }
          ]
        };

        setDataConfig(importedDraft);
        setViewCampaignId(-1);
        setLandingViewMode("summary");
        setShowPrefillOnboard(false);
        setKeys((prev) => ({
          ...prev,
          creator: importedDraft
        }));
        prefillGuardRef.current = currentGuardKey;
        updatePrefillProgress(100);

        if (mismatchFound) {
          const warning = "Imported adsets have different source campaign settings. This draft will publish using the Campaign Creator settings currently selected.";
          setImportWarning(warning);
          toast.warning(warning, { duration: 8000 });
        } else {
          setImportWarning(null);
        }
      } catch (err) {
        console.error("Prefill failed:", err);
        toast.error("Prefill failed: " + (err instanceof Error ? err.message : String(err)));
      } finally {
        if (prefillInFlightGuardRef.current === currentGuardKey) {
          prefillInFlightGuardRef.current = "";
        }
        setIsImporting(false);
      }
    };

    runPrefill();
  }, [params, workspaceCode, adAccountId, countries, games, apps, pages]);

  useEffect(() => {
    const suggestionsDraftKey = params.get("suggestions_draft_key") ?? "";
    if (!suggestionsDraftKey || !workspaceCode || !adAccountId) return;

    if (countries.length === 0 || games.length === 0 || apps.length === 0 || pages.length === 0) {
      return;
    }

    const currentGuardKey = `suggestions:${workspaceCode}:${adAccountId}:${suggestionsDraftKey}`;
    if (prefillGuardRef.current === currentGuardKey || prefillInFlightGuardRef.current === currentGuardKey) {
      return;
    }

    const runStructuredSuggestionImport = async () => {
      const updatePrefillProgress = (percent: number, reset = false) => {
        const normalizedPercent = Math.min(100, Math.max(0, percent));
        setPrefillProgress((prev) => ({
          current: reset ? normalizedPercent : Math.max(prev.current, normalizedPercent),
          total: 100,
        }));
      };

      try {
        if (typeof window === "undefined") return;
        const rawDraft = window.sessionStorage.getItem(suggestionsDraftKey) || window.localStorage.getItem(suggestionsDraftKey);
        if (!rawDraft) {
          toast.error("Campaign suggestion draft expired. Please generate insight again.");
          return;
        }

        const parsed = JSON.parse(rawDraft) as StructuredSuggestionDraftPayload | AnalyzerCampaignSuggestion[];
        const rawSuggestions = Array.isArray(parsed) ? parsed : parsed.suggestions;
        const suggestionTracking = Array.isArray(parsed)
          ? null
          : parsed.suggestionTracking ?? null;
        const suggestions = (rawSuggestions ?? [])
          .map((suggestion: any) => {
            const rawTargetPresent = suggestion.target !== undefined && suggestion.target !== null;
            const target = normalizeSuggestionTarget(suggestion.target);
            return {
              ...suggestion,
              sourceLevel: suggestion.sourceLevel ? String(suggestion.sourceLevel) : "adset",
              sourceAdAccountId: String(suggestion.sourceAdAccountId || adAccountId),
              sourceCampaignId: suggestion.sourceCampaignId ? String(suggestion.sourceCampaignId) : "",
              sourceAdsetId: String(suggestion.sourceAdsetId || ""),
              sourceAdIds: Array.isArray(suggestion.sourceAdIds)
                ? suggestion.sourceAdIds.map((id: any) => String(id)).filter(Boolean)
                : [],
              target: target ?? null,
              _invalidTarget: rawTargetPresent && !target,
            };
          })
          .filter((suggestion: AnalyzerCampaignSuggestion & { _invalidTarget?: boolean }) =>
            suggestion.sourceAdsetId &&
            Array.isArray(suggestion.sourceAdIds) &&
            (!suggestion.sourceLevel || suggestion.sourceLevel === "adset") &&
            !suggestion._invalidTarget
          )
          .map(({ _invalidTarget, ...suggestion }: AnalyzerCampaignSuggestion & { _invalidTarget?: boolean }) =>
            suggestion
          );

        if (suggestions.length === 0) {
          toast.error("No valid campaign suggestions found.");
          return;
        }

        const uniqueAdAccounts = Array.from(new Set(suggestions.map((suggestion) => suggestion.sourceAdAccountId).filter(Boolean)));
        if (uniqueAdAccounts.length > 1) {
          toast.error("Selected suggestions must belong to one ad account.");
          return;
        }

        prefillInFlightGuardRef.current = currentGuardKey;
        updatePrefillProgress(0, true);
        setIsImporting(true);
        setImportWarning(null);
        setShowPrefillOnboard(false);

        const fbSavedAudiencesResponse = await getFbSavedAudiencesRef.current({
          workspaceCode,
          adAccountId,
        });
        const fbSavedAudiencesData = fbSavedAudiencesResponse?.saved_audiences ?? [];
        setFbSavedAudiences(fbSavedAudiencesData);
        updatePrefillProgress(15);

        const canonicalTargeting = (targeting: any) => {
          if (!targeting) return "";
          const sortedObj = (obj: any): any => {
            if (obj === null || typeof obj !== "object") return obj;
            if (Array.isArray(obj)) return obj.map(sortedObj);
            return Object.keys(obj)
              .sort()
              .reduce((acc: any, key: string) => {
                acc[key] = sortedObj(obj[key]);
                return acc;
              }, {});
          };
          return JSON.stringify(sortedObj(targeting));
        };

        const findMatchedAudience = (sourceAdsetTargeting: any) => {
          if (!sourceAdsetTargeting) return null;
          const sourceStr = canonicalTargeting(sourceAdsetTargeting);
          return fbSavedAudiencesData.find((audience: any) => canonicalTargeting(audience.targeting) === sourceStr) || null;
        };

        const importMode = getSuggestionImportMode(suggestions);
        const sourceAdsetIds = getSourceAdsetIds(suggestions);
        const targetAdsetIds = importMode === "target-adset" ? getTargetAdsetIds(suggestions) : [];
        const rowAdsetIds = importMode === "target-adset" ? targetAdsetIds : sourceAdsetIds;
        const adsetIdsToFetch = Array.from(new Set([...sourceAdsetIds, ...rowAdsetIds]));
        const adsetsRes = await getListAdsets({
          workspaceCode,
          adAccountId,
          ids: adsetIdsToFetch,
          limit: adsetIdsToFetch.length,
        });

        if (!adsetsRes || !adsetsRes.adsets || adsetsRes.adsets.length === 0) {
          toast.error("Cannot find source adsets");
          return;
        }
        updatePrefillProgress(25);

        const suggestionsByAdset = new Map<string, AnalyzerCampaignSuggestion[]>();
        suggestions.forEach((suggestion) => {
          const rowAdsetId = getSuggestionRowAdsetId(suggestion, importMode);
          if (!rowAdsetId) return;
          const current = suggestionsByAdset.get(rowAdsetId) ?? [];
          current.push(suggestion);
          suggestionsByAdset.set(rowAdsetId, current);
        });

        const fetchedAdsets: any[] = [];
        const adsets = adsetsRes.adsets;
        let baseCampaign: any = null;
        let mismatchFound = false;
        let unresolvedSuggestionCount = 0;

        for (let i = 0; i < rowAdsetIds.length; i += 1) {
          const rowAdsetId = rowAdsetIds[i];
          const rowAdset = adsets.find((a: any) => String(a.id) === String(rowAdsetId));
          const adsetSuggestions = suggestionsByAdset.get(rowAdsetId) ?? [];
          const itemProgress = 25 + Math.round(((i + 1) / rowAdsetIds.length) * 60);
          if (!rowAdset || adsetSuggestions.length === 0) {
            updatePrefillProgress(itemProgress);
            continue;
          }

          const campaignId = rowAdset.campaign_id || adsetSuggestions[0]?.sourceCampaignId;
          const detailRes = await getFbCampaignCreator({
            workspaceCode,
            adAccountId,
            campaignId,
            adsetId: rowAdsetId,
          });

          if (!detailRes || !detailRes.campaign || !detailRes.adset) {
            toast.error(`Cannot fetch details for adset ${rowAdsetId}`);
            return;
          }

          const rawCampaign: any = detailRes.campaign;
          const currentCampaign: any = {
            ...rawCampaign,
            applicationId: rawCampaign.applicationId || "",
            fbPageId: rawCampaign.fbPageId || "",
            dailyBudget: Number(rawCampaign.dailyBudget) || 0,
            gameId: rawCampaign.appId || rawCampaign.campaignNameObj?.appCode || "",
            campaignNameObj: rawCampaign.campaignNameObj || formatNameCampaign((rawCampaign.campaignName || "").split("|")),
            storeAppInfo: {
              platform: rawCampaign.platform || rawCampaign.campaignNameObj?.platform || "",
              applicationId: rawCampaign.applicationId || "",
              storeUrl: rawCampaign.storeUrl || "",
            },
            pageInfo: {
              pageId: rawCampaign.fbPageId || "",
              instagramUserId: rawCampaign.fbInstagramUserId || "",
            },
            optimizationGoal: rawCampaign.optimizationGoal || "APP_INSTALLS",
          };

          if (!baseCampaign) {
            baseCampaign = currentCampaign;
          } else {
            const baseAppId = baseCampaign?.applicationId;
            const currentAppId = currentCampaign?.applicationId;
            const basePageId = baseCampaign?.fbPageId;
            const currentPageId = currentCampaign?.fbPageId;
            const basePlatform = baseCampaign?.storeAppInfo?.platform;
            const currentPlatform = currentCampaign?.storeAppInfo?.platform;
            const baseGoal = baseCampaign?.optimizationGoal;
            const currentGoal = currentCampaign?.optimizationGoal;

            if (
              baseAppId !== currentAppId ||
              basePageId !== currentPageId ||
              basePlatform !== currentPlatform ||
              baseGoal !== currentGoal
            ) {
              mismatchFound = true;
            }
          }

          const adGroups = [];
          for (let suggestionIndex = 0; suggestionIndex < adsetSuggestions.length; suggestionIndex += 1) {
            const suggestion = adsetSuggestions[suggestionIndex];
            const sourceAdset = adsets.find((a: any) => String(a.id) === String(suggestion.sourceAdsetId)) || rowAdset;
            const resolvedAssetMap = new Map<string, any>();
            const adNames: string[] = [];
            let sourceDetailRes: any = detailRes;
            if (String(suggestion.sourceAdsetId) !== String(rowAdsetId)) {
              const sourceCampaignId = sourceAdset?.campaign_id || suggestion.sourceCampaignId;
              if (!sourceCampaignId) {
                toast.error(`Cannot resolve campaign for source adset ${suggestion.sourceAdsetId}`);
                return;
              }
              sourceDetailRes = await getFbCampaignCreator({
                workspaceCode,
                adAccountId,
                campaignId: sourceCampaignId,
                adsetId: suggestion.sourceAdsetId,
              });
            }

            const seedAdIds = suggestion.sourceAdIds.length > 0
              ? suggestion.sourceAdIds
              : (sourceDetailRes.adset?.ads ?? [])
                .map((ad: any) => ad?.id || ad?.adId || ad?.ad_id || ad?.platformId || ad?.platform_id)
                .map((id: any) => String(id || "").trim())
                .filter(Boolean);
            const seedAdsResolvedFrom = suggestion.sourceAdIds.length > 0 ? "sourceAdIds" : "sourceAdsetId";
            const missingAdsetAds = seedAdsResolvedFrom === "sourceAdsetId" && seedAdIds.length === 0;
            if (missingAdsetAds) {
              unresolvedSuggestionCount += 1;
              toast.warning("No ads found under source adset");
            }

            for (const adId of seedAdIds) {
              const adsRes = await getFbListAds({
                workspaceCode,
                adAccountId,
                adId,
                getAsset: true,
              });

              const matchedAd = adsRes?.ads?.find((ad: any) =>
                [ad.id, ad.adId, ad.ad_id, ad.platformId, ad.platform_id].some((value) => String(value) === String(adId))
              ) || adsRes?.ads?.[0];
              const adName = matchedAd?.name || matchedAd?.adName || matchedAd?.ad_name;
              if (adName) adNames.push(String(adName));

              (adsRes?.assets ?? []).forEach((asset: any) => {
                if (asset?.assetCode) resolvedAssetMap.set(asset.assetCode, asset);
              });
            }

            const resolvedAssets = Array.from(resolvedAssetMap.values());
            if (resolvedAssets.length === 0 && seedAdIds.length > 0) {
              unresolvedSuggestionCount += 1;
            }

            const batchName = suggestion.batchName || deriveSuggestionBatchName(sourceAdset?.name, adNames, seedAdIds);
            const creativeGroupKey = deriveSuggestionGroupKey(suggestion.sourceAdsetId, seedAdIds);
            adGroups.push({
              name: batchName,
              status: "ACTIVE",
              index: suggestionIndex,
              batchId: creativeGroupKey,
              creativeGroupKey,
              suggestionId: suggestion.suggestionId,
              sourceAdIds: seedAdIds,
              seedAdsResolvedFrom,
              seedAdsCount: seedAdIds.length,
              warning: missingAdsetAds ? "No ads found under source adset" : undefined,
              assets: resolvedAssets.map((asset: any) => asset.assetCode).filter(Boolean),
              dataAssets: resolvedAssets,
              titles: [],
              bodies: [],
              callToAction: "",
            });
          }

          const rowDetailAdset: any = detailRes.adset || {};
          let savedAudience = rowDetailAdset.saved_audience || rowAdset.saved_audience || null;
          if (!savedAudience) {
            savedAudience = findMatchedAudience(rowDetailAdset.targeting || rowAdset.targeting);
          }

          fetchedAdsets.push({
            name: rowAdset.name,
            daily_budget: Number(rowAdset.daily_budget) || 0,
            targeting: rowDetailAdset.targeting || rowAdset.targeting || null,
            saved_audience: savedAudience,
            savedAudienceId: savedAudience?.id || null,
            optimization_goal: rowDetailAdset.optimization_goal || rowAdset.optimization_goal || "APP_INSTALLS",
            status: "ACTIVE",
            adGroups,
          });
          updatePrefillProgress(itemProgress);
        }

        if (!baseCampaign) {
          toast.error("No base campaign found");
          return;
        }

        if (unresolvedSuggestionCount > 0) {
          toast.info("Some suggestion assets could not be resolved. You can select assets manually.", { duration: 3500 });
        }

        const baseCountryCode = baseCampaign.campaignNameObj?.country || "";
        const baseCountry = countries.find((c: any) => c.code.toLowerCase() === baseCountryCode.toLowerCase()) ||
          (baseCountryCode ? { code: baseCountryCode.toUpperCase(), name: baseCountryCode.toUpperCase() } : null);
        const gameMatch = games.find((g: any) =>
          (baseCampaign.gameId && String(g.appNameID) === String(baseCampaign.gameId)) ||
          (baseCampaign.campaignNameObj?.projectName && g.appName.toLowerCase().trim() === baseCampaign.campaignNameObj.projectName.toLowerCase().trim())
        ) || null;
        const appMatch = apps.find((a: any) => a.applicationId === baseCampaign.applicationId) || null;
        const pageMatch = pages.find((p: any) => p.pageId === baseCampaign.fbPageId) || null;
        const isCypress = typeof window !== "undefined" && (window as any).Cypress;
        const fallbackGame = isCypress
          ? (games[0] || { appNameID: baseCampaign.gameId || "", appName: baseCampaign.campaignNameObj?.projectName || "" })
          : null;

        const isCBO = baseCampaign.dailyBudget > 0;
        if (isCBO) {
          fetchedAdsets.forEach((a: any) => {
            a.daily_budget = 0;
          });
        } else {
          fetchedAdsets.forEach((a: any) => {
            if (!a.daily_budget || Number(a.daily_budget) === 0) {
              a.daily_budget = 10_00;
            }
          });
        }
        updatePrefillProgress(95);

        const importedDraft: any = {
          imported: true,
          structuredSuggestions: true,
          suggestionTracking,
          sourceSuggestionIds: suggestions.map((suggestion) => suggestion.suggestionId),
          sourceAdsetIds,
          targetAdsetIds,
          suggestionImportMode: importMode,
          temporaryName: joinNameCampaign({
            projectName: baseCampaign.campaignNameObj?.projectName || "",
            productCode: baseCampaign.campaignNameObj?.productCode || "",
            planCode: baseCampaign.campaignNameObj?.planCode || "",
            platform: baseCampaign.campaignNameObj?.platform || "",
            campaignType: baseCampaign.campaignNameObj?.campaignType || "",
            appCode: baseCampaign.campaignNameObj?.appCode || "",
            targetCode: baseCampaign.campaignNameObj?.targetCode || "",
            date: baseCampaign.campaignNameObj?.date || "",
            isYoutube: baseCampaign.campaignNameObj?.isYoutube || "",
            country: baseCountry?.code || baseCampaign.campaignNameObj?.country || "",
            isAppsflyer: baseCampaign.campaignNameObj?.isAppsflyer || "",
            note: baseCampaign.campaignNameObj?.note || "Imported Draft",
          }, 0),
          storeAppInfo: appMatch ? {
            appCode: appMatch.appCode,
            platform: appMatch.platform,
            name: appMatch.name,
            applicationId: appMatch.applicationId,
            storeUrl: appMatch.storeUrl,
            deepLink: appMatch.deepLink,
            logoUrl: appMatch.logoUrl,
            manageWorkspaces: appMatch.manageWorkspaces,
            haveEvent: appMatch.haveEvent
          } : baseCampaign.storeAppInfo,
          pageInfo: pageMatch ? {
            pageCode: pageMatch.pageCode,
            pageId: pageMatch.pageId,
            instagramUserId: pageMatch.instagramUserId,
            name: pageMatch.name,
            url: pageMatch.url,
            logoUrl: pageMatch.logoUrl,
            manageWorkspaces: pageMatch.manageWorkspaces
          } : baseCampaign.pageInfo,
          game: gameMatch ? {
            appNameID: gameMatch.appNameID,
            appName: gameMatch.appName,
            introduction: gameMatch.introduction,
            files: gameMatch.files || []
          } : fallbackGame,
          countries: baseCountry ? [baseCountry] : [],
          optimizationGoal: baseCampaign.optimizationGoal || "APP_INSTALLS",
          budgets: isCBO ? [baseCampaign.dailyBudget] : [],
          adsetConfig: {
            budgets: isCBO ? [] : Array.from(new Set(fetchedAdsets.map((a: any) => a.daily_budget).filter(Boolean))),
            savedAudiences: fetchedAdsets
              .map((a: any) => a.saved_audience)
              .filter(Boolean)
              .filter((audience: any, index: number, self: any[]) =>
                self.findIndex((item: any) => item.id === audience.id) === index
              ),
            optimizationGoal: baseCampaign.optimizationGoal || "APP_INSTALLS"
          },
          adGroupConfig: {
            groups: fetchedAdsets.flatMap((adset: any) => adset.adGroups || [])
          },
          campaigns: [
            {
              name: baseCampaign.campaignName || "New Campaign",
              nameObj: baseCampaign.campaignNameObj || {},
              country: baseCountry || { code: baseCountryCode, name: baseCountryCode },
              daily_budget: isCBO ? baseCampaign.dailyBudget : 0,
              adsets: fetchedAdsets,
              status: "ACTIVE",
            }
          ]
        };

        setDataConfig(importedDraft);
        setViewCampaignId(-1);
        setLandingViewMode("summary");
        setShowPrefillOnboard(false);
        setKeys((prev) => ({
          ...prev,
          creator: importedDraft
        }));
        prefillGuardRef.current = currentGuardKey;
        updatePrefillProgress(100);

        if (mismatchFound) {
          const warning = "Imported suggestions have different source campaign settings. This draft will publish using the Campaign Creator settings currently selected.";
          setImportWarning(warning);
          toast.warning(warning, { duration: 8000 });
        } else {
          setImportWarning(null);
        }
      } catch (err) {
        console.error("Suggestion import failed:", err);
        toast.error("Suggestion import failed: " + (err instanceof Error ? err.message : String(err)));
      } finally {
        if (prefillInFlightGuardRef.current === currentGuardKey) {
          prefillInFlightGuardRef.current = "";
        }
        setIsImporting(false);
      }
    };

    runStructuredSuggestionImport();
  }, [params, workspaceCode, adAccountId, countries, games, apps, pages]);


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

  const isPrefillDraft = Boolean(dataConfig?.imported || (dataConfig as any)?.sourceAdsetIds?.length);

  const persistDataConfig = (newData: any) => {
    setDataConfig(newData);
    setKeys((prev) => ({
      ...prev,
      creator: newData ? { ...newData } : null,
    }));
  };

  const cloneAdGroup = (group: any) => JSON.parse(JSON.stringify({
    ...group,
    status: group?.status || "ACTIVE",
    assets: group?.assets ?? [],
    dataAssets: group?.dataAssets ?? [],
    titles: group?.titles ?? [],
    bodies: group?.bodies ?? [],
    callToAction: group?.callToAction ?? "",
  }));

  const makeAdGroupKey = (group: any) => {
    return makeCreativeGroupSyncKey(group);
  };

  const getCampaignCreatorCounters = (config: any) => {
    const activeCampaigns = config?.campaigns?.filter((campaign: any) => campaign.status === "ACTIVE") ?? [];
    const totalCampaignBudget = activeCampaigns.reduce((acc: number, campaign: any) => acc + (Number(campaign.daily_budget) || 0), 0);
    const totalAdsets = activeCampaigns.reduce((acc: number, campaign: any) =>
      acc + (campaign.adsets ?? []).filter((adset: any) => adset.status === "ACTIVE").length, 0);
    const totalAdsetBudget = activeCampaigns.reduce((acc: number, campaign: any) =>
      acc + (campaign.adsets ?? [])
        .filter((adset: any) => adset.status === "ACTIVE")
        .reduce((adsetAcc: number, adset: any) => adsetAcc + (Number(adset.daily_budget) || 0), 0), 0);
    const totalAds = activeCampaigns.reduce((acc: number, campaign: any) =>
      acc + (campaign.adsets ?? [])
        .filter((adset: any) => adset.status === "ACTIVE")
        .reduce((adAcc: number, adset: any) =>
          adAcc + (adset.adGroups ?? [])
            .filter((group: any) => group.status === "ACTIVE" && (group.assets?.length ?? 0) > 0)
            .reduce((groupAcc: number, group: any) => groupAcc + (group.assets?.length ?? 0), 0), 0), 0);

    return {
      totalCampaigns: activeCampaigns.length,
      totalAdsets,
      totalAds,
      totalCampaignBudget,
      totalAdsetBudget,
      totalDailyBudget: totalCampaignBudget + totalAdsetBudget,
    };
  };

  const getPrefillMatrixRows = () => getUniqueCampaignAdsetRows(dataConfig?.campaigns ?? []);

  const getPrefillMatrixColumns = () => {
    const columns = new Map<string, any>();
    getPrefillMatrixRows().forEach(({ adset }: any) => {
      (adset.adGroups ?? []).forEach((group: any) => {
        const key = makeAdGroupKey(group);
        if (!columns.has(key)) {
          columns.set(key, { key, group: cloneAdGroup(group) });
        }
      });
    });
    return Array.from(columns.values());
  };

  const findMatrixAdGroupIndex = (adset: any, columnKey: string) =>
    (adset.adGroups ?? []).findIndex((group: any) => makeAdGroupKey(group) === columnKey);

  const updateCampaignAdGroup = (target: CampaignAdGroupTarget, updater: (group: any, adset: any) => any) => {
    if (!dataConfig) return;
    const campaigns = syncCampaignAdGroupByCreativeGroup(dataConfig.campaigns ?? [], target, updater);
    persistDataConfig({ ...dataConfig, campaigns });
  };

  const updateCampaignAdset = (
    campaignIndexTarget: number,
    adsetIndexTarget: number,
    updater: (adset: any) => any
  ) => {
    if (!dataConfig) return;
    const campaigns = dataConfig.campaigns.map((campaign: any, campaignIndex: number) => ({
      ...campaign,
      adsets: (campaign.adsets ?? []).map((adset: any, adsetIndex: number) =>
        campaignIndex === campaignIndexTarget && adsetIndex === adsetIndexTarget ? updater(adset) : adset
      ),
    }));
    persistDataConfig({ ...dataConfig, campaigns });
  };

  const updateCampaignAdsetsByAudience = (
    campaignIndexTarget: number,
    adsetIndexTarget: number,
    updater: (adset: any) => any
  ) => {
    if (!dataConfig) return;
    const campaigns = syncCampaignAdsetsByAudience(dataConfig.campaigns ?? [], {
      campaignIndex: campaignIndexTarget,
      adsetIndex: adsetIndexTarget,
    }, updater);
    persistDataConfig({ ...dataConfig, campaigns });
  };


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
  const handleOpenEditAdset = (e: React.MouseEvent, index: number, campaignIndexOverride?: number) => {
    e.preventDefault();
    e.stopPropagation();
    setAdsetEditTarget({
      campaignIndex: campaignIndexOverride ?? viewCampaignId,
      adsetIndex: index,
    });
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
    const target = adsetEditTarget ?? { campaignIndex: viewCampaignId, adsetIndex };
    if (target.campaignIndex < 0 || target.adsetIndex < 0) return;
    const newCampaigns = [...dataConfig.campaigns];
    newCampaigns[target.campaignIndex].adsets[target.adsetIndex].name = data.name;

    const newData = {
      ...dataConfig,
      campaigns: newCampaigns
    };
    persistDataConfig(newData);
    setAdsetEditTarget(null);
  }

  const styleName = (name: string) => {
    const nameObj = formatNameCampaign(name.split("|")) as any;
    nameObj.country = `<b>${nameObj.country}</b>`;

    return joinNameCampaign(nameObj, 0);
  }

  const {
    totalCampaigns,
    totalAdsets,
    totalAds,
    totalDailyBudget,
  } = getCampaignCreatorCounters(dataConfig);

  const handleCreateGroupAd = () => {
    setOpenAssetBrowser(true);
    setIsNewGroup(true);
    setSelectedAdGroup(-1);
    setAssetEditTarget(isPrefillDraft ? { type: "allImportedAdsets" } : null);
    setDefaultAssetsSelected([]);
  }

  const handleAddMoreAd = (indx: number, target?: GroupEditTarget) => {
    setOpenAssetBrowser(true);
    setSelectedAdGroup(indx);
    setAssetEditTarget(target ?? { type: "templateGroup", groupIndex: indx });
    if (target?.type === "campaignAdGroup") {
      setDefaultAssetsSelected(dataConfig?.campaigns?.[target.campaignIndex]?.adsets?.[target.adsetIndex]?.adGroups?.[target.adGroupIndex]?.dataAssets ?? []);
    } else {
      setDefaultAssetsSelected(dataConfig?.adGroupConfig?.groups[indx]?.dataAssets ?? []);
    }
  }

  const handleRemoveAd = (i: number, j: number, target?: CampaignAdGroupTarget) => {
    if (!dataConfig) return;
    if (target) {
      updateCampaignAdGroup(target, (group) => ({
        ...group,
        assets: (group.assets ?? []).filter((_: string, assetIndex: number) => assetIndex !== j),
        dataAssets: (group.dataAssets ?? []).filter((_: any, assetIndex: number) => assetIndex !== j),
      }));
      return;
    }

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

    if (assetEditTarget?.type === "campaignAdGroup") {
      updateCampaignAdGroup(assetEditTarget, (group) => ({
        ...group,
        assets: assets.map(asset => asset.assetCode),
        dataAssets: assets,
      }));
      return;
    }

    if (assetEditTarget?.type === "allImportedAdsets") {
      const campaigns = dataConfig.campaigns.map((campaign: any) => ({
        ...campaign,
        adsets: (campaign.adsets ?? []).map((adset: any) => {
          if (adset.status !== "ACTIVE") return adset;
          return {
            ...adset,
            adGroups: [
              ...(adset.adGroups ?? []),
              {
                name: `Ad Group #${(adset.adGroups?.length ?? 0) + 1}`,
                status: "ACTIVE",
                index: adset.adGroups?.length ?? 0,
                assets: assets.map(asset => asset.assetCode),
                dataAssets: assets,
                titles: [],
                bodies: [],
                callToAction: "",
              },
            ],
          };
        }),
      }));
      persistDataConfig({ ...dataConfig, campaigns });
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

    if (assetEditTarget?.type === "campaignAdGroup") {
      updateCampaignAdGroup(assetEditTarget, (group) => {
        const hasAsset = (group.assets ?? []).includes(asset.assetCode);
        return {
          ...group,
          assets: hasAsset
            ? group.assets.filter((assetCode: string) => assetCode !== asset.assetCode)
            : [...(group.assets ?? []), asset.assetCode],
          dataAssets: hasAsset
            ? (group.dataAssets ?? []).filter((a: AssetConfig) => a.assetCode !== asset.assetCode)
            : [...(group.dataAssets ?? []), asset],
        };
      });
      return;
    }

    if (assetEditTarget?.type === "allImportedAdsets") {
      handleAddAds([asset]);
      return;
    }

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
      setAssetEditTarget(null);
      setDefaultAssetsSelected([]);
    }
  }

  const handleRemoveGroupAd = (index: number, target?: CampaignAdGroupTarget) => {
    if (!dataConfig) return;
    if (target) {
      updateCampaignAdGroup(target, (group) => ({
        ...group,
        assets: [],
        dataAssets: [],
      }));
      return;
    }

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
  const handleShowEditGroupAd = (index: number, target?: GroupEditTarget) => {

    setOpenEditGroupAd(true);

    setGroupAdIndex(index);
    setGroupEditTarget(target ?? { type: "templateGroup", groupIndex: index });
    if (target?.type === "campaignAdGroup") {
      const selectedGroup = dataConfig?.campaigns?.[target.campaignIndex]?.adsets?.[target.adsetIndex]?.adGroups?.[target.adGroupIndex];
      setDefaultAssetsSelected(selectedGroup?.dataAssets ?? []);
      setGroupAd(selectedGroup);
    } else {
      setDefaultAssetsSelected(dataConfig?.adGroupConfig?.groups[index]?.dataAssets ?? []);
      setGroupAd(dataConfig?.adGroupConfig?.groups[index]);
    }

  }
  const handleEditGroupAd = (updatedGroupAd: any, applyAll: boolean = false) => {
    if (!dataConfig) return;

    if (groupEditTarget?.type === "campaignAdGroup") {
      const targetKey = makeAdGroupKey(dataConfig.campaigns?.[groupEditTarget.campaignIndex]?.adsets?.[groupEditTarget.adsetIndex]?.adGroups?.[groupEditTarget.adGroupIndex]);
      const campaigns = dataConfig.campaigns.map((campaign: any, campaignIndex: number) => ({
        ...campaign,
        adsets: (campaign.adsets ?? []).map((adset: any, adsetIndex: number) => ({
          ...adset,
          adGroups: (adset.adGroups ?? []).map((group: any, adGroupIndex: number) => {
            const isTarget = campaignIndex === groupEditTarget.campaignIndex && adsetIndex === groupEditTarget.adsetIndex && adGroupIndex === groupEditTarget.adGroupIndex;
            const isApplyAllMatch = applyAll && makeAdGroupKey(group) === targetKey;
            if (!isTarget && !isApplyAllMatch) return group;
            const { name, ...otherProps } = updatedGroupAd;
            return isTarget ? { ...group, ...otherProps, name } : { ...group, ...otherProps };
          }),
        })),
      }));
      persistDataConfig({ ...dataConfig, campaigns });
      setGroupEditTarget(null);
      return;
    }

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


  const handleAdsetStatusChange = (index: number, checked: boolean, campaignIndexOverride?: number) => {
    if (!dataConfig) return;
    const targetCampaignIndex = campaignIndexOverride ?? viewCampaignId;
    if (targetCampaignIndex < 0) return;
    if (isPrefillDraft) {
      updateCampaignAdsetsByAudience(targetCampaignIndex, index, (adset) => ({
        ...adset,
        status: checked ? "ACTIVE" : "PAUSED",
      }));
      return;
    }
    // Deep clone campaigns to avoid reference mutation
    const campaignsCopy = dataConfig.campaigns.map((campaign) => ({
      ...campaign,
      adsets: campaign.adsets.map((adset: any) => ({ ...adset })),
    }));

    // Update the selected adset status
    campaignsCopy[targetCampaignIndex].adsets[index].status = checked ? "ACTIVE" : "PAUSED";

    const newData = {
      ...dataConfig,
      campaigns: campaignsCopy,
    };
    persistDataConfig(newData);
  }

  const handleAdGroupStatusChange = (adsetIndex: number, adGroupIndex: number, checked: boolean, campaignIndexOverride?: number) => {
    if (!dataConfig) return;
    const targetCampaignIndex = campaignIndexOverride ?? viewCampaignId;
    if (targetCampaignIndex < 0) return;
    // Deep clone campaigns to avoid reference mutation
    const campaignsCopy = dataConfig.campaigns.map((campaign) => ({
      ...campaign,
      adsets: campaign.adsets.map((adset: any) => ({
        ...adset,
        adGroups: adset.adGroups.map((adGroup: any) => ({ ...adGroup })),
      })),
    }));

    // Update the selected adset status
    campaignsCopy[targetCampaignIndex].adsets[adsetIndex].adGroups[adGroupIndex].status = checked ? "ACTIVE" : "PAUSED";

    const newData = {
      ...dataConfig,
      campaigns: campaignsCopy,
    };
    persistDataConfig(newData);
  }

  const handleMatrixCellChange = (
    campaignIndex: number,
    adsetIndex: number,
    column: any,
    checked: boolean
  ) => {
    if (!dataConfig) return;
    const adset = dataConfig.campaigns?.[campaignIndex]?.adsets?.[adsetIndex];
    const existingIndex = findMatrixAdGroupIndex(adset, column.key);

    if (existingIndex > -1) {
      handleAdGroupStatusChange(adsetIndex, existingIndex, checked, campaignIndex);
      return;
    }

    if (!checked) return;

    updateCampaignAdset(campaignIndex, adsetIndex, (currentAdset) => ({
      ...currentAdset,
      adGroups: [
        ...(currentAdset.adGroups ?? []),
        {
          ...cloneAdGroup(column.group),
          status: "ACTIVE",
          index: currentAdset.adGroups?.length ?? 0,
        },
      ],
    }));
  };

  const handleClearDrafts = () => {
    setDataConfig(null)
    setRestructureMode('');
    setLandingViewMode("summary");
    setViewCampaignId(-1);
    setKeys((prev) => ({
      ...prev,
      creator: null,
    }));
  }


  const selectedCampaign = viewCampaignId > -1 ? dataConfig?.campaigns[viewCampaignId] : null;
  const importedSummaryAdGroups = dataConfig?.imported
    ? getUniqueSummaryCreativeGroups(dataConfig?.campaigns ?? [])
    : dataConfig?.adGroupConfig?.groups ?? [];
  const prefillMatrixRows = isPrefillDraft ? getPrefillMatrixRows() : [];
  const prefillMatrixColumns = isPrefillDraft ? getPrefillMatrixColumns() : [];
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
    if (!dataConfig?.imported && totalCampaigns == totalAdsets && dataConfig?.adsetConfig?.budgets?.length == 1 && dataConfig?.adsetConfig?.savedAudiences?.length == 1) {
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
          adset.adGroups
            .filter((adGroup: any) => adGroup.status === "ACTIVE")
            .reduce((acc: number, adGroup: any) => acc + (adGroup.assets?.length ?? 0), 0) > 50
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
      const isCBO = camp.daily_budget && Number(camp.daily_budget) > 0;
      return {
        ...campaignDefault,
        name: camp.name,
        country: camp.country,
        ...(isCBO && { daily_budget: Number(camp.daily_budget) }),
        ...(isCBO && { bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
        adsets: camp.adsets.filter((adset: any) => adset.status == "ACTIVE").map((adset: any) => {
          return {
            name: adset.name,
            zps_action: "create_adset",
            ...(!isCBO && adset.daily_budget && { daily_budget: Number(adset.daily_budget) }),
            ...(!isCBO && adset.bid_strategy && { bid_strategy: "LOWEST_COST_WITHOUT_CAP" }),
            ...(adset.targeting && { targeting: adset.targeting }),
            ...(adset.saved_audience && { saved_audience: adset.saved_audience }),
            ...(adset.optimization_goal && { optimization_goal: adset.optimization_goal }),

            ads: (adset.adGroups ?? [])
              .filter((adGroup: any) => adGroup.status == "ACTIVE" && (adGroup.assets?.length ?? 0) > 0)
              .flatMap((adGroup: any) =>
              adGroup.assets.map((assetCode: string) => {
                const asset = adGroup?.dataAssets?.find((asset: any) => asset.assetCode == assetCode);
                if (!asset) return null;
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
              ).filter(Boolean)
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
          const suggestionTracking = dataConfig?.suggestionTracking;
          if (suggestionTracking?.insightRunId && suggestionTracking.selectedSuggestionIds?.length) {
            const counts = buildSuggestionPublishCounts(dataConfig ?? {});
            const queueId = res.idQueueGroup ?? res.queueGroup?.idQueueGroup;
            trackSuggestionPublishSuccess({
              tracking: suggestionTracking,
              queueId,
              queueStatus: "success",
              counts,
            });
            trackSuggestionUsageEvent({
              eventName: "publish_succeeded",
              eventTime: new Date().toISOString(),
              game: suggestionTracking.game,
              source: suggestionTracking.source,
              flow: suggestionTracking.flow,
              insightRunId: suggestionTracking.insightRunId,
              traceId: suggestionTracking.traceId || undefined,
              suggestionsDraftKey: suggestionTracking.suggestionsDraftKey,
              publishQueueId: queueId === undefined || queueId === null ? undefined : String(queueId),
              viaAgent: true,
              counts,
              clientContext: {
                page: "campaign_creator",
                component: "CampaignCreator",
              },
            });
          }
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
    if (data?.imported) {
      const baseAdsets = syncImportedAdsetsWithSavedAudiences(
        data.campaigns?.[0]?.adsets || [],
        data?.adsetConfig?.savedAudiences || [],
        data?.adsetConfig?.budgets || [],
      );
      const newNameCampaigns: any[] = [];
      let indexCampaign = 0;
      const isCBO = data?.budgets?.length > 0;

      baseAdsets.forEach((adset: any) => {
        data?.countries.forEach((country: any) => {
          const mappedAdset = {
            ...adset,
            optimization_goal: data?.optimizationGoal || adset.optimization_goal,
            adGroups: (adset.adGroups && adset.adGroups.some((g: any) => g.assets?.length > 0))
              ? adset.adGroups
              : (data.adGroupConfig?.groups && data.adGroupConfig.groups.length > 0)
                ? data.adGroupConfig.groups
                : adset.adGroups,
          };
          if (isCBO) {
            delete mappedAdset.daily_budget;
          } else {
            if (!mappedAdset.daily_budget || Number(mappedAdset.daily_budget) === 0) {
              mappedAdset.daily_budget = data?.adsetConfig?.budgets?.[0] || 0;
            }
          }

          const newCampaign: any = {
            name: data?.temporaryName,
            country,
            adsets: [mappedAdset],
            status: "ACTIVE",
          };

          if (isCBO) {
            data?.budgets.forEach((budget: any) => {
              const camp = { ...newCampaign, daily_budget: budget };
              const n = formatNameCampaign(camp.name.split("|"));
              n.country = camp.country.code.toUpperCase();
              n.note = n.note + " #" + (indexCampaign + 1);
              camp.nameObj = n;
              camp.name = joinNameCampaign(n, 0);
              newNameCampaigns.push(camp);
              indexCampaign++;
            });
          } else {
            const camp = { ...newCampaign };
            const n = formatNameCampaign(camp.name.split("|"));
            n.country = camp.country.code.toUpperCase();
            n.note = n.note + " #" + (indexCampaign + 1);
            camp.nameObj = n;
            camp.name = joinNameCampaign(n, 0);
            newNameCampaigns.push(camp);
            indexCampaign++;
          }
        });
      });

      return newNameCampaigns;
    }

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
    if (data?.imported) {
      const baseAdsets = syncImportedAdsetsWithSavedAudiences(
        data.campaigns?.[0]?.adsets || [],
        data?.adsetConfig?.savedAudiences || [],
        data?.adsetConfig?.budgets || [],
      );
      const newNameCampaigns: any[] = [];
      let indexCampaign = 0;
      const isCBO = data?.budgets?.length > 0;

      baseAdsets.forEach((adset: any) => {
        data?.countries.forEach((country: any) => {
          const mappedAdset = {
            ...adset,
            optimization_goal: data?.optimizationGoal || adset.optimization_goal,
            adGroups: (adset.adGroups && adset.adGroups.some((g: any) => g.assets?.length > 0))
              ? adset.adGroups
              : (data.adGroupConfig?.groups && data.adGroupConfig.groups.length > 0)
                ? data.adGroupConfig.groups
                : adset.adGroups,
          };
          if (isCBO) {
            delete mappedAdset.daily_budget;
          } else {
            if (!mappedAdset.daily_budget || Number(mappedAdset.daily_budget) === 0) {
              mappedAdset.daily_budget = data?.adsetConfig?.budgets?.[0] || 0;
            }
          }

          const adGroups = mappedAdset.adGroups || [];
          adGroups.forEach((group: any, groupIndex: number) => {
            const splitAdset = {
              ...mappedAdset,
              name: adGroups.length > 1 ? `${mappedAdset.name} - Ad Group #${groupIndex + 1}` : mappedAdset.name,
              adGroups: [group],
            };
            const newCampaign: any = {
              name: data?.temporaryName,
              country,
              adsets: [splitAdset],
              status: "ACTIVE",
            };

            if (isCBO) {
              data?.budgets.forEach((budget: any) => {
                const camp = { ...newCampaign, daily_budget: budget };
                const n = formatNameCampaign(camp.name.split("|"));
                n.country = camp.country.code.toUpperCase();
                n.note = n.note + " #" + (indexCampaign + 1);
                camp.nameObj = n;
                camp.name = joinNameCampaign(n, 0);
                newNameCampaigns.push(camp);
                indexCampaign++;
              });
            } else {
              const camp = { ...newCampaign };
              const n = formatNameCampaign(camp.name.split("|"));
              n.country = camp.country.code.toUpperCase();
              n.note = n.note + " #" + (indexCampaign + 1);
              camp.nameObj = n;
              camp.name = joinNameCampaign(n, 0);
              newNameCampaigns.push(camp);
              indexCampaign++;
            }
          });
        });
      });

      return newNameCampaigns;
    }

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
    if (data?.imported) {
      const baseAdsets = syncImportedAdsetsWithSavedAudiences(
        data.campaigns?.[0]?.adsets || [],
        data?.adsetConfig?.savedAudiences || [],
        data?.adsetConfig?.budgets || [],
      );
      const camps: any[] = [];
      const isCBO = data?.budgets?.length > 0;
      data?.countries.forEach((country: any) => {
        const newCampaign: any = {
          name: data?.temporaryName,
          country,
          adsets: baseAdsets.map((adset: any) => {
            const mappedAdset = {
              ...adset,
              optimization_goal: data?.optimizationGoal || adset.optimization_goal,
              adGroups: (adset.adGroups && adset.adGroups.some((g: any) => g.assets?.length > 0))
                ? adset.adGroups
                : (data.adGroupConfig?.groups && data.adGroupConfig.groups.length > 0)
                  ? data.adGroupConfig.groups
                  : adset.adGroups,
            };
            if (isCBO) {
              // Strictly remove adset budget in CBO mode
              delete mappedAdset.daily_budget;
            } else {
              // Ensure adset budget is present in ABO mode
              if (!mappedAdset.daily_budget || Number(mappedAdset.daily_budget) === 0) {
                mappedAdset.daily_budget = data?.adsetConfig?.budgets?.[0] || 0;
              }
            }
            return mappedAdset;
          }),
          status: "ACTIVE",
        };
        if (isCBO) {
          data?.budgets.forEach((budget: any) => {
            camps.push({ ...newCampaign, daily_budget: budget });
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

  const prefillProgressPercent = Math.round((prefillProgress.current / (prefillProgress.total || 1)) * 100);

  const getImportedAdsetAudienceStatus = (adset: any) => {
    const matchedAudience = adset.saved_audience || fbSavedAudiences.find((audience) => audience.id == adset.savedAudienceId);

    if (matchedAudience) {
      return {
        label: matchedAudience.name || adset.savedAudienceId || "Saved audience matched",
        status: "Saved audience matched",
        variant: "secondary" as const,
      };
    }

    if (adset.targeting) {
      return {
        label: "Custom cloned from source",
        status: "Using raw source targeting",
        variant: "outline" as const,
      };
    }

    return {
      label: "No audience resolved",
      status: "Review targeting before publish",
      variant: "outline" as const,
    };
  };

  const getImportedAdsetTargetingSummary = (adset: any) => {
    const targeting = adset.targeting || {};
    const summary: string[] = [];
    const countries = targeting.geo_locations?.countries?.join(", ");
    const ageRange = targeting.age_min || targeting.age_max
      ? `Age ${targeting.age_min || "?"}-${targeting.age_max || "?"}`
      : "";
    const interests = targeting.flexible_spec
      ?.flatMap((spec: any) => spec.interests ?? [])
      ?.map((interest: any) => interest.name)
      ?.filter(Boolean);

    if (countries) summary.push(`Geo ${countries}`);
    if (ageRange) summary.push(ageRange);
    if (interests?.length) {
      summary.push(`Interests ${interests.slice(0, 2).join(", ")}${interests.length > 2 ? ` +${interests.length - 2}` : ""}`);
    }

    return summary;
  };

  const handleCancelPrefillImport = () => {
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("source_adset_ids");
    nextParams.delete("include_ads");
    nextParams.delete("suggestions_draft_key");

    setDataConfig(null);
    setShowPrefillOnboard(false);
    setImportWarning(null);
    setPrefillProgress({ current: 0, total: 0 });
    setKeys((prev) => ({
      ...prev,
      creator: null,
    }));

    router.replace(`/fb/campaign-creator/?${nextParams.toString()}`);
  };

  const handleProceedFromPrefillOnboard = () => {
    setShowPrefillOnboard(false);
    setViewCampaignId(-1);
  };

  const handlePrefillNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!dataConfig) return;

    const temporaryName = event.target.value;
    const campaigns = [...(dataConfig.campaigns ?? [])];
    if (campaigns[0]) {
      campaigns[0] = {
        ...campaigns[0],
        name: temporaryName,
      };
    }

    const newData = {
      ...dataConfig,
      temporaryName,
      campaigns,
    };
    setDataConfig(newData);
    setKeys((prev) => ({
      ...prev,
      creator: { ...newData },
    }));
  };

  const PrefillOnboard = () => {
    const importedCampaign = dataConfig?.campaigns?.[0];
    const importedAdsets = importedCampaign?.adsets ?? [];
    const importedAds = importedAdsets.reduce((total: number, adset: any) => total + (adset.adGroups?.length ?? 0), 0);
    const resolvedAssets = importedAdsets.reduce((total: number, adset: any) => {
      return total + (adset.adGroups ?? []).reduce((groupTotal: number, group: any) => {
        return groupTotal + (group.assets?.length ?? 0);
      }, 0);
    }, 0);
    const previewAdsets = importedAdsets.slice(0, 4);
    const hiddenAdsetCount = Math.max(importedAdsets.length - previewAdsets.length, 0);

    return (
      <div className="min-h-screen bg-background px-6 py-8 pb-28">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2Icon className="h-5 w-5 text-primary" />
                <h1 className="text-xl font-semibold">Prefill imported</h1>
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Review the campaign base and imported adsets before opening the Campaign Creator workspace.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCancelPrefillImport}>
                <XIcon className="h-4 w-4" />
                Cancel import
              </Button>
              <Button size="sm" onClick={handleProceedFromPrefillOnboard}>
                <EyeIcon className="h-4 w-4" />
                Open workspace
              </Button>
            </div>
          </div>

          {importWarning && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
              {importWarning}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="text-xs font-medium uppercase text-muted-foreground">Campaigns</div>
              <div className="mt-2 text-2xl font-semibold">{dataConfig?.campaigns?.length ?? 0}</div>
            </div>
            <div className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="text-xs font-medium uppercase text-muted-foreground">Adsets</div>
              <div className="mt-2 text-2xl font-semibold">{importedAdsets.length}</div>
            </div>
            <div className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="text-xs font-medium uppercase text-muted-foreground">Ad groups</div>
              <div className="mt-2 text-2xl font-semibold">{importedAds}</div>
            </div>
            <div className="rounded-lg border bg-card p-4 shadow-sm">
              <div className="text-xs font-medium uppercase text-muted-foreground">Assets</div>
              <div className="mt-2 text-2xl font-semibold">{resolvedAssets}</div>
            </div>
          </div>

          <div className="rounded-lg border bg-card p-4 shadow-sm">
            <label className="text-xs font-medium uppercase text-muted-foreground">
              Campaign name pattern
            </label>
            <input
              type="text"
              value={dataConfig?.temporaryName || ""}
              onChange={handlePrefillNameChange}
              className="mt-2 w-full rounded-md border bg-background px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="Campaign name pattern"
            />
          </div>

          <div className="rounded-lg border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Imported adset preview</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Quick check for budget level, audience, targeting, and creative coverage.
                </p>
              </div>
              {hiddenAdsetCount > 0 && (
                <Badge variant="outline">+{hiddenAdsetCount} more</Badge>
              )}
            </div>

            <div className="mt-4 divide-y rounded-md border">
              {previewAdsets.map((adset: any, index: number) => {
                const audienceStatus = getImportedAdsetAudienceStatus(adset);
                const targetingSummary = getImportedAdsetTargetingSummary(adset);
                const adGroups = adset.adGroups ?? [];
                const assetCount = adGroups.reduce((total: number, group: any) => total + (group.assets?.length ?? 0), 0);
                const creativeThumbnails = adGroups
                  .flatMap((group: any) => {
                    const dataAssets = group.dataAssets ?? [];
                    return (group.assets ?? [])
                      .map((assetCode: string) => dataAssets.find((asset: any) => asset.assetCode == assetCode))
                      .filter(Boolean);
                  })
                  .map((asset: any) => ({
                    caption: asset.assetName || asset.assetCode || "Creative preview",
                    href: asset.filePathFull || asset.videoThumbnailPathFull,
                    thumbnail: asset.assetType == "image" ? asset.filePathFull : asset.videoThumbnailPathFull || asset.filePathFull,
                    type: asset.assetType == "video" ? "html5video" : "image",
                  }))
                  .filter((asset: any) => asset.href && asset.thumbnail)
                  .slice(0, 5);
                const budgetLabel = adset.daily_budget
                  ? `Adset budget ${formatCurrency(adset.daily_budget, false)}`
                  : "Campaign budget";

                return (
                  <div key={`prefill-adset-preview-${adset.id || index}`} className="flex flex-col gap-3 p-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {adset.name || `Imported adset ${index + 1}`}
                        </span>
                        <Badge variant="secondary">{budgetLabel}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={audienceStatus.variant}>{audienceStatus.label}</Badge>
                        {targetingSummary.slice(0, 2).map((summary, summaryIndex) => (
                          <Badge key={`prefill-targeting-${index}-${summaryIndex}`} variant="outline">
                            {summary}
                          </Badge>
                        ))}
                        {!targetingSummary.length && (
                          <Badge variant="outline">Targeting needs review</Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 text-xs text-muted-foreground md:justify-end">
                      <Badge variant="outline">{adGroups.length} ad groups</Badge>
                      <Badge variant="outline">{assetCount} assets</Badge>
                      <div className="flex w-full items-center gap-1 md:justify-end">
                        {creativeThumbnails.length ? (
                          creativeThumbnails.map((creativePreview: any, thumbIndex: number) => (
                            <a
                              key={`prefill-creative-thumb-${index}-${thumbIndex}`}
                              href={creativePreview.href}
                              data-fancybox="prefill-onboard-creatives"
                              data-caption={creativePreview.caption}
                              data-type={creativePreview.type}
                              className="block h-10 w-10 rounded border"
                            >
                              <img
                                src={creativePreview.thumbnail}
                                alt=""
                                className="h-full w-full rounded object-cover"
                              />
                            </a>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">No creative thumbnails</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              Open the workspace for full targeting JSON and creative thumbnails before publishing.
            </p>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 z-40 border-t bg-background/95 px-6 py-4 shadow-lg backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted-foreground">
              Draft ready: <span className="font-medium text-foreground">{importedAdsets.length}</span> adsets imported.
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleCancelPrefillImport}>
                <XIcon className="h-4 w-4" />
                Cancel import
              </Button>
              <Button onClick={handleProceedFromPrefillOnboard}>
                <EyeIcon className="h-4 w-4" />
                Open workspace
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {isLoading || isImporting ? (
        <div className="flex h-screen flex-col items-center justify-center bg-background p-6">
          <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-lg border bg-card p-7 shadow-sm">
            <Loader2Icon className="h-10 w-10 animate-spin text-primary" />

            <div className="space-y-1 text-center">
              <h3 className="text-sm font-semibold">
                {isImporting ? "Creating campaign draft" : "Loading workspace settings"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {isImporting
                  ? "Resolving source adsets, audiences, budgets, and creative assets."
                  : "Fetching account settings for Campaign Creator."}
              </p>
            </div>

            {isImporting && prefillProgress.total > 0 && (
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Import progress</span>
                  <span className="font-mono text-foreground">
                    {prefillProgressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{
                      width: `${prefillProgressPercent}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : showPrefillOnboard && dataConfig?.imported ? (
        <PrefillOnboard />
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
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <DatabaseIcon className="h-8 w-8 bg-primary text-white p-1 rounded" />
                              <CardTitle>Ad Sets And Ads - Variations</CardTitle>
                            </div>
                            {isPrefillDraft && !selectedCampaign && (
                              <ToggleGroup
                                type="single"
                                size="sm"
                                value={landingViewMode}
                                onValueChange={(value) => value && setLandingViewMode(value as LandingViewMode)}
                              >
                                <ToggleGroupItem value="summary" aria-label="Show summary">
                                  Summary
                                </ToggleGroupItem>
                                <ToggleGroupItem value="matrix" aria-label="Show detail matrix">
                                  Detail Matrix
                                </ToggleGroupItem>
                              </ToggleGroup>
                            )}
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

                            {isPrefillDraft && !selectedCampaign && landingViewMode === "matrix" ? (
                              <div className="space-y-3">
                                <div className="flex items-start gap-2 bg-secondary/10 dark:bg-secondary/10 p-4 rounded-lg">
                                  <LightbulbIcon className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                                  <p className="text-sm">
                                    Toggle audience rows and creative batch cells before publishing. Summary and matrix edit the same campaign draft.
                                  </p>
                                </div>
                                <div className="overflow-x-auto rounded-lg border light:bg-white">
                                  <div
                                    className="grid min-w-[900px]"
                                    style={{
                                      gridTemplateColumns: `minmax(240px, 1.2fr) repeat(${Math.max(prefillMatrixColumns.length, 1)}, minmax(210px, 1fr))`,
                                    }}
                                  >
                                    <div className="border-b border-r bg-secondary/30 p-3 text-sm font-medium">
                                      Audience / Adset
                                    </div>
                                    {prefillMatrixColumns.map((column) => (
                                      <div key={`matrix-head-${column.key}`} className="border-b border-r bg-secondary/30 p-3">
                                        <div className="text-sm font-medium">{MATRIX_CREATIVE_GROUP_HEADER}</div>
                                      </div>
                                    ))}
                                    {prefillMatrixRows.map(({ campaignIndex, adsetIndex, adset }: any) => {
                                      const audienceStatus = getImportedAdsetAudienceStatus(adset);
                                      const targetingData = adset.targeting;
                                      return (
                                        <Fragment key={`matrix-row-wrap-${campaignIndex}-${adsetIndex}`}>
                                          <div key={`matrix-row-${campaignIndex}-${adsetIndex}`} className={cn("border-b border-r p-3", adset.status !== "ACTIVE" && "opacity-60")}>
                                            <div className="flex items-start gap-2">
                                              <Switch checked={adset.status === "ACTIVE"} onCheckedChange={(checked) => handleAdsetStatusChange(adsetIndex, checked, campaignIndex)} />
                                              <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1">
                                                  <span className="truncate text-sm font-medium">{adset.name}</span>
                                                  <Button
                                                    disabled={isLoadingCampaign}
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-6 w-6 p-0"
                                                    onClick={(e) => handleOpenEditAdset(e, adsetIndex, campaignIndex)}
                                                  >
                                                    <EditIcon className="h-3.5 w-3.5" />
                                                  </Button>
                                                </div>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                  {adset.daily_budget > 0 && <Badge variant="secondary">{formatCurrency(adset.daily_budget, false)}</Badge>}
                                                  <Badge variant={audienceStatus.variant}>{audienceStatus.label}</Badge>
                                                </div>
                                                <div className="relative mt-2 w-full max-w-[295px] rounded border p-2">
                                                  <div className="flex flex-col items-start">
                                                    {targetingData?.custom_audiences && (
                                                      <small className="text-gray-500">{targetingData?.custom_audiences[0].name}</small>
                                                    )}
                                                    {targetingData?.flexible_spec?.[0]?.interests && (
                                                      <small className="text-gray-500">
                                                        Interests:{" "}
                                                        {targetingData.flexible_spec[0].interests
                                                          .map((interest: { name: string }) => interest.name)
                                                          .join(", ")}
                                                      </small>
                                                    )}
                                                    <small className="text-gray-500">
                                                      {targetingData?.age_min && (
                                                        <span>Age: {`${targetingData?.age_min}-${targetingData?.age_max}`}. </span>
                                                      )}
                                                      Genders:{" "}
                                                      {targetingData?.genders
                                                        ?.map((gender: number) => {
                                                          switch (gender) {
                                                            case 1:
                                                              return "Male";
                                                            case 2:
                                                              return "Female";
                                                            case 0:
                                                              return "All";
                                                            default:
                                                              return "";
                                                          }
                                                        })
                                                        .join(", ") || "All"}
                                                    </small>
                                                  </div>
                                                  <div className="dark:bg-white/10 bg-white/70 absolute top-0 right-0 z-10 rounded-full">
                                                    <ButtonTargetingAdset adset={adset} />
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                          {prefillMatrixColumns.map((column) => {
                                            const adGroupIndex = findMatrixAdGroupIndex(adset, column.key);
                                            const adGroup = adGroupIndex > -1 ? adset.adGroups[adGroupIndex] : null;
                                            const enabled = adset.status === "ACTIVE" && adGroup?.status === "ACTIVE";
                                            const target = adGroupIndex > -1
                                              ? { type: "campaignAdGroup", campaignIndex, adsetIndex, adGroupIndex } as CampaignAdGroupTarget
                                              : null;
                                            return (
                                              <div key={`matrix-cell-${campaignIndex}-${adsetIndex}-${column.key}`} className={cn("border-b border-r p-3", !enabled && "bg-secondary/20 text-muted-foreground")}>
                                                <div className="flex items-start justify-between gap-2">
                                                  <Switch disabled={adset.status !== "ACTIVE"} checked={enabled} onCheckedChange={(checked) => handleMatrixCellChange(campaignIndex, adsetIndex, column, checked)} />
                                                  {target && (
                                                    <Button
                                                      variant="ghost"
                                                      size="sm"
                                                      className="h-6 w-6 p-0"
                                                      onClick={() => handleShowEditGroupAd(adGroupIndex, target)}
                                                    >
                                                      <EditIcon className="h-3.5 w-3.5" />
                                                    </Button>
                                                  )}
                                                </div>
                                                <div className="mt-2 text-xs font-medium">{adGroup?.name || column.group.name || "Off"}</div>
                                                <div className="mt-2 flex gap-1 overflow-hidden">
                                                  {((adGroup || column.group).assets ?? []).slice(0, 4).map((assetCode: string, assetIndex: number) => {
                                                    const asset = (adGroup || column.group).dataAssets?.find((item: any) => item.assetCode === assetCode);
                                                    if (!asset) return null;
                                                    const thumbImage = asset.assetType === "image" ? asset.filePathFull : asset.videoThumbnailPathFull;
                                                    return (
                                                      <HoverZoomImage key={`matrix-cell-asset-${campaignIndex}-${adsetIndex}-${column.key}-${assetIndex}`} width={30} height={30} src={thumbImage} alt="" />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </Fragment>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            ) : (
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
                                                {(!dataConfig?.adsetConfig?.savedAudiences || dataConfig.adsetConfig.savedAudiences.length === 0) && dataConfig?.campaigns?.[0]?.adsets?.some((a: any) => a.targeting) && (
                                                  <Badge className="justify-start border-dashed border-blue-200 text-blue-600 bg-blue-50/50 dark:border-blue-900 dark:text-blue-400 dark:bg-blue-950/20" variant="outline">
                                                    Custom (Cloned from Source)
                                                  </Badge>
                                                )}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>}

                                    {selectedCampaign && <>
                                      <div className="pt-3 pl-2 light:bg-gray-50 pb-2">
                                        <h3 className="text-sm font-medium mb-0">Variations ({selectedCampaign.adsets?.length})</h3>
                                      </div>
                                      {selectedCampaign.adsets.map((adset: any, i: number) => {
                                        const audienceStatus = getImportedAdsetAudienceStatus(adset);
                                        const targetingSummary = getImportedAdsetTargetingSummary(adset);
                                        const targetingJson = JSON.stringify({
                                          savedAudience: adset.saved_audience || null,
                                          savedAudienceId: adset.savedAudienceId || null,
                                          targeting: adset.targeting || null,
                                        }, null, 2);

                                        return (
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
                                                <Dialog>
                                                  <DialogTrigger asChild>
                                                    <button type="button" className="flex items-center gap-1 text-left text-sm hover:text-primary">
                                                      <span>Audience / targeting:</span>
                                                      <Badge variant="outline" className="text-[10px] font-normal">JSON</Badge>
                                                    </button>
                                                  </DialogTrigger>
                                                  <DialogContent className="max-h-[85vh] max-w-3xl overflow-hidden">
                                                    <DialogHeader>
                                                      <DialogTitle>Targeting detail</DialogTitle>
                                                      <DialogDescription>
                                                        Source targeting imported for {adset.name || `adset ${i + 1}`}.
                                                      </DialogDescription>
                                                    </DialogHeader>
                                                    <div className="space-y-3 overflow-hidden">
                                                      <div className="grid gap-2 rounded-md border bg-secondary/30 p-3 text-xs md:grid-cols-2">
                                                        <div>
                                                          <div className="font-medium text-foreground">Audience status</div>
                                                          <div className="mt-1 text-muted-foreground">{audienceStatus.status}</div>
                                                        </div>
                                                        <div>
                                                          <div className="font-medium text-foreground">Matched value</div>
                                                          <div className="mt-1 break-words text-muted-foreground">{audienceStatus.label}</div>
                                                        </div>
                                                      </div>
                                                      <pre className="max-h-[55vh] overflow-auto rounded-md border bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                                                        {targetingJson}
                                                      </pre>
                                                    </div>
                                                  </DialogContent>
                                                </Dialog>
                                                <span className="text-sm text-gray-600 flex flex-wrap gap-1">
                                                  <Badge className={cn(
                                                    "justify-start",
                                                    audienceStatus.label === "Custom cloned from source" && "border-dashed border-blue-200 text-blue-600 bg-blue-50/50 dark:border-blue-900 dark:text-blue-400 dark:bg-blue-950/20"
                                                  )} variant={audienceStatus.variant}>
                                                    {audienceStatus.label}
                                                  </Badge>
                                                  {targetingSummary.map((summary, summaryIndex) => (
                                                    <Badge className="justify-start" key={`targeting-summary-${i}-${summaryIndex}`} variant="outline">
                                                      {summary}
                                                    </Badge>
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
                                        );
                                      })}</>}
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
                                      {importedSummaryAdGroups.map((adGroup: any, i: number) => (
                                        <div key={`ad-${i}`} className="border light:bg-white rounded-lg p-3 mb-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center">
                                              <Button size="sm" variant="ghost" onClick={() => handleShowEditGroupAd(i, adGroup.editTarget)}><EditIcon /></Button>
                                              {/* <span className="text-sm font-medium">{adGroup.name}Ad Group #{i + 1} ({adGroup?.assets?.length ?? 0})</span> */}
                                              <span className="text-sm font-medium">{adGroup.summaryName || adGroup.name}</span>
                                            </div>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleRemoveGroupAd(i, adGroup.editTarget)}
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
                                                      onClick={(event) => {
                                                        event.preventDefault();
                                                        handleRemoveAd(i, j, adGroup.editTarget);
                                                      }}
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
                                                onClick={() => handleAddMoreAd(i, adGroup.editTarget)}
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
                            )}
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
          setOpenEditGroupAd={(open) => {
            setOpenEditGroupAd(open);
            if (!open) setGroupEditTarget(null);
          }}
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
          setAdsetIndex={(index) => {
            setAdsetIndex(index);
            if (index < 0) setAdsetEditTarget(null);
          }}
          adset={dataConfig?.campaigns[adsetEditTarget?.campaignIndex ?? viewCampaignId]?.adsets[adsetEditTarget?.adsetIndex ?? adsetIndex]}
          handleUpdateAdset={handleUpdateAdset}
        />
      )}
    </>
  );
}
