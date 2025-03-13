"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
// import { convertCampaignToFacebookPayload } from "@/lib/utils";
import { TrashIcon, Loader2Icon } from "lucide-react";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { toast } from "sonner";

import { Adset } from "@/components/layout/pages/campaign-manage/adset";
import { CampaignConfig, UserConfig, AssetConfig } from "@/lib/types";
import { ButtonUpdateCampaign } from "./update-campaign";
import { useApiQueue } from "@/lib/hooks/use-api-queue";

import { AppleIcon, GoogleIcon } from "@/components/custom/icons";
import { AssetBrowser } from "./asset-browser";

import {
  formatDateTime,
  formatCurrency,
  formatNumberWithThousandSeparator,
  parseCampaignFacebook,
} from "@/lib/utils";

export const Clone = ({
  campaign,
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
  const { keys } = useKeys();
  // const { isLoading, doCreateQueueFacebook } = useApiCampaign();
  const { isLoading: isLoadingQueue, doCreateQueueFacebook } = useApiQueue();
  const [openCopyDialog, setOpenCopyDialog] = useState(false);
  const [openChangeAccountDialog, setOpenChangeAccountDialog] = useState(false);
  const [tempChangeAccountId, setTempChangeAccountId] = useState(campaign.adAccountId);

  const [animationFadeOutAsset, setAnimationFadeOutAsset] = useState(-1);
  const [indexCampaign, setIndexCampaign] = useState(-1);
  const [indexAdset, setIndexAdset] = useState(-1);

  const [openAssetBrowser, setOpenAssetBrowser] = useState(false);

  const apps = keys?.apps ?? [];
  const pages = keys?.pages ?? [];
  const countries = keys?.countries ?? [];

  const [adAccountIdClone, setAdAccountIdClone] = useState(campaign.adAccountId);
  const handleAccountChange = (accountId: string) => {
    setCloneCampaigns([]);
    setAdAccountIdClone(accountId);
    handleChangeAccount(accountId);
    setOpenChangeAccountDialog(false);
  };

  const handleSelectAccount = (value: string) => {
    setTempChangeAccountId(value);
    if (cloneCampaigns.length === 0) {
      handleAccountChange(value);
    } else {
      setOpenChangeAccountDialog(true);
    }
    const url = new URL(window.location.href);
    url.searchParams.set("adId", value);
    window.history.pushState({}, "", url.toString());
  };
  const handleCancelSelectAccount = () => {
    setOpenChangeAccountDialog(false);
    setTempChangeAccountId(adAccountIdClone);
  };

  const [cloneCampaigns, setCloneCampaigns] = useState<any[]>([]);

  const handleAddCampaign = () => {
    // Campaign
    const indx = cloneCampaigns.length + 1;

    const newCampaign = parseCampaignFacebook(
      fbCampaign,
      {
        nameObj: action == "copy" ? { note: "- Copy " + indx } : {},
        objective: fbCampaign.objective,
        special_ad_categories: fbCampaign.special_ad_categories,
        is_skadnetwork_attribution: fbCampaign.is_skadnetwork_attribution,
        status: "PAUSED",
        zps_action: action == "edit" ? "no_change" : "create", // create, edit, no_change
      },
      fbAdsets,
      fbAds,
      keys.apps,
      keys.countries,
      keys.pages,
    );

    setCloneCampaigns((campaigns) => [...campaigns, newCampaign]);
  };

  const handleRemoveCampaign = () => {
    setCloneCampaigns((campaigns) => campaigns.slice(0, -1));
  };

  const handleCopyNow = async () => {
    // Reformat campaign
    if (1 != 1) {
      /* const campaignsFormatted = cloneCampaigns.map((campaign: any) => {
        const newCampaign = convertCampaignToFacebookPayload(campaign);
        return newCampaign;
      }); */
      console.log("cloneCampaigns", cloneCampaigns);
    } else {
      const res = await doCreateQueueFacebook({
        workspaceCode,
        adAccountId: adAccountIdClone,
        originalAdAccountId: campaign.adAccountId,
        fbCampaign,
        cloneCampaigns,
      });
      if (res.result === "success") {
        toast.success(
          res.stats.total + " queues created successfully, please wait for the process execution",
        );
        setOpenCopyDialog(false);
        setCloneCampaigns([]);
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
  const handleUpdateAdset = (indx: number, indx2: number, adset: any) => {
    setCloneCampaigns((campaigns) => {
      const newCampaigns = [...campaigns];
      const zps_action = action === "edit" ? "update" : "create";
      newCampaigns[indx].adsets[indx2] = { ...adset, zps_action };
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
  const handleCopyAdset = (indx: number, adset: any) => {
    const newCampaigns = [...cloneCampaigns];
    const stt = newCampaigns[indx].adsets ? newCampaigns[indx].adsets.length : 1;

    const newAdset = {
      ...adset,
      name: `${adset.name} - Copy ${stt}`,
      zps_action: "create",
    };
    newCampaigns[indx].adsets.push(newAdset);

    setCloneCampaigns(newCampaigns);
  };
  const handleRemoveAdset = (indx: number, indx2: number) => {
    setAnimationFadeOutAsset(indx2);

    // settimeout 300ms
    setTimeout(() => {
      const newCampaigns = [...cloneCampaigns];
      newCampaigns[indx].adsets.splice(indx2, 1);
      setCloneCampaigns(newCampaigns);
      setAnimationFadeOutAsset(-1);
    }, 500);
  };

  const handleAddAd = (asset: AssetConfig) => {
    const selectCampaign = cloneCampaigns[indexCampaign];
    const selectAdset = selectCampaign.adsets[indexAdset];

    // create temp_creative_id with random number 1000000 99999999
    // const randomId = Math.floor(Math.random() * 99999999) + 1000000;
    const newAd = {
      name: "Ad " + (selectAdset.ads.length + 1),
      creative: {
        asset_code: asset.assetCode,
        thumbnail_url: asset.videoThumbnailPathFull || asset.filePathFull,
      },
      zps_action: "create",
    };
    selectAdset.ads.push(newAd);

    // Clear asset browser
    setOpenAssetBrowser(false);
    setIndexCampaign(-1);
    setIndexAdset(-1);
  };

  const handleOpenBrowser = (indx: number, indx2: number, open: boolean) => {
    setOpenAssetBrowser(open);
    setIndexCampaign(indx);
    setIndexAdset(indx2);
  };
  const handleRemoveAdMain = (indx: number, indx2: number, indx3: number) => {
    const newCampaigns = [...cloneCampaigns];
    newCampaigns[indx].adsets[indx2].ads.splice(indx3, 1);
    setCloneCampaigns(newCampaigns);
  };

  const disableCopy = isLoadingQueue || totalAds == 0;

  /* useEffect(() => {
    console.log("action", action);
    if (action == "edit" && cloneCampaigns.length == 0) {
      handleAddCampaign();
    }
  }, [action]); */

  if (action == "edit" && cloneCampaigns.length == 0) {
    handleAddCampaign();
  }

  const nameAction =
    {
      copy: "Copy now",
      create: "Create now",
      edit: "Update now",
    }[action] || "Copy now";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header Navigation */}
      {/* <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Campaigns</span>
        <span>/</span>
        <span>Clone Campaign</span>
      </div> */}

      {/* Original Campaign Section */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent className="pt-6">
            <h2 className="mb-2 text-lg font-semibold">Original Campaign</h2>
            <div className="light:text-blue-600">{fbCampaign.name}</div>
            <div className="mt-4 flex gap-2">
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

      {/* Clone Configuration */}
      {fbAdsets.length > 0 ? (
        <div className="mt-8 flex items-center gap-4">
          <div className="flex-1">
            <h2 className="mb-2 text-lg font-semibold">Manage Campaigns</h2>
            {/* <p className="text-sm text-gray-500">Configuration</p> */}
          </div>
          {action == "copy" && (
            <div className="flex items-center gap-4">
              <Select value={tempChangeAccountId} onValueChange={handleSelectAccount}>
                <SelectTrigger className="w-[300px]">
                  <SelectValue placeholder="" />
                </SelectTrigger>
                <SelectContent>
                  {userInfo.manageAdAccounts?.map((adAccount) => (
                    <SelectItem key={adAccount.id} value={adAccount.id}>
                      {adAccount.name} ({adAccount.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={handleAddCampaign}
                disabled={isLoading || cloneCampaigns.length > 5}
                className="w-[70px]"
              >
                {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Copy</span>}
              </Button>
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
            <p className="text-sm text-gray-500">No adset found</p>
          </div>
        </div>
      )}

      {/* Clones Section */}
      <div className="space-y-6">
        {/* Clone Cards */}
        {cloneCampaigns.map((camp: any, indx: number) => (
          <Card key={`camp-${indx}`} className="relative mb-4">
            <CardHeader className="light:bg-sky-50 flex flex-row items-center justify-between rounded-t-xl pb-3">
              <div className="flex flex-col">
                <h3 className="font-bold">{camp.name}</h3>
                <small className="flex flex-row gap-2">
                  {camp.storeAppInfo?.platform == "iOS" ? (
                    <AppleIcon size={18} />
                  ) : (
                    <GoogleIcon size={16} />
                  )}{" "}
                  {camp.storeAppInfo?.name}
                </small>
              </div>
              <div className="flex items-center gap-2">
                <ButtonUpdateCampaign
                  indx={indx}
                  countries={countries}
                  apps={apps}
                  pages={pages}
                  campaign={camp}
                  action={action}
                  handleUpdateCampaign={handleUpdateCampaign}
                />

                {action == "copy" && (
                  <Button
                    onClick={handleRemoveCampaign}
                    variant="outline"
                    // className="absolute right-0"
                  >
                    <TrashIcon />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {camp.adsets.map((adset: any, indx2: number) => (
                <Adset
                  key={`adset-${indx}-${indx2}`}
                  adset={adset}
                  fbAudiences={fbAudiences}
                  fbSavedAudiences={fbSavedAudiences}
                  indx={indx}
                  indx2={indx2}
                  handleUpdateAdset={handleUpdateAdset}
                  handleCopyAdset={handleCopyAdset}
                  handleRemoveAdset={handleRemoveAdset}
                  animationFadeOutAsset={animationFadeOutAsset}
                  handleOpenBrowser={handleOpenBrowser}
                  handleRemoveAdMain={handleRemoveAdMain}
                  action={action}
                />
              ))}
            </CardContent>
          </Card>
        ))}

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

            <Dialog open={openCopyDialog} onOpenChange={setOpenCopyDialog}>
              <DialogTrigger asChild>
                <Button disabled={disableCopy} className="light:bg-blue-700">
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
                  <Button disabled={disableCopy} onClick={handleCopyNow}>
                    {isLoadingQueue ? (
                      <Loader2Icon className="h-5 w-5 animate-spin" />
                    ) : (
                      <span>{nameAction}</span>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
      <AssetBrowser
        open={openAssetBrowser}
        setOpen={setOpenAssetBrowser}
        handleAddAd={handleAddAd}
      />
    </div>
  );
};
