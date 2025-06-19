
import { Separator } from "@/components/ui/separator";
import { GameConfig, QueueGroupConfig } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export const InfoGroup = ({ group, games }: { group: QueueGroupConfig; games?: GameConfig[] }) => {
  console.log("InfoGroup", group);
  const game = games?.find((g) => g.appNameID === group.groupInformation?.app_id);
  return (
    <div className="grow">
      <div>
        Approved by hoangnm9, L1 by quangdn3
      </div>
      <div className="flex items-start justify-start gap-8 text-sm">
        <div>
          <div>Game: {game?.appName}</div>
          <div>Country: {group.groupInformation?.countries.join(", ")}</div>
        </div>
        <div>
          <div>Campaign: {group.groupInformation?.total_campaigns}</div>
          <div>Ad set: {group.groupInformation?.total_adsets}</div>
        </div>
        {group.mainAction.includes("create") &&
          <div>
            {group.groupInformation?.total_budget > 0 && <div>Budget: {formatCurrency(group.groupInformation?.total_budget, false)}</div>}
          </div>}
        {/* <div>
          <div>Old Budget: $150
          </div>
          <div>New Budget: $200</div>
        </div> */}
      </div>
      {false && <div className="flex h-5 items-center gap-2 text-sm">
        {group.totalBudget > 0 && <><div>D.Budget: {formatCurrency(group.totalBudget, false)}</div><Separator orientation="vertical" /></>}
        {group.totalCampaign > 0 && <><div>Campaigns: {group.totalCampaign}</div><Separator orientation="vertical" /></>}
        {group.totalAdset > 0 && <><div>Adset: {group.totalAdset}</div><Separator orientation="vertical" /></>}
        {group.totalAd > 0 && <><div>Ad: {group.totalAd}</div></>}
      </div>}
      {group.rejectedReason && <div>
        Rejected: {group.rejectedReason}
      </div>}
    </div>
  );
};
