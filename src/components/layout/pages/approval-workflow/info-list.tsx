"use client";
import { Separator } from "@/components/ui/separator";

import { cn, fireworks, formatDateTime } from "@/lib/utils";
import { CountryConfig, GameConfig, QueueConfig, QueueGroupConfig } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MainQueueActionConst, QueueActionConst } from "@/constants/booster-constants";
import { InfoGroup } from "./info-group";
import { Marquee } from "@/components/magicui/marquee";

import { EllipsisVerticalIcon, Loader2Icon, LogsIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { FeaturesConst } from "@/constants/build-config";
export interface InfoListRef {
  openModal: (open: boolean) => void;
}

interface InfoListProps {
  group: QueueGroupConfig,
  games?: GameConfig[];
  countries?: CountryConfig[];
  workspaceCode: string;
  adAccountId?: string;
  handleShowInfo?: (e: React.MouseEvent, group: QueueGroupConfig) => void;
  idQueueGroupActive?: number;
}

export const InfoList = ({
  group, games, countries, workspaceCode, adAccountId, handleShowInfo, idQueueGroupActive
}: InfoListProps) => {

  const { getListQueue } = useApiQueue();
  const getListQueueRef = useRef(getListQueue);
  const [listQueue, setListQueue] = useState<QueueConfig[]>([]);

  const [percent, setPercent] = useState(0);

  const fetchQueue = useCallback(async () => {

    if (idQueueGroupActive == group.idQueueGroup) {

      const responseData = await getListQueueRef.current({
        limit: 99999,
        workspaceCode,
        id: idQueueGroupActive
        // adAccountId, // tạm thời ko filter theo adAccountId
      });
      const listQueue = responseData?.queue ?? [];

      setListQueue(listQueue);

      const totalQueue = listQueue.length;
      const totalDone = listQueue.filter((queue: QueueConfig) => queue.status === "done").length

      const per = Math.round((totalDone / totalQueue) * 100);
      /* if (per >= 100) {
        setPercent(100);
        if (calls > 0) {
          fireworks();
        }
      } else if (per < 0) {
        setPercent(0);
      } else {
        setPercent(per);
      } */
      return per;

    } else {
      setListQueue([]);
      return 0;
    }

  }, [workspaceCode, idQueueGroupActive]);

  useEffect(() => {
    if (idQueueGroupActive != group.idQueueGroup) return;
    if (!FeaturesConst.approvalWorkflowProgress) return;

    fetchQueue();

    const interval = setInterval(async () => {
      const per = await fetchQueue();
      if (per >= 100) {
        setPercent(100);
        // fireworks();
        clearInterval(interval);
      } else if (per < 0) {
        setPercent(0);
      } else {
        setPercent(per);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchQueue, idQueueGroupActive]);

  const colorApprovalStatus = (statusApprovalWorkflow: string) => {
    if (statusApprovalWorkflow == "approved") {
      return "bg-blue-500";
    } else if (statusApprovalWorkflow == "rejected") {
      return "bg-red-500";
    } else if (statusApprovalWorkflow == "cancelled") {
      return "bg-gray-400";
    } else {
      return "bg-gray-500";
    }
  }

  const handleGotoQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `/fb/queue?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&id=${group.idQueueGroup}`;
    window.open(url, "_blank");
  };

  const showFinalRole = (g: QueueGroupConfig) => {

    if (g.statusApprovalWorkflow == "new") {
      if (g.finalApproveRole == "approverL1") {
        return "Pending Review Lv1";
      } else if (g.finalApproveRole == "approverL2") {
        return "Pending Review Lv2";
      } else {
        return "Auto";
      }
    } else if (g.statusApprovalWorkflow == "approved-l1" && g.finalApproveRole == "approverL1") {
      return "Approved";
    } else if (g.statusApprovalWorkflow == "approved-l1" && g.finalApproveRole == "approverL2") {
      return "Pending Review Lv2";
    } else if (g.statusApprovalWorkflow == "approved") {
      if (g.finalApproveRole == "approverL1") {
        return "Approved Lv1";
      } else if (g.finalApproveRole == "approverL2") {
        return "Approved Lv2";
      } else {
        return "Auto Approved";
      }
    } else if (g.statusApprovalWorkflow == "rejected") {
      return "Rejected";
    } else if (g.statusApprovalWorkflow == "cancelled") {
      return "Cancelled";
    }
    return "Auto";
  }

  return (
    <>
      <div
        className="flex cursor-pointer flex-row items-startX gap-2 p-0 py-2 h-full"
        onClick={handleShowInfo ? (e) => handleShowInfo(e, group) : undefined}
      >
        <div className="w-[40px] text-right">{group.idQueueGroup}</div>
        <Separator orientation="vertical" className="" />
        <div className="w-[140px] text-right">
          <span className="text-sm text-muted-foreground">
            {formatDateTime(group.createdTime)}</span><br />
          <Badge className={cn(colorApprovalStatus(group.statusApprovalWorkflow))}>
            {showFinalRole(group)}
          </Badge><br />
          {group.typeQueue}

        </div>
        <Separator orientation="vertical" />
        <div className="w-[150px]">
          {/* {group.workflowUser && <>{formatDateTime(group.workflowUpdatedAt)}<br />{group.workflowUser.username}</>} */}
          {group.optimizerAction ? group.optimizerAction : getMainAction(group.mainAction).label}<br />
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

      {FeaturesConst.approvalWorkflowProgress && idQueueGroupActive == group.idQueueGroup && group.statusApprovalWorkflow == 'approved' && <div className="relative w-full max-w-5xl mx-auto">
        <div className="relative flex-col w-full items-center justify-start overflow-hidden pt-4 rounded-t-xl rounded-b-xl">
          <span style={{ width: `${percent}%` }} className={cn("absolute top-0 left-0 p-0.5 text-center bg-muted text-[9px]", percent > 0 && percent < 100 && "transition-all duration-300 ease-in-out")}>{percent}%</span>

          {/* <Marquee pauseOnHover className="[--duration:20s]">
            {listQueue.map((queue, inx) => (
              <ReviewQueue key={`queue-review-${inx}`} queue={queue} />
            ))}
          </Marquee> */}
          <div className="flex flex-row items-center justify-start gap-2 overflow-x-auto p-2 px-10">
            {listQueue.map((queue, inx) => (
              <ReviewQueue statusApprovalWorkflow={group.statusApprovalWorkflow} key={`queue-review-${inx}`} queue={queue} />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-1/6 bg-gradient-to-r from-bg-muted rounded-t-xl"></div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/6 bg-gradient-to-l from-bg-muted rounded-t-xl"></div>
        </div>
      </div>}
    </>
  );
};

InfoList.displayName = 'InfoList';



function getMainAction(action: string) {
  // find label in MainQueueActionConst that contains action
  const mainAction = Object.entries(MainQueueActionConst).find(([key, value]) =>
    value.value == action
  );
  return mainAction ? mainAction[1] : { label: "Unknown Action", value: "unknown" };
}

function getAction(action: string) {
  // find label in MainQueueActionConst that contains action
  const actionObj = Object.entries(QueueActionConst).find(([key, value]) =>
    value.value == action
  );
  return actionObj ? actionObj[1] : { label: "Unknown Action", value: "unknown" };
}

const ReviewQueue = ({
  queue,
  statusApprovalWorkflow,
}: {
  queue: QueueConfig;
  statusApprovalWorkflow: string;
}) => {
  return (
    <figure
      className={cn(
        "relative h-full rounded-xl border p-2 flex flex-nowrap",
        // light styles
        "border-gray-950/[.1] bg-gray-950/[.01] hover:bg-gray-950/[.05]",
        // dark styles
        "dark:border-gray-50/[.1] dark:bg-gray-50/[.10] dark:hover:bg-gray-50/[.15]",
      )}
    >
      <div className="flex flex-row items-center justify-between gap-2 flex-nowrap">
        <figcaption className="text-sm font-medium dark:text-white text-nowrap">
          {getAction(queue.action).label}
        </figcaption>
        <p className="text-xs font-medium dark:text-white/40"><Badge className={cn(queue.status == "done" ? "bg-blue-500" : "bg-red-500")}>
          {queue.status == 'running' && <Loader2Icon className="mr-1 inline-block h-4 w-4 animate-spin" />}
          {queue.status}
        </Badge></p>
      </div>
    </figure>
  );
};