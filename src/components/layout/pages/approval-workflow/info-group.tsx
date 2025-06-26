
import { Separator } from "@/components/ui/separator";
import { CountryConfig, GameConfig, QueueGroupConfig } from "@/lib/types";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";

import { GroupQueueStatusConst } from "@/constants/booster-constants";
import { ArrowBigRightIcon, ArrowRightIcon } from "lucide-react";

export const InfoGroup = ({ group, games, countries }: { group: QueueGroupConfig; games?: GameConfig[]; countries?: CountryConfig[] }) => {
  const gamesInGroup = games?.filter((g) => group.groupInformation?.apps?.includes(g.appNameID));

  const countriesInGroup = countries?.filter((c) => group.groupInformation?.countries?.includes(c.code));

  const nameCountries = countriesInGroup?.map((c) => c.name).join(", ") || "Unknown Country";

  const findAction = (action: string) => {
    return GroupQueueStatusConst.find((item) => action.includes(item.value))?.label || action;
  };

  const textApproval = group.approvalData.map((activity: any) => {
    return `${findAction(activity.action)} by ${activity.user.username} at ${formatDateTime(activity.created_time)}`;
  }).join(", ");


  return (
    <div className="grow">
      {textApproval && <div className="text-sm font-semibold text-primary">
        {textApproval}
      </div>}
      {group.groupInformation ? <>
        <div className="flex items-start justify-start gap-8 text-sm">
          <div>
            <div>Game: <span className="font-semibold">{gamesInGroup?.map((g) => g.appName).join(", ")}</span></div>
            <div>Country: <span className="font-semibold">{nameCountries}</span></div>
          </div>
          <div>
            <div>Campaign: <span className="font-semibold">{group.groupInformation?.total_campaigns}</span></div>
            {group.groupInformation?.total_adsets > 0 && <div>Ad set: <span className="font-semibold">{group.groupInformation?.total_adsets}</span></div>}
            {group.groupInformation?.total_ads > 0 && <div>Ad: <span className="font-semibold">{group.groupInformation?.total_ads}</span></div>}
          </div>
          {group.mainAction.includes("create") &&
            <div>
              {group.groupInformation?.total_budget > 0 && <div>Budget: <span className="font-semibold">{formatCurrency(group.groupInformation?.total_budget, false)}</span></div>}
            </div>}
          {group.mainAction.includes("update") &&
            <div>
              {group.groupInformation?.total_budget > 0 && group.groupInformation?.total_old_budget > 0 && <div className="flex items-center">Budget:
                <span className="pl-2 font-semibold">{formatCurrency(group.groupInformation?.total_old_budget, false)}</span>
                <span className={cn(group.groupInformation?.total_old_budget > group.groupInformation?.total_budget ? "text-red-500" : "text-green-500", "px-2")}><ArrowRightIcon size={20} /> </span>
                <span className="font-semibold">{formatCurrency(group.groupInformation?.total_budget, false)}</span>
              </div>}
              {group.groupInformation?.total_budget > 0 && group.groupInformation?.total_old_budget == 0 && <div className="flex items-center">Budget:
                <span className="pl-2font-semibold">{formatCurrency(group.groupInformation?.total_budget, false)}</span>
              </div>}
            </div>}
        </div>
      </> : <div className="flex h-5 items-center gap-2 text-sm">
        {group.totalBudget > 0 && <><div>D.Budget: {formatCurrency(group.totalBudget, false)}</div><Separator orientation="vertical" /></>}
        {group.totalCampaign > 0 && <><div>Campaigns: {group.totalCampaign}</div><Separator orientation="vertical" /></>}
        {group.totalAdset > 0 && <><div>Adset: {group.totalAdset}</div><Separator orientation="vertical" /></>}
        {group.totalAd > 0 && <><div>Ad: {group.totalAd}</div></>}
      </div>}
      {group.rejectedReason && <div className="text-sm text-red-500 mt-2">
        Rejected: {group.rejectedReason}
      </div>}
    </div>
  );
};
