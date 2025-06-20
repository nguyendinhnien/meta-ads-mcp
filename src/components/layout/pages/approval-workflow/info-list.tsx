
import { Separator } from "@/components/ui/separator";

import { cn, formatDateTime } from "@/lib/utils";
import { GameConfig, QueueGroupConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MainQueueActionConst } from "@/constants/booster-constants";
import { InfoGroup } from "./info-group";

export interface InfoListRef {
  openModal: (open: boolean) => void;
}

interface InfoListProps {
  group: QueueGroupConfig,
  games?: GameConfig[];
  handleShowInfo?: (e: React.MouseEvent, group: QueueGroupConfig) => void;

}

export const InfoList = ({
  group, games, handleShowInfo
}: InfoListProps) => {

  const colorApprovalStatus = (statusApprovalWorkflow: string) => {
    if (statusApprovalWorkflow == "approved") {
      return "bg-blue-500";
    } else if (statusApprovalWorkflow == "rejected") {
      return "bg-red-500";
    } else {
      return "bg-gray-500";
    }
  }

  return (
    <div className="flex flex-row items-center gap-2 p-0 py-2">
      <div className="w-[40px] text-right">{group.idQueueGroup}</div>
      <Separator orientation="vertical" />
      <div className="w-[180px] text-right">{formatDateTime(group.createdTime)}</div>
      <Separator orientation="vertical" />
      <div className="w-[110px] text-center">
        <Badge className={cn(colorApprovalStatus(group.statusApprovalWorkflow))}>
          {group.statusApprovalWorkflow}
        </Badge><br />
        {group.typeQueue}
      </div>
      <Separator orientation="vertical" />
      <div className="w-[180px]">
        {/* {group.workflowUser && <>{formatDateTime(group.workflowUpdatedAt)}<br />{group.workflowUser.username}</>} */}
        {getMainAction(group.mainAction).label}<br />
        <span className="text-sm text-muted-foreground">By: {group.creatorUser && group.creatorUser.username}</span>
      </div>
      <Separator orientation="vertical" />
      <InfoGroup group={group} games={games} />

      <Separator orientation="vertical" />
      {handleShowInfo && <Button
        variant="outline"
        className="w-[110px] justify-center"
        onClick={(e) => handleShowInfo(e, group)}
      >Detail</Button>}
      {/* <div className="w-[180px] flex justify-end items-center gap-2">
              {["approverL1", "approverL2"].includes(role) && group.statusApprovalWorkflow == 'new' && <>
                <Button disabled={isSaving} variant={"default"} onClick={(e) => handleAction(e, g, 'approve-l1')}>Approve L1</Button>
                <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
              </>}
              {role == "approverL2" && group.statusApprovalWorkflow == 'approved-l1' && <>
                <Button disabled={isSaving} variant={"outline"} onClick={(e) => handleAction(e, g, 'approve-l2')}>Approve L2</Button>
                <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
              </>}
            </div> */}
    </div>
  );
};

InfoList.displayName = 'InfoList';



function getMainAction(action: string) {
  // find label in MainQueueActionConst that contains action
  const mainAction = Object.entries(MainQueueActionConst).find(([key, value]) =>
    value.value.includes(action)
  );
  return mainAction ? mainAction[1] : { label: "Unknown Action", value: "unknown" };
}