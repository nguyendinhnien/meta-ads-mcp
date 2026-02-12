import { useState, forwardRef, useImperativeHandle, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { cn, formatCurrency, formatDateTime, formatNameCampaign, truncateName } from "@/lib/utils";
import { ActivityConfig, CountryConfig, GameConfig, QueueGroupConfig, UserConfig } from "@/lib/types";
import { ArrowRightIcon, CopyIcon, ExternalLinkIcon, ThumbsDownIcon, ThumbsUpIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfoList } from "./info-list";
import { viewItemChanged, viewDetails } from "../activities/list";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApiActivity } from "@/lib/hooks/use-api-activity";

import { FeaturesConst } from "@/constants/build-config";
import { toast } from "sonner";
import CopyId from "@/components/custom/copy-id";
import { ObjectiveBadge } from "@/components/custom/objective-badge";


export interface InfoModalRef {
  openModal: (open: boolean) => void;
}

interface InfoModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  group: QueueGroupConfig,
  games: GameConfig[];
  countries: CountryConfig[];
  role: string;
  handleAction: (e: React.MouseEvent, group: QueueGroupConfig, action: string) => void;
  isSaving: boolean;
  workspaceCode: string;
  userInfo?: UserConfig
}

export const InfoModal = forwardRef<InfoModalRef, InfoModalProps>(({
  open,
  setOpen,
  group,
  games,
  countries,
  role,
  handleAction,
  isSaving,
  workspaceCode,
  userInfo
}, ref) => {

  // Get history
  const { isLoading, isError, getListActivities, } = useApiActivity();
  const [activities, setActivities] = useState<ActivityConfig[]>([]);

  useEffect(() => {

    const fetchList = async () => {
      const responseData = await getListActivities({
        workspaceCode,
        adAccountId: group.adAccountId,
        page: 1,
        idQueueGroup: group.idQueueGroup,
        limit: 9999,
        orderBy: "created_time",
        orderType: "asc",
        showType: "history"
      });
      const activities = responseData?.activities ?? [];

      setActivities(activities);
    };
    fetchList();

  }, [group]);

  const handleClone = async (e: React.MouseEvent, group: QueueGroupConfig) => {
    e.preventDefault();
    e.stopPropagation();
    let url;
    if (group.creationType == 'manage-campaign') {
      url = `${process.env.NEXT_PUBLIC_BUILD ?? ''}/fb/campaign-manage/?action=create&workspaceCode=${workspaceCode}&adAccountId=${group.adAccountId}&id=${group.idQueueGroup}`;
    } else if (group.creationType == 'creator') {
      url = `${process.env.NEXT_PUBLIC_BUILD ?? ''}/fb/campaign-creator/?workspaceCode=${workspaceCode}&adAccountId=${group.adAccountId}&id=${group.idQueueGroup}`;
    }

    if (url) {
      // open new tab with url
      window.open(url, '_blank');
    } else {
      toast.error("Cannot clone this workflow, please contact support.");
    }

  }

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
    const country = countries.find((country: any) => country.code === nameFormatted.country.toLocaleUpperCase())?.name ?? 'Unknown Country';

    const summaryTa = item?.adsets?.reduce((acc: any, adset: any) => {
      if (adset?.saved_audience?.name) {
        const taName = adset?.saved_audience?.name;
        acc.push(taName);
      }
      return acc;
    }, []);
    // unique summaryTa
    const uniqueSummaryTa = Array.from(new Set(summaryTa)) as string[];
    // sort summaryTa
    uniqueSummaryTa.sort((a, b) => {
      if (a < b) return -1;
      if (a > b) return 1;
      return 0;
    });

    const total_budget_adsets = item?.adsets ? item.adsets.reduce((acc: any, adset: any) => {
      return acc + parseInt(adset.daily_budget ?? 0);
    }, 0) : 0;
    const total_old_budget_adsets = item?.adsets ? item.adsets.reduce((acc: any, adset: any) => {
      return acc + parseInt(adset.old_budget ?? adset.daily_budget);
    }, 0) : 0;

    const acc = {
      appCode: item?.app_id,
      appName,
      platform,
      country,
      id: item?.id,
      name: item?.name,
      current_name: item?.current_name ?? '',
      status: item?.status ?? '',
      current_status: item?.current_status ?? '',
      daily_budget: parseInt(item?.daily_budget ?? 0),
      old_budget: parseInt(item?.old_budget ?? 0),
      totalAdsets: item?.adsets ? item.adsets.filter((adset: any) => !adset.zps_action.includes('no_change')).length : 0,
      totalAds: item?.adsets ? item.adsets.reduce((acc: any, adset: any) => {
        return acc + (adset?.ads ? adset.ads.filter((ad: any) => !ad.zps_action.includes('no_change')).length : 0);
      }, 0) : 0,
      adsets: item?.adsets ? item?.adsets.map((adset: any) => ({
        ...adset,
        daily_budget: parseInt(adset?.daily_budget ?? 0),
        old_budget: parseInt(adset?.old_budget ?? 0),
      })) : [],
      saved_audiences: uniqueSummaryTa,
      zps_action: item?.zps_action,
      optimizationGoal: item?.optimization_goal ?? '',
      total_budget_adsets,
      total_old_budget_adsets,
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


  const totalBudget = groupAppsArray?.reduce((acc: number, item: any) => {

    // check item?.adsets is array have daily_budget
    let totalAdsetBudget = 0;
    if (Array.isArray(item?.adsets) && item?.adsets.length > 0) {
      totalAdsetBudget = item.adsets.reduce((adsetAcc: number, adset: any) => {
        return adsetAcc + (adset?.daily_budget ?? 0);
      }, 0);
    }
    const daily_budget = item.zps_action == "change_status_campaign" ? 0 : item?.daily_budget ?? 0;

    return acc + daily_budget + totalAdsetBudget;
  }, 0);


  const defaultTab = role === "approverL2" ? "level-2" : role === "approverL1" ? "level-1" : "detail";


  const viewActivity = (activity: ActivityConfig) => {
    if (['submit_commands', 'submit_group_queue', 'group_queue_cancelled', 'group_queue_approved', 'group_queue_approved_l1', 'group_queue_approved_l2', 'group_queue_rejected'].includes(activity.actionCode)) {
      return (
        <div>
          Group queue
        </div>
      );
    } else if (['create_campaign'].includes(activity.actionCode)) {
      return (
        <div>
          Campaign created
        </div>
      );
    } else if (['update_campaign'].includes(activity.actionCode)) {
      return (
        <div>
          Campaign updated
        </div>
      );
    } else if (['create_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set created
        </div>
      );
    } else if (['update_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set updated
        </div>
      );
    } else if (['delete_adset'].includes(activity.actionCode)) {
      return (
        <div>
          Ad set deleted
        </div>
      );

    } else if (['create_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad created
        </div>
      );
    } else if (['update_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad updated
        </div>
      );
    } else if (['delete_ad'].includes(activity.actionCode)) {
      return (
        <div>
          Ad deleted
        </div>
      );
    } else {
      return (
        <div>
          {activity.actionCode}
        </div>
      );
    }
  }

  const totalAdsets = groupAppsArray?.reduce((acc: number, item: any) => {
    // check item?.adsets is array have daily_budget
    let totalAdsetCount = 0;
    if (Array.isArray(item?.adsets) && item?.adsets.length > 0) {
      totalAdsetCount = item.adsets.length;
    }
    return acc + totalAdsetCount;
  }, 0);
  const totalTargetAudiences = groupAppsArray?.reduce((acc: number, item: any) => {
    // check item?.adsets is array have daily_budget
    let totalAdsetCount = 0;
    if (Array.isArray(item?.adsets) && item?.adsets.length > 0) {
      totalAdsetCount = item.adsets.reduce((adsetAcc: number, adset: any) => {
        return adsetAcc + (adset?.saved_audience?.name ? 1 : 0);
      }, 0);
    }
    return acc + totalAdsetCount;
  }, 0);

  // Calculate total columns for table dynamically
  const baseCols = 4; // Country, App, Platform, Campaign
  const adsetCol = totalAdsets > 0 ? 1 : 0;
  const taCol = totalTargetAudiences > 0 ? 1 : 0;
  // const budgetCol = totalBudget > 0 ? 1 : 0;
  const budgetCol = 0;
  const totalCols = baseCols + adsetCol + taCol + budgetCol;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-h-8/10  mx-auto w-full sm:max-w-full p-0 md:max-w-9/10 lg:max-w-9/10 xl:max-w-9/10 flex flex-col items-start"
      >
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>Information</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-start gap-2 px-4 overflow-auto w-full">

          <div className="bg-muted/50 flex flex-col gap-2 rounded-xl p-2 shadow-sm w-full">
            <InfoList workspaceCode={workspaceCode} idQueueGroupActive={group.idQueueGroup} countries={countries} group={group} games={games} />
          </div>
          {FeaturesConst.approvalWorkflowDetail && <div className="flex w-full flex-col gap-4 mt-3">
            <Tabs defaultValue={defaultTab}>
              <TabsList>
                <TabsTrigger value="detail">Detail</TabsTrigger>
                <TabsTrigger value="level-1">Level 1</TabsTrigger>
                <TabsTrigger value="level-2">Level 2</TabsTrigger>
                {FeaturesConst.approvalWorkflowHistory && <TabsTrigger value="history">History</TabsTrigger>}
              </TabsList>
              <TabsContent value="detail">
                <div className="p-2X">
                  <div className="rounded-md border">
                    <div className="p-0">
                      <div className="p-4">
                        {/* <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2 text-green-600">Test Truco</span></h3> */}

                        <table className="border-collapse w-full table-auto text-sm">
                          <thead>
                            <tr>
                              <th className="border border-gray-300 text-left w-22 p-2">Country</th>
                              <th className="border border-gray-300 text-left w-22 p-2">App</th>
                              <th className="border border-gray-300 text-left w-22 p-2">Platform</th>
                              <th className="border border-gray-300 text-left p-2">Campaign</th>

                              {totalAdsets > 0 && <th className="border border-gray-300 text-left p-2">Ad set</th>}

                              {totalTargetAudiences > 0 && <th className="border border-gray-300 text-left p-2">TA</th>}
                              {totalBudget > 0 && <th className="border border-gray-300 text-right p-2">Budget</th>}
                            </tr>
                          </thead>
                          {groupAppsArray?.map((item: any, indx: number) => (
                            <tbody key={indx}>
                              <tr>
                                <td className="border border-gray-300 p-2">{item?.country}</td>
                                <td className="border border-gray-300 p-2">{item?.appName}</td>
                                <td className="border border-gray-300 p-2">{showPlatform(item?.platform)}</td>
                                <td className="border border-gray-300 p-2">

                                  {
                                    (item?.current_name && item?.name && item?.name != item?.current_name) ? <div className="flex flex-col items-start justify-start">
                                      {FeaturesConst.campaignAEO &&
                                        <ObjectiveBadge value={item?.optimizationGoal} />
                                      }
                                      <span className="line-through">{truncateName(item.current_name)}</span>
                                      <div className=" flex items-center gap-1 font-semibold"><CopyId id={item?.id} /> {truncateName(item.name)}</div>
                                    </div> : <div className="flex items-center gap-2">{FeaturesConst.campaignAEO &&
                                      <ObjectiveBadge value={item?.optimizationGoal} />
                                    }<CopyId id={item?.id} /> {truncateName(item?.name)} </div>
                                  }
                                  {
                                    (item?.current_status && item?.status && item?.current_status != item?.status) && <div className="flex items-center justify-start">
                                      <span className={cn("font-semibold", { "text-red-500": item.current_status === "PAUSED", "text-green-600": item.current_status === "ACTIVE" })}>{item.current_status}</span>
                                      <span className={cn("px-2")}><ArrowRightIcon size={20} /> </span>
                                      <span className={cn("font-semibold", { "text-red-500": item.status === "PAUSED", "text-green-600": item.status === "ACTIVE" })}>{item.status}</span>
                                    </div>
                                  }
                                  {group?.groupNote && group?.groupNote[item?.id] && <div className="mt-1 text-xs italic text-gray-500">{group?.groupNote[item?.id]}</div>}
                                </td>
                                {totalAdsets > 0 && <td className="border border-gray-300 p-2"></td>}
                                {totalTargetAudiences > 0 && <td className="border border-gray-300 p-2"></td>}
                                {totalBudget > 0 && <td className="border border-gray-300 p-2 text-right">
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && item?.old_budget > 0 && item?.daily_budget != item?.old_budget) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.old_budget, true)}</span>
                                    <span className={cn(item.daily_budget < item.old_budget ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>

                                  </div>}
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && (!item?.old_budget || item?.old_budget == item?.daily_budget)) && <div>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>
                                  </div>}
                                </td>}
                              </tr>
                              {Array.isArray(item?.adsets) && item?.adsets.map((adset: any, adsetIndex: number) => (
                                <tr key={`${indx}-${adsetIndex}`}>
                                  <td className="border-l border-gray-300 p-2" />
                                  <td className="border-gray-300 p-2" />
                                  <td className="border-gray-300 p-2"></td>
                                  <td className="border-gray-300 p-2"></td>
                                  <td className="border border-gray-300 p-2">
                                    <div className="flex items-center flex-nowrap">

                                      {/* {adset.name?.length > 30
                                      ? `${adset.name.slice(0, 14)}...${adset.name.slice(-13)}`
                                      : adset.name} */}
                                      {
                                        (adset?.current_name && adset?.name && adset?.name != adset?.current_name) ? <div className="flex flex-col items-start justify-start">
                                          <span className="line-through">{truncateName(adset.current_name)}</span>
                                          <span className="font-semibold">{truncateName(adset.name)}</span>
                                        </div> : <div className="flex gap-2 items-center"><CopyId id={adset?.id} /> {truncateName(adset?.name)}</div>
                                      }
                                      {/* {adset.zps_action != 'no_change' && <><ArrowRightIcon size={12} className="mx-2" /> {adset.zps_action}</>} */}
                                    </div>
                                    {group?.groupNote && group?.groupNote[adset?.id] && <div className="mt-1 text-xs italic text-gray-500">{group?.groupNote[adset?.id]}</div>}

                                    {
                                      adset?.ads && adset.ads.length > 0 && adset.ads.filter((ad: any) => ad?.zps_action != 'no_change').map((ad: any, adIndex: number) => (
                                        <div key={`${indx}-${adsetIndex}-${adIndex}`} className="flex items-center flex-nowrap text-xs text-gray-500 gap-2">

                                          {
                                            (ad?.current_name && ad?.name && ad?.name != ad?.current_name) ? <div className="flex flex-col items-start justify-start">
                                              <span className="line-through">{truncateName(ad.current_name)}</span>
                                              <span className="font-semibold">{truncateName(ad.name)}</span>
                                            </div> : <div className="flex gap-2 items-center">{truncateName(ad?.name)}</div>
                                          }

                                          {/* <span className="mx-2 flex flex-nowrap items-center"><ArrowRightIcon size={12} className="mr-2" /> {ad.zps_action}</span> */}
                                          {
                                            (ad?.current_status && ad?.status && ad?.current_status != ad?.status) ? <div className="flex items-center justify-start">
                                              <span className={cn("font-semibold", { "text-red-500": ad.current_status === "PAUSED", "text-green-600": ad.current_status === "ACTIVE" })}>{ad.current_status}</span>
                                              <span className={cn("px-2")}><ArrowRightIcon size={20} /> </span>
                                              <span className={cn("font-semibold", { "text-red-500": ad.status === "PAUSED", "text-green-600": ad.status === "ACTIVE" })}>{ad.status}</span>
                                            </div> : ad?.status && <div className="flex gap-2 items-center"><span className={cn("font-semibold", { "text-red-500": ad.status === "PAUSED", "text-green-600": ad.status === "ACTIVE" })}>{ad.status}</span></div>
                                          }
                                        </div>
                                      ))
                                    }

                                    {
                                      (adset?.current_status && adset?.status && adset?.current_status != adset?.status) && <div className="flex items-center justify-start">
                                        <span className={cn("font-semibold", { "text-red-500": adset.current_status === "PAUSED", "text-green-600": adset.current_status === "ACTIVE" })}>{adset.current_status}</span>
                                        <span className={cn("px-2")}><ArrowRightIcon size={20} /> </span>
                                        <span className={cn("font-semibold", { "text-red-500": adset.status === "PAUSED", "text-green-600": adset.status === "ACTIVE" })}>{adset.status}</span>
                                      </div>
                                    }
                                  </td>
                                  {totalTargetAudiences > 0 && <td className="border border-gray-300 p-2">
                                    {/* {adset?.saved_audience?.name?.length > 30
                                      ? `${adset?.saved_audience?.name.slice(0, 14)}...${adset?.saved_audience?.name.slice(-13)}`
                                      : adset?.saved_audience?.name} */}
                                    {truncateName(adset?.saved_audience?.name)}

                                  </td>}
                                  {totalBudget > 0 && <td className="border border-gray-300 p-2 text-right">

                                    {/* {adset.daily_budget > 0 && formatCurrency(adset.daily_budget)} */}


                                    {(adset?.daily_budget > 0 && adset?.old_budget > 0 && adset?.daily_budget != adset?.old_budget) && <div className="flex items-center justify-end">
                                      <span className="pl-2 font-semibold">{formatCurrency(adset.old_budget, true)}</span>
                                      <span className={cn(adset.daily_budget < adset.old_budget ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                      <span className="font-semibold">{formatCurrency(adset.daily_budget, true)}</span>

                                    </div>}
                                    {(adset?.daily_budget > 0 && (!adset?.old_budget || adset?.old_budget == adset?.daily_budget)) && <div>
                                      <span className="font-semibold">{formatCurrency(adset.daily_budget, true)}</span>
                                    </div>}
                                  </td>}
                                </tr>
                              ))}
                            </tbody>
                          ))}
                          <tfoot className="hidden">
                            <tr className="border-t">
                              <th colSpan={totalCols}></th>
                              {totalBudget > 0 && <th className="border border-gray-300 p-2 text-right">{formatCurrency(totalBudget ?? 0)}</th>}
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                      {/* {index < appNames.length - 1 && <Separator />} */}
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="level-1">
                <div className="p-2X">
                  <div className="rounded-md border">
                    <div className="p-0">
                      <div className="p-4">
                        {/* <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2 text-green-600">Test Truco</span></h3> */}

                        <table className="w-full table-auto text-sm border-collapse">
                          <thead>
                            <tr>
                              <th className="border border-gray-300 p-2 text-left w-22">Country</th>
                              <th className="border border-gray-300 p-2 text-left w-22">App</th>
                              <th className="border border-gray-300 text-left w-22 p-2">Platform</th>
                              <th className="border border-gray-300 p-2 text-left">Campaign</th>
                              {totalTargetAudiences > 0 && <th className="border border-gray-300 p-2 text-left">TA</th>}
                              {totalBudget > 0 && <th className="border border-gray-300 p-2 text-right">Budget</th>}
                            </tr>
                          </thead>
                          {groupAppsArray?.map((item: any, indx: number) => (
                            <tbody key={indx}>
                              <tr>
                                <td className="border border-gray-300 p-2">{item?.country}</td>
                                <td className="border border-gray-300 p-2">{item?.appName}</td>
                                <td className="border border-gray-300 p-2">{showPlatform(item?.platform)}</td>
                                <td className="border border-gray-300 p-2">
                                  <div className="flex items-center gap-2">
                                    {FeaturesConst.campaignAEO &&
                                      <ObjectiveBadge value={item?.optimizationGoal} />
                                    }
                                    <CopyId id={item?.id} />
                                    {truncateName(item?.name)}</div>
                                  {
                                    (item?.current_status && item?.status && item?.current_status != item?.status) && <div className="flex items-center justify-start">
                                      <span className={cn("font-semibold", { "text-red-500": item.current_status === "PAUSED", "text-green-600": item.current_status === "ACTIVE" })}>{item.current_status}</span>
                                      <span className={cn("px-2")}><ArrowRightIcon size={20} /> </span>
                                      <span className={cn("font-semibold", { "text-red-500": item.status === "PAUSED", "text-green-600": item.status === "ACTIVE" })}>{item.status}</span>
                                    </div>
                                  }
                                  {group?.groupNote && group?.groupNote[item?.id] && <div className="mt-1 text-xs italic text-gray-500">{group?.groupNote[item?.id]}</div>}
                                </td>
                                {totalTargetAudiences > 0 && <td className="border border-gray-300 p-2">{item.saved_audiences.join(', ')}</td>}
                                {totalBudget > 0 && <td className="border border-gray-300 p-2 text-right">

                                  {/* For campaign budget level */}
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && item?.old_budget > 0 && item?.old_budget != item?.daily_budget) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.old_budget, true)}</span>
                                    <span className={cn(item.daily_budget < item.old_budget ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>
                                  </div>}
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && (!item?.old_budget || item?.old_budget == item?.daily_budget)) && <div>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>
                                  </div>}

                                  {/* For adset budget level */}
                                  {(item?.total_budget_adsets > 0 && item?.total_old_budget_adsets > 0 && item?.total_budget_adsets != item?.total_old_budget_adsets) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.total_old_budget_adsets, true)}</span>
                                    <span className={cn(item.total_budget_adsets < item.total_old_budget_adsets ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}
                                  {(item?.total_budget_adsets > 0 && !item?.total_old_budget_adsets) && <div>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}
                                  {(item?.total_budget_adsets > 0 && item?.total_budget_adsets == item?.total_old_budget_adsets) && <div>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}

                                </td>}
                              </tr>
                            </tbody>
                          ))}
                          {groupAppsArray.length > 1 && <tfoot className="hidden">
                            <tr className="border-t">
                              <th colSpan={totalCols}></th>
                              {totalBudget > 0 && <th className="border border-gray-300 p-2 text-right">{formatCurrency(totalBudget ?? 0)}</th>}
                            </tr>
                          </tfoot>}
                        </table>
                      </div>
                      {/* {index < appNames.length - 1 && <Separator />} */}
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="level-2">
                <div className="p-2X">
                  <div className="rounded-md border">
                    <div className="p-0">
                      <div className="p-4">
                        {/* <h3 className="mb-3 text-base font-semibold"><span className="uppercase ml-2 text-green-600">Test Truco</span></h3> */}

                        <table className="w-full table-auto text-sm border-collapse">
                          <thead>
                            <tr>
                              <th className="border border-gray-300 p-2 text-left w-22">Country</th>
                              <th className="border border-gray-300 p-2 text-left w-22">App</th>
                              <th className="border border-gray-300 p-2 text-left w-22">Platform</th>
                              <th className="border border-gray-300 p-2 text-left">Campaign</th>
                              {totalBudget > 0 && <th className="border border-gray-300 p-2 text-right">Budget</th>}
                            </tr>
                          </thead>
                          {groupAppsArray?.map((item: any, indx: number) => (
                            <tbody key={indx}>
                              <tr>
                                <td className="border border-gray-300 p-2">{item?.country}</td>
                                <td className="border border-gray-300 p-2">{item?.appName}</td>
                                <td className="border border-gray-300 p-2">{showPlatform(item?.platform)}</td>
                                <td className="border border-gray-300 p-2">
                                  <div className="flex items-center gap-2">
                                    {FeaturesConst.campaignAEO &&
                                      <ObjectiveBadge value={item?.optimizationGoal} />
                                    }
                                    <CopyId id={item?.id} />
                                    {truncateName(item?.name)}
                                  </div>

                                  {
                                    (item?.current_status && item?.status && item?.current_status != item?.status) && <div className="flex items-center justify-start">
                                      <span className={cn("font-semibold", { "text-red-500": item.current_status === "PAUSED", "text-green-600": item.current_status === "ACTIVE" })}>{item.current_status}</span>
                                      <span className={cn("px-2")}><ArrowRightIcon size={20} /> </span>
                                      <span className={cn("font-semibold", { "text-red-500": item.status === "PAUSED", "text-green-600": item.status === "ACTIVE" })}>{item.status}</span>
                                    </div>
                                  }
                                  {group?.groupNote && group?.groupNote[item?.id] && <div className="mt-1 text-xs italic text-gray-500">{group?.groupNote[item?.id]}</div>}
                                </td>
                                {totalBudget > 0 && <td className="border border-gray-300 p-2 text-right">

                                  {/* For campaign budget level */}
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && item?.old_budget > 0 && item?.old_budget != item?.daily_budget) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.old_budget, true)}</span>
                                    <span className={cn(item.daily_budget < item.old_budget ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>
                                  </div>}
                                  {(item?.zps_action != "change_status_campaign" && item?.daily_budget > 0 && (!item?.old_budget || item?.old_budget == item?.daily_budget)) && <div>
                                    <span className="font-semibold">{formatCurrency(item.daily_budget, true)}</span>
                                  </div>}

                                  {/* For adset budget level */}
                                  {(item?.total_budget_adsets > 0 && item?.total_old_budget_adsets > 0 && item?.total_budget_adsets != item?.total_old_budget_adsets) && <div className="flex items-center justify-end">
                                    <span className="pl-2 font-semibold">{formatCurrency(item.total_old_budget_adsets, true)}</span>
                                    <span className={cn(item.total_budget_adsets < item.total_old_budget_adsets ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}
                                  {(item?.total_budget_adsets > 0 && !item?.total_old_budget_adsets) && <div>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}
                                  {(item?.total_budget_adsets > 0 && item?.total_budget_adsets == item?.total_old_budget_adsets) && <div>
                                    <span className="font-semibold">{formatCurrency(item.total_budget_adsets, true)}</span>
                                  </div>}

                                </td>}
                              </tr>
                            </tbody>
                          ))}
                          {groupAppsArray.length > 1 && <tfoot className="hidden">
                            <tr className="border-t">
                              <th colSpan={totalCols}></th>
                              {totalBudget > 0 && <th className="border border-gray-300 p-2 text-right">{formatCurrency(totalBudget ?? 0)}</th>}
                            </tr>
                          </tfoot>}
                        </table>
                      </div>
                      {/* {index < appNames.length - 1 && <Separator />} */}
                    </div>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="history">
                <div className="p-2X">
                  <ScrollArea className="max-h-[400px] rounded-md border">
                    <div className="p-0">
                      <div className="p-4">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[50px]"></TableHead>
                              <TableHead className="w-[150px]">Activity</TableHead>
                              <TableHead className="w-[200px]">Activity details</TableHead>
                              <TableHead>Items changed</TableHead>
                              <TableHead className="w-[140px]">Changed by</TableHead>
                              <TableHead className="w-[160px]">Created at</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {isError && (
                              <TableRow>
                                <TableCell colSpan={6} className="p-10 text-center">
                                  Error fetching data
                                </TableCell>
                              </TableRow>
                            )}
                            {isLoading && activities.length == 0 && (
                              <TableRow>
                                <TableCell colSpan={6} className="p-10 text-center">
                                  Loading...
                                </TableCell>
                              </TableRow>
                            )}

                            {!isLoading && activities.length == 0 && (
                              <TableRow>
                                <TableCell colSpan={6} className="p-10 text-center">
                                  No data found
                                </TableCell>
                              </TableRow>
                            )}

                            {activities.map((activity, index) => (
                              <TableRow key={index}>

                                <TableCell >{(activity.idActivity)}</TableCell>
                                <TableCell >{viewActivity(activity)}</TableCell>
                                <TableCell >
                                  {viewDetails(activity)}

                                </TableCell>
                                <TableCell >
                                  {viewItemChanged(workspaceCode, activity)}
                                </TableCell>
                                <TableCell >
                                  {activity.user?.username}
                                </TableCell>
                                <TableCell >
                                  {formatDateTime(activity.createdTime)}
                                </TableCell>
                              </TableRow>
                            ))}

                          </TableBody>
                        </Table>
                      </div>
                      {/* {index < appNames.length - 1 && <Separator />} */}
                    </div>
                  </ScrollArea>
                </div>
              </TabsContent>
            </Tabs>
          </div>}
        </div>
        <DialogFooter className="pb-6 px-6 flex justify-between w-full">
          {FeaturesConst.cloneWorkflow && group.typeQueue == 'booster' && group.creationType == 'creator' && <div className="flex w-full justify-start items-center gap-2">
            <Button disabled={isSaving} variant={"outline"} onClick={(e) => handleClone(e, group)}>Clone this workflow <ExternalLinkIcon /></Button>
          </div>}
          <div className="flex w-full justify-end items-center gap-2">
            {userInfo?.userCode == group?.creatorUser?.userCode && group.statusApprovalWorkflow == 'new' && <><Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, group, 'cancel')}><Trash2Icon /> Cancel</Button></>}
            {["approverL1", "approverL2"].includes(role) && group.statusApprovalWorkflow == 'new' && <>
              <Button disabled={isSaving} variant={"default"} onClick={(e) => handleAction(e, group, 'approve-l1')}><ThumbsUpIcon /> Approve L1</Button>
              <Button disabled={isSaving} variant="destructive" onClick={(e) => handleAction(e, group, 'reject')}><ThumbsDownIcon /></Button>
            </>}
            {role == "approverL2" && group.statusApprovalWorkflow == 'approved-l1' && <>
              <Button disabled={isSaving} variant={"default"} onClick={(e) => handleAction(e, group, 'approve-l2')}><ThumbsUpIcon /> Approve L2</Button>
              <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, group, 'reject')}><ThumbsDownIcon /></Button>
            </>}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

function showPlatform(platform: string) {
  switch (platform) {
    case 'AND':
      return 'Android';
    case 'IOS':
      return 'iOS';
    default:
      return platform.charAt(0).toUpperCase() + platform.slice(1);
  }
}

InfoModal.displayName = 'InfoModal';

