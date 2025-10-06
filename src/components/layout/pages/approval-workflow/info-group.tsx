
import { Separator } from "@/components/ui/separator";
import { CountryConfig, GameConfig, QueueGroupConfig } from "@/lib/types";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import getUnicodeFlagIcon from "country-flag-icons/unicode";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";

import { GroupQueueStatusConst } from "@/constants/booster-constants";
import { ArrowBigRightIcon, ArrowRightIcon } from "lucide-react";

export const InfoGroup = ({ group, games, countries }: { group: QueueGroupConfig; games?: GameConfig[]; countries?: CountryConfig[] }) => {
  const gamesInGroup = games?.filter((g) => group.groupInformation?.apps?.includes(g.appNameID));

  const countriesInGroup = countries?.filter((c) => group.groupInformation?.countries?.includes(c.code));

  const nameCountries = countriesInGroup?.map((c) => getUnicodeFlagIcon(c.code.toUpperCase()) + " " + c.name).join(", ") || "Unknown Country";
  const platform = group.groupInformation?.platform ? (group.groupInformation?.platform == 'AND' ? "Android" : "iOS") : "";

  const findAction = (action: string) => {
    if (action === 'group_queue_approved_l1') {
      return 'Approved L1';
    } else if (action === 'group_queue_approved_l2') {
      return 'Approved L2';
    } else if (action === 'group_queue_approved') {
      return 'Approved';
    } else if (action === 'group_queue_rejected') {
      return 'Rejected';
    }
  };

  const textApproval = group.approvalData.filter((activity: any) => activity.action != 'group_queue_approved_l2').map((activity: any) => {
    return `${findAction(activity.action)} by ${activity.user.username} at ${formatDateTime(activity.created_time)}`;
  }).join("\n");

  return (
    <div className="grow">
      {textApproval && <div className="text-sm font-semibold text-primary whitespace-pre">
        {textApproval}
      </div>}
      {group.groupInformation ? <>
        <div className="flex items-start justify-start gap-4 text-sm">
          <div className="w-[150px] flex flex-col gap-1">
            <div>Game: <span className="font-semibold">{gamesInGroup?.map((g) => g.appName).join(", ")}</span></div>
            {/* <div>Country: <span className="font-semibold">{nameCountries}</span></div> */}
            {/* <div>Platform: <span className="font-semibold">{platform}</span></div> */}
            <div className="flex items-center gap-2">{nameCountries}</div>
            <div className="flex items-center gap-2">
              {platform == "iOS" && <><AppleIcon size={16} /> iOS</>}
              {platform == "Android" && <><GoogleIcon size={16} /> Android</>}
            </div>
          </div>
          <div className="w-[90px]">
            {group.groupInformation?.total_campaigns > 0 && <div>Campaign: <span className="font-semibold">{group.groupInformation?.total_campaigns}</span></div>}
            {group.groupInformation?.total_adsets > 0 && <div>Ad set: <span className="font-semibold">{group.groupInformation?.total_adsets}</span></div>}
            {group.groupInformation?.total_ads > 0 && <div>Ad: <span className="font-semibold">{group.groupInformation?.total_ads}</span></div>}
            {group.groupNote && <><div>{group.groupNote?.content}</div></>}

          </div>
          {/* {group.mainAction.includes("create") &&
            <div>
              {group.groupInformation?.total_budget > 0 && <div>Budget: <span className="font-semibold">{formatCurrency(group.groupInformation?.total_budget, false)}</span></div>}
            </div>} */}
          {(group.groupInformation?.total_budget > 0) &&
            <div>
              {group.groupInformation?.total_budget != group.groupInformation?.total_old_budget && group.groupInformation?.total_budget > 0 && group.groupInformation?.total_old_budget > 0 && <div className="flex items-center">Campaign budget:
                <span className="pl-2 font-semibold">{formatCurrency(group.groupInformation?.total_old_budget, true)}</span>
                <span className={cn(group.groupInformation?.total_budget < group.groupInformation?.total_old_budget ? "text-red-500" : "text-green-600", "px-2")}><ArrowRightIcon size={20} /> </span>
                <span className="font-semibold">{formatCurrency(group.groupInformation?.total_budget, true)}</span>
                <span className="pl-2">(<span className={cn(group.groupInformation?.total_budget < group.groupInformation?.total_old_budget ? "text-red-500" : "text-green-600")}>{group.groupInformation?.total_budget > group.groupInformation?.total_old_budget ? '+' : ''}{formatCurrency(group.groupInformation?.total_budget - group.groupInformation?.total_old_budget, true)}</span>)</span>
              </div>}
              {(
                group.groupInformation?.total_budget > 0 && group.groupInformation?.total_old_budget == 0
                || group.groupInformation?.total_budget == group.groupInformation?.total_old_budget

              ) && <div className="flex items-center">Campaign budget:
                  <span className="pl-2 font-semibold">{formatCurrency(group.groupInformation?.total_budget, true)}</span>
                </div>}
            </div>}
        </div>
      </> : <div className="flex h-5 items-center gap-2 text-sm">
        {group.totalBudget > 0 && <><div>Campaign budget: {formatCurrency(group.totalBudget, true)}</div><Separator orientation="vertical" /></>}
        {group.totalCampaign > 0 && <><div>Campaigns: {group.totalCampaign}</div><Separator orientation="vertical" /></>}
        {group.totalAdset > 0 && <><div>Adset: {group.totalAdset}</div><Separator orientation="vertical" /></>}
        {group.totalAd > 0 && <><div>Ad: {group.totalAd}</div></>}
        {group.groupNote && <><div>{group.groupNote?.content}</div></>}
      </div>}
      {group.rejectedReason && <div className="text-sm text-red-500 mt-2">
        Rejected: {group.rejectedReason}
      </div>}
    </div>
  );
};
