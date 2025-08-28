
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
import { Loader2Icon } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatCurrency, formatNameCampaign } from "@/lib/utils";
import { CountryConfig, GameConfig } from "@/lib/types";

export const CreateQueue = ({
  disableAction,
  isLoadingQueue,
  handleCopyNow,
  nameAction,
  errorMessage,
  openCopyDialog,
  setOpenCopyDialog,
  cloneCampaigns,
  games,
  countries
}: {
  disableAction: boolean;
  isLoadingQueue: boolean;
  handleCopyNow: () => void;
  nameAction: string;
  errorMessage?: string;
  openCopyDialog: boolean;
  setOpenCopyDialog: (val: boolean) => void;
  cloneCampaigns: any[];
  games: GameConfig[],
  countries: CountryConfig[]
}) => {


  const groupApps = cloneCampaigns.map((item: any) => {
    const nameFormatted = formatNameCampaign(item.name.split('|'));
    const appCode = nameFormatted.appCode;
    const appName = games.find((game) => game.appNameID === appCode)?.appName ?? 'Unknown Game';
    const platform = item.storeAppInfo?.platform ?? "Unknown";
    const firstCountry =
      countries?.find((country: any) => country.code === nameFormatted.country.toLocaleUpperCase()) ??
      { name: 'Unknown Country' };
    const country = firstCountry.name;
    const dailyBudget = item.daily_budget ? item.zps_action.includes('no_change') ? 0 : parseFloat(item.daily_budget) : item.adsets.reduce((acc: any, adset: any) => {
      return acc + parseFloat(adset.zps_action.includes('no_change') ? 0 : adset.daily_budget ?? 0);
    }, 0);
    const acc = {
      appCode,
      appName,
      platform,
      country,
      name: item.name,
      totalAdsets: item.adsets.filter((adset: any) => !adset.zps_action.includes('no_change')).length,
      totalAds: item.adsets.reduce((acc: any, adset: any) => {
        return acc + adset.ads.filter((ad: any) => !ad.zps_action.includes('no_change')).length;
      }, 0),
      dailyBudget,
      zps_action: item.zps_action,
    };
    return acc;
  });

  // Group by appName, platform, country and sum totalCampaigns, totalAdsets, totalAds, dailyBudget
  const groupAppsArray = groupApps.reduce((acc: any, item: any) => {
    const appName = item.appName;
    const platform = item.platform;
    const country = item.country;
    const existingApp = acc.find((app: any) => app.appName === appName && app.platform === platform && app.country === country);
    if (existingApp) {
      existingApp.totalCampaigns += item.zps_action.includes('no_change') ? 0 : 1;
      existingApp.totalAdsets += item.totalAdsets;
      existingApp.totalAds += item.totalAds;
      existingApp.budget += item.dailyBudget;
    } else {
      acc.push({
        appName,
        platform,
        country,
        totalCampaigns: item.zps_action.includes('no_change') ? 0 : 1,
        totalAdsets: item.totalAdsets,
        totalAds: item.totalAds,
        budget: item.dailyBudget,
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
  // get all appName
  const appNames = [...new Set(groupAppsArray.map((item: any) => item.appName))];

  const allTotalCampaigns = groupAppsArray.reduce((acc: any, item: any) => {
    return acc + item.totalCampaigns;
  }, 0);
  const allTotalAdsets = groupAppsArray.reduce((acc: any, item: any) => {
    return acc + item.totalAdsets;
  }, 0);
  const allTotalBudget = groupAppsArray.reduce((acc: any, item: any) => {
    return acc + item.budget;
  }, 0);


  return (
    <>
      {errorMessage && <small className="text-red-500">{errorMessage}</small>}
      <Dialog open={openCopyDialog} onOpenChange={setOpenCopyDialog}>
        <DialogTrigger asChild>
          <Button disabled={disableAction} className="light:bg-blue-700 relative group overflow-hidden">
            {nameAction}
            <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-secondary transition-all duration-300 ease-in-out group-hover:w-full"></span>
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
                  <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2 text-green-500">{appName}</span></h3>

                  {/* Column Headers */}
                  <div className="mb-2 grid grid-cols-6 gap-2 px-2 text-sm font-medium text-slate-600">
                    <div>Platform</div>
                    <div>Country</div>
                    {allTotalCampaigns > 0 && <div>Campaigns</div>}
                    {allTotalAdsets > 0 && <div>Adsets</div>}
                    <div>Ads</div>
                    {allTotalBudget > 0 && <div>Budget</div>}
                  </div>

                  <div className="space-y-2">
                    {groupAppsArray.filter((item: any) => item.appName === appName).map((item: any, indx: number) => (
                      <div
                        key={`${index}-${indx}`}
                        className="grid grid-cols-6 items-center gap-2 rounded bg-secondary/50 px-2 py-2 text-sm"
                      >
                        <div>
                          {item.platform}
                        </div>
                        <div>
                          {item.country}
                        </div>
                        {allTotalCampaigns > 0 && <div className="font-medium">{item.totalCampaigns}</div>}
                        {allTotalAdsets > 0 && <div>{item.totalAdsets}</div>}
                        <div>{item.totalAds}</div>
                        {allTotalBudget > 0 && <div>{formatCurrency(item.budget)}</div>}
                      </div>
                    ))}
                  </div>
                </div>
                {index < appNames.length - 1 && <Separator />}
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
    </>
  );
};
