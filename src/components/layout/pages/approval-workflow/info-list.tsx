
import { Separator } from "@/components/ui/separator";

import { cn, formatDateTime } from "@/lib/utils";
import { CountryConfig, GameConfig, QueueGroupConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MainQueueActionConst } from "@/constants/booster-constants";
import { InfoGroup } from "./info-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EllipsisVerticalIcon, LogsIcon } from "lucide-react";
export interface InfoListRef {
  openModal: (open: boolean) => void;
}

interface InfoListProps {
  group: QueueGroupConfig,
  games?: GameConfig[];
  countries?: CountryConfig[];
  workspaceCode?: string;
  adAccountId?: string;
  handleShowInfo?: (e: React.MouseEvent, group: QueueGroupConfig) => void;
}

export const InfoList = ({
  group, games, countries, workspaceCode, adAccountId, handleShowInfo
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

  const handleGotoQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `/fb/queue?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&id=${group.idQueueGroup}`;
    window.open(url, "_blank");
  };

  return (
    <div
      className="flex cursor-pointer flex-row items-startX gap-2 p-0 py-2 h-full"
      onClick={handleShowInfo ? (e) => handleShowInfo(e, group) : undefined}
    >
      <div className="w-[40px] text-right">{group.idQueueGroup}</div>
      <Separator orientation="vertical" className="" />
      <div className="w-[180px] text-right">
        <span className="text-sm text-muted-foreground">
          {formatDateTime(group.createdTime)}</span><br />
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
      <InfoGroup countries={countries} group={group} games={games} />

      <Separator orientation="vertical" />
      <div className="flex items-center flex-col gap-2">
      {handleShowInfo && <Button
        variant="outline"
          className="w-[90px] justify-center"
        onClick={(e) => handleShowInfo(e, group)}
      >Detail</Button>}

        {group.statusApprovalWorkflow === 'approved' && <Button onClick={handleGotoQueue} variant="ghost"><LogsIcon /></Button>}
      </div>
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