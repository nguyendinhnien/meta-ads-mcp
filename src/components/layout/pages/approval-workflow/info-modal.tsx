import { useState, forwardRef, useImperativeHandle } from "react";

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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandDialog,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, formatCurrency, formatNameCampaign } from "@/lib/utils";
import { AppConfig, CountryConfig, GameConfig, PageConfig, QueueGroupConfig } from "@/lib/types";
import { ArrowRightIcon, ChevronsUpDownIcon, PlusCircleIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { InfoList } from "./info-list";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area";


export interface InfoModalRef {
  openModal: (open: boolean) => void;
}

interface InfoModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  group: QueueGroupConfig,
  games: GameConfig[];
}

export const InfoModal = forwardRef<InfoModalRef, InfoModalProps>(({
  open,
  setOpen,
  group,
  games
}, ref) => {

  // Expose the openModal method to parent components
  useImperativeHandle(ref, () => ({
    openModal: () => {
      setOpen(true);
    }
  }));

  const groupApps = group.groupInformation?.campaigns?.map((item: any) => {
    const nameFormatted = formatNameCampaign(item?.name.split('|'));
    const platform = nameFormatted.platform ?? "Unknown";
    const appName = games.find((game) => game.appNameID === item?.app_id)?.appName ?? 'Unknown Game';
    const country = item?.country;

    const acc = {
      appCode: item?.app_id,
      appName,
      platform,
      country,
      name: item?.name,
      daily_budget: item?.daily_budget ?? 0,
      old_budget: item?.old_budget ?? 0,
      totalAdsets: item?.adsets.filter((adset: any) => !adset.zps_action.includes('no_change')).length,
      totalAds: item?.adsets.reduce((acc: any, adset: any) => {
        return acc + adset?.ads?.filter((ad: any) => !ad.zps_action.includes('no_change')).length;
      }, 0),
      adsets: item?.adsets,
      zps_action: item?.zps_action,
    };
    return acc;
  });

  const groupAppsArray = groupApps?.sort((a: any, b: any) => {
    if (a.appName < b.appName) return -1;
    if (a.appName > b.appName) return 1;
    if (a.platform < b.platform) return -1;
    if (a.platform > b.platform) return 1;
    if (a.country < b.country) return -1;
    if (a.country > b.country) return 1;
    return 0;
  });

  /* const groupApps = cloneCampaigns.map((item: any) => {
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
    }); */

  console.log("groupAppsArray", groupAppsArray);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="  mx-auto w-full sm:max-w-full p-0 md:max-w-9/10 lg:max-w-9/10 xl:max-w-9/10 flex flex-col items-start"
      >
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>Information</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-start gap-2 px-4 overflow-auto w-full">
          <InfoList group={group} games={games} />
          <div className="flex w-full flex-col gap-4">
            <Tabs defaultValue="detail">
              <TabsList>
                <TabsTrigger value="detail">Detail</TabsTrigger>
                <TabsTrigger value="level-1">Level 1</TabsTrigger>
                <TabsTrigger value="level-2">Level 2</TabsTrigger>
              </TabsList>
              <TabsContent value="detail">
                <div className="p-2">
                  <ScrollArea className="max-h-[400px] rounded-md border">
                    <div className="p-0">
                      <div className="p-4">
                        {/* <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2 text-green-500">Test Truco</span></h3> */}

                        <table className="w-full table-auto text-sm border-separate border-spacing-1">
                          <thead>
                            <tr>
                              <th className="text-left">Country</th>
                              <th className="text-left">App</th>
                              <th className="text-left">Campaign</th>
                              <th className="text-left">Ad set</th>
                              <th className="text-left">TA</th>
                              <th className="text-right">Budget</th>
                            </tr>
                          </thead>
                          {groupAppsArray?.map((item: any, indx: number) => (
                            <tbody key={indx}>
                              <tr>
                                <td>{item?.country}</td>
                                <td>{item?.appName}</td>
                                <td>
                                  {item?.name?.length > 30
                                    ? `${item.name.slice(0, 14)}...${item.name.slice(-13)}`
                                    : item?.name}
                                </td>
                                <td></td>
                                <td></td>
                                <td className="text-right">

                                  {(item?.daily_budget > 0 && item?.old_budget > 0) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.old_budget, false)}</span>
                                    <span className={cn(item.daily_budget > item.daily_budget ? "text-red-500" : "text-green-500", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, false)}</span>

                                  </div>}
                                  {(item?.daily_budget > 0 && !item?.old_budget) && <div>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, false)}</span>
                                  </div>}

                                </td>
                              </tr>
                              {Array.isArray(item?.adsets) && item?.adsets.map((adset: any, adsetIndex: number) => (
                                <tr key={`${indx}-${adsetIndex}`}>
                                  <td />
                                  <td />
                                  <td>

                                  </td>
                                  <td>
                                    {adset.name?.length > 30
                                      ? `${adset.name.slice(0, 14)}...${adset.name.slice(-13)}`
                                      : adset.name}
                                  </td>
                                  <td>
                                    {adset?.saved_audience?.name?.length > 30
                                      ? `${adset?.saved_audience?.name.slice(0, 14)}...${adset?.saved_audience?.name.slice(-13)}`
                                      : adset?.saved_audience?.name}</td>
                                  <td className="text-right">{adset.daily_budget > 0 && formatCurrency(adset.daily_budget)}</td>
                                </tr>
                              ))}
                            </tbody>
                          ))}
                          <tfoot>
                            <tr className="border-t">
                              <th></th>
                              <th></th>
                              <th></th>
                              <th></th>
                              <th></th>
                              <th className="text-right">{formatCurrency(group.totalBudget ?? 0)}</th>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                      {/* {index < appNames.length - 1 && <Separator />} */}
                    </div>
                  </ScrollArea>
                </div>
              </TabsContent>
              <TabsContent value="level-1">

                <div className="p-2 border rounded">Level 1</div>
              </TabsContent>
              <TabsContent value="level-2">
                <div className="p-2 border rounded">Level 2</div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
        <DialogFooter>


        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

InfoModal.displayName = 'InfoModal';

