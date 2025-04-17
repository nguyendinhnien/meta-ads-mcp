import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2Icon } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area"
import { platform } from "os";
import { formatCurrency } from "@/lib/utils";
import { GameConfig } from "@/lib/types";

export const CreateQueue = ({
  disableAction,
  isLoadingQueue,
  handleCopyNow,
  nameAction,
  errorMessage,
  openCopyDialog,
  setOpenCopyDialog,
  cloneCampaigns,
  games
}: {
  disableAction: boolean;
  isLoadingQueue: boolean;
  handleCopyNow: () => void;
  nameAction: string;
  errorMessage?: string;
  openCopyDialog: boolean;
  setOpenCopyDialog: (val: boolean) => void;
  cloneCampaigns: any[];
  games: GameConfig[]
}) => {

  const groupApps = cloneCampaigns.map((campaign: any) => {
    const appCode = campaign.nameObj.appCode;
    const appName = games.find((game) => game.appNameID === appCode)?.appName ?? 'Unknown Game';
    const platform = campaign.storeAppInfo?.platform ?? "Unknown";
    const country = campaign.country.name;
    const acc = {
      appCode,
      appName,
      platform,
      country,
      name: campaign.name,
      totalAdsets: campaign.adsets.length,
      totalAds: campaign.adsets.reduce((acc: any, adset: any) => {
        return acc + adset.ads.length;
      }, 0),
      dailyBudget: campaign.daily_budget ? parseFloat(campaign.daily_budget) / 100 : campaign.adsets.reduce((acc: any, adset: any) => {
        return acc + parseFloat(adset.daily_budget ?? 0) / 100;
      }, 0),
      zps_action: campaign.zps_action,
    };
    return acc;
  });
  // Group by appName, platform, country and sum totalCampaigns, totalAdsets, totalAds, dailyBudget
  const groupAppsArray = groupApps.reduce((acc: any, campaign: any) => {
    const appName = campaign.appName;
    const platform = campaign.platform;
    const country = campaign.country;
    const existingApp = acc.find((app: any) => app.appName === appName && app.platform === platform && app.country === country);
    if (existingApp) {
      existingApp.totalCampaigns += 1;
      existingApp.totalAdsets += campaign.totalAdsets;
      existingApp.totalAds += campaign.totalAds;
      existingApp.budget += campaign.dailyBudget;
    } else {
      acc.push({
        appName,
        platform,
        country,
        totalCampaigns: 1,
        totalAdsets: campaign.totalAdsets,
        totalAds: campaign.totalAds,
        budget: campaign.dailyBudget,
      });
    }
    return acc;
  }, []);
  // Sort by appName, platform, country
  groupAppsArray.sort((a: any, b: any) => {
    if (a.appName < b.appName) return -1;
    if (a.appName > b.appName) return 1;
    if (a.platform < b.platform) return -1;
    if (a.platform > b.platform) return 1;
    if (a.country < b.country) return -1;
    if (a.country > b.country) return 1;
    return 0;
  });
  console.log(cloneCampaigns);
  console.log(groupAppsArray);
  // get all appName
  const appNames = [...new Set(groupAppsArray.map((campaign: any) => campaign.appName))];


  const campaignData = [
    {
      appName: "Pusoy",
      items: [
        { name: "Indo", platform: "iOS", totalCampaigns: 50, totalAdsets: 14, totalAds: 1200, budget: 4500 },
        { name: "China", platform: "iOS", totalCampaigns: 30, totalAdsets: 24, totalAds: 850, budget: 3200 },
        { name: "Turkey", platform: "Android", totalCampaigns: 5, totalAdsets: 52, totalAds: 300, budget: 950 },
      ],
    },
    {
      appName: "Tongits",
      platform: "Android",
      items: [
        {
          name: "Philippines",
          platform: "iOS",
          totalCampaigns: 100,
          totalAdsets: "$8,000",
          totalAds: 2500,
          budget: 7800,
        },
        { name: "Vietnam", platform: "iOS", totalCampaigns: 2, totalAdsets: 32, totalAds: 120, budget: 480 },
      ],
    },
  ];

  return (
    <>
      <Dialog open={openCopyDialog} onOpenChange={setOpenCopyDialog}>
        <DialogTrigger asChild>
          <Button disabled={disableAction} className="light:bg-blue-700">
            {nameAction}
          </Button>
        </DialogTrigger>
        <DialogContent className="mx-auto max-h-[100vh] w-[95vw] sm:max-w-[95vw] xl:w-[75vw]">
          <DialogHeader>
            <DialogTitle>Are you absolutely sure?</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[400px] rounded-md border">
            {appNames.map((appName: any, index: number) => (
              <div key={appName} className="p-0">
                <div className="p-4">
                  <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2">{appName}</span></h3>

                  {/* Column Headers */}
                  <div className="mb-2 grid grid-cols-6 gap-2 px-2 text-sm font-medium text-slate-600">
                    <div>Platform</div>
                    <div>Country</div>
                    <div>Campaigns</div>
                    <div>Adsets</div>
                    <div>Ads</div>
                    <div>Budget</div>
                  </div>

                  <div className="space-y-2">
                    {groupAppsArray.filter((item: any) => item.appName === appName).map((item: any, indx: number) => (
                      <div
                        key={`${index}-${indx}`}
                        className="grid grid-cols-6 items-center gap-2 rounded bg-slate-50 px-2 py-2 text-sm"
                      >
                        <div>
                          {item.platform}
                        </div>
                        <div>
                          {item.country}
                        </div>
                        <div className="font-medium">{item.totalCampaigns}</div>
                        <div>{item.totalAdsets}</div>
                        <div>{item.totalAds}</div>
                        <div>{formatCurrency(item.budget)}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {index < campaignData.length - 1 && <Separator />}
              </div>
            ))}
          </ScrollArea>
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
      </Dialog>
      {errorMessage && <small className="text-red-500">{errorMessage}</small>}
    </>
  );
};
