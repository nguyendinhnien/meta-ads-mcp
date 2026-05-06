"use client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, collectLog, formatCurrency, formatDateTime } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef, useCallback } from "react";
import { MainQueueActionConst } from "@/constants/booster-constants";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Separator } from "@/components/ui/separator";
import { ThumbsDownIcon, Loader2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig, QueueGroupConfig } from "@/lib/types";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonLoading } from "./SkeletonLoading";
import { toast } from "sonner";
import { InfoGroup } from "./info-group";
import { InfoModal } from "./info-modal";
import { InfoList } from "./info-list";

function getMainAction(action: string) {
  // find label in MainQueueActionConst that contains action
  const mainAction = Object.entries(MainQueueActionConst).find(([key, value]) =>
    value.value.includes(action)
  );
  return mainAction ? mainAction[1] : { label: "Unknown Action", value: "unknown" };
}

export const ListQueue = () => {
  const { keys } = useKeys();

  const userInfo = keys.userInfo;
  const games = keys.games;
  const countries = keys.countries;

  const { isLoading, isError, isSaving, getListQueueGroup, doActionQueueGroup } = useApiQueue();
  const getListQueueGroupRef = useRef(getListQueueGroup);


  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const status = params.get("status") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const country = params.get("country") ?? "";
  const gameId = params.get("gameId") ?? "";
  const member = params.get("member") ?? "";
  const actionParam = params.get("action") ?? "";
  // Deep-link target from PreviewPublishedCard (global chat). When present and
  // the matching group lands in the fetched page, auto-open InfoModal once.
  const idQueueGroupParam = parseInt(params.get("idQueueGroup") ?? "0");

  const [listQueueGroup, setListQueueGroup] = useState<QueueGroupConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [idQueueGroupActive, setIdQueueGroupActive] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [selectedGroup, setSelectedGroup] = useState<QueueGroupConfig | null>(null);
  const [infoMessage, setInfoMessage] = useState<string>("");

  const [selectedGroupCode, setSelectedGroupCode] = useState<string>("");
  const [action, setAction] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  // Get permission user for this workspace
  const role = userInfo?.workspaces?.find((w) => w.workspaceCode == workspaceCode)?.role ?? "";

  const fetchList = useCallback(async () => {

    if (!from && !to) {
      return null;
    }

    const responseData = await getListQueueGroupRef.current({
      workspaceCode,
      adAccountId, // mở lại filter theo adAccountId
      page,
      search,
      from,
      to,
      status,
      country,
      gameId,
      member,
      action: actionParam,
    });
    if (responseData?.error) {
      // Force logout if error
      document.location.href = "/login";
      return;
    }
    const listQueueGroup = responseData?.queueGroup ?? [];
    const totalPages = responseData?.totalPages ?? 0;
    const totalCount = responseData?.totalCount ?? 0;

    setListQueueGroup(listQueueGroup);
    setTotalPages(totalPages);
    setTotalCount(totalCount);

  }, [workspaceCode, page, search, from, to, status, country, gameId, member, actionParam]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  // Auto-open the InfoModal once when arriving with ?idQueueGroup=N (chat
  // deep-link). Marks the ref attempted on the first non-empty fetch so
  // subsequent filter/page changes don't re-pop the dialog.
  const autoOpenedRef = useRef(false);
  useEffect(() => {
    if (!idQueueGroupParam || autoOpenedRef.current) return;
    if (listQueueGroup.length === 0) return;
    autoOpenedRef.current = true;
    const target = listQueueGroup.find((g) => g.idQueueGroup === idQueueGroupParam);
    if (target) {
      setSelectedGroup(target);
      setOpenInfo(true);
    }
  }, [idQueueGroupParam, listQueueGroup]);

  const handlePage = (e: any, type: string) => {
    e.preventDefault();
    let newPage = page;
    if (type == "next") {
      newPage = newPage + 1;
    } else {
      newPage = newPage - 1;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };

  const handleAction = (e: React.MouseEvent, queueGroup: QueueGroupConfig, action: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedGroupCode(queueGroup.groupCode);
    setAction(action);
  }

  const handleShowConfirmAction = (show: boolean) => {
    if (!show) {
      setAction("");
      setReason("");
      setSelectedGroupCode("");
    }
  }
  const handleConfirmAction = async (action: string) => {
    const result = await doActionQueueGroup({ action, groupCode: selectedGroupCode, workspaceCode, reason });
    if (result.result == "success") {
      const queueGroup = result.queueGroup as QueueGroupConfig;

      // Find queueGroup with idQueueGroup in listQueueGroup and update it with the new data
      setListQueueGroup(prev =>
        prev.map(g =>
          g.idQueueGroup === queueGroup.idQueueGroup ? { ...g, ...queueGroup } : g
        )
      );
      // fetchList();
      if (action != 'reject') {
        // Show progress queue
        setIdQueueGroupActive(queueGroup.idQueueGroup);
      }

      setAction("");
      setReason("");
      handleShowConfirmAction(false);
      setSelectedGroup(null);
    } else {
      toast.error("Failed to " + action + " queue group: " + result.error?.description);
    }
  }



  const colorApprovalStatus = (statusApprovalWorkflow: string) => {
    if (statusApprovalWorkflow == "approved") {
      return "bg-blue-500";
    } else if (statusApprovalWorkflow == "rejected") {
      return "bg-red-500";
    } else {
      return "bg-gray-500";
    }
  }

  const reviewAction = (queue: QueueConfig) => {
    const action = queue.action;
    const payload = queue.facebookPayload;
    const extraData = queue.extraData;
    const actions = [];

    if (extraData?.old_data) {
      if (extraData?.old_data?.name) {
        actions.push("Name from: " + extraData?.old_data?.name);
      }
      if (extraData?.old_data?.daily_budget) {
        actions.push("Daily budget from: " + formatCurrency(extraData?.old_data?.daily_budget));
      }
      if (extraData?.old_data?.status) {
        actions.push("Status from: " + extraData?.old_data?.status);
      }
      if (payload.name) {
        actions.push("To: " + payload.name);
      }
      if (payload.status) {
        actions.push("To: " + payload.status);
      }
      if (payload.daily_budget) {
        actions.push("To: " + formatCurrency(payload.daily_budget));
      }
    } else {
      if (payload.name) {
        actions.push("Name: " + payload.name);
      }
      if (payload.status) {
        actions.push("Status: " + payload.status);
      }
      if (payload.daily_budget) {
        actions.push("Daily budget: " + formatCurrency(payload.daily_budget));
      }
    }

    if (action.includes("campaign")) {
    } else if (action.includes("adset")) {
    }

    return actions;
  }

  const handleViewFacebook = (adAccountId: string, campaignId: string, adsetId: string) => {
    if (adsetId) {
      window.open(
        `https://adsmanager.facebook.com/adsmanager/manage/adsets?act=${adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&global_scope_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&nav_entry_point=lep_237&selected_campaign_ids=${campaignId}&selected_adset_ids=${adsetId}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
        "_blank",
      );
    } else {
      window.open(
        `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&global_scope_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&nav_entry_point=lep_237&selected_campaign_ids=${campaignId}&treenav=false&breakdown_regrouping=true&nav_source=no_referrer`,
        "_blank",
      );
    }
  }

  const handleShowInfo = (e: React.MouseEvent, queueGroup: QueueGroupConfig) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedGroup(queueGroup);
    setOpenInfo(true);
  };

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-2 rounded-xl p-2 pb-0">
        <div className="w-[40px] text-right">ID</div>
        <Separator orientation="vertical" />
        <div className="w-[140px] text-right">Created Time</div>
        <Separator orientation="vertical" />
        <div className="w-[150px]">Action ({totalCount})</div>
        <Separator orientation="vertical" />
        {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Info
        </div> */}
        {/* <Separator orientation="vertical" /> */}
        <div>{isLoading && <Loader2Icon className="animate-spin" />}</div>
      </div>
      {!isLoading && listQueueGroup.length == 0 && <div className="p-10">No data found</div>}
      {isError && (
        <div className="p-10 text-center">
          Error fetching data
        </div>
      )}
      {isLoading && listQueueGroup.length == 0 && (
        <div className="text-center">
          <SkeletonLoading />
        </div>
      )}
      {listQueueGroup.map((g,) => (
        <div key={g.groupCode} className={cn("bg-muted/50 flex flex-col gap-2 rounded-xl p-2 shadow-sm")}>

          <InfoList idQueueGroupActive={0} workspaceCode={workspaceCode} adAccountId={adAccountId} countries={countries} group={g} games={games} handleShowInfo={handleShowInfo} />

          {false && <div className="flex flex-row items-center gap-2 p-0 py-2">
            <div className="w-[40px] text-right">{g.idQueueGroup}</div>
            <Separator orientation="vertical" />
            <div className="w-[180px] text-right">{formatDateTime(g.createdTime)}</div>
            <Separator orientation="vertical" />
            <div className="w-[110px] text-center">
              <Badge className={cn(colorApprovalStatus(g.statusApprovalWorkflow))}>
                {g.statusApprovalWorkflow}
              </Badge><br />
              {g.typeQueue}
            </div>
            <Separator orientation="vertical" />
            <div className="w-[180px]">
              {/* {g.workflowUser && <>{formatDateTime(g.workflowUpdatedAt)}<br />{g.workflowUser.username}</>} */}
              {getMainAction(g.mainAction).label}<br />
              <span className="text-sm text-muted-foreground">By: {g.creatorUser && g.creatorUser.username}</span>
            </div>
            <Separator orientation="vertical" />
            {countries && games && <InfoGroup countries={countries} group={g} games={games} />}

            <Separator orientation="vertical" />
            <Button
              variant="outline"
              className="w-[110px] justify-center"
              onClick={(e) => handleShowInfo(e, g)}
            >Detail</Button>




            <div className="w-[180px] flex justify-end items-center gap-2">
              {["approverL1", "approverL2"].includes(role) && g.statusApprovalWorkflow == 'new' && <>
                <Button disabled={isSaving} variant={"default"} onClick={(e) => handleAction(e, g, 'approve-l1')}>Approve L1</Button>
                <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
              </>}
              {role == "approverL2" && g.statusApprovalWorkflow == 'approved-l1' && <>
                <Button disabled={isSaving} variant={"outline"} onClick={(e) => handleAction(e, g, 'approve-l2')}>Approve L2</Button>
                <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
              </>}
            </div>
          </div>}
        </div>
      ))}

      <div className="relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        {/* <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No.</TableHead>
              <TableHead>Account ID</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={7} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}

            {!isLoading && listQueue.length == 0 && (
              <TableRow>
                <TableCell colSpan={7} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {listQueue.map((queue, index) => (
              <TableRow key={index}>
                <TableCell>{queue.idQueue}</TableCell>
                <TableCell>
                  <div className="text-base font-bold">{queue.adAccountId}</div>
                  {queue.action != "create_creative" && queue.facebookPayload?.name}
                </TableCell>
                <TableCell>{queue.action}</TableCell>
                <TableCell>
                  <Badge className={cn(queue.status == "done" ? "bg-blue-500" : "bg-red-500")}>
                    {queue.status}
                  </Badge>
                </TableCell>
                <TableCell className="flex items-center gap-2">
                  <Button variant={"ghost"} onClick={handleInfo(queue)}>
                    <InfoIcon />
                  </Button>
                  {queue.status == "done" && (
                    <Button variant={"ghost"} onClick={handleOpenLink(queue)}>
                      <ExternalLink />
                    </Button>
                  )}
                </TableCell>
                <TableCell>{formatDateTime(queue.createdTime)}</TableCell>
                <TableCell>
                  {queue.createdTime != queue.updatedTime && formatDateTime(queue.updatedTime)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={7}>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table> */}

        <Table>
          <TableBody>
            <TableRow>
              <TableCell>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem> Total: {totalCount}  </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>


      {action != '' && <AlertDialog open={action != ''} onOpenChange={(show) => handleShowConfirmAction(show)}>
        <AlertDialogContent>
          <AlertDialogHeader className="overflow-auto">
            <AlertDialogTitle className="flex items-center gap-2">
              Confirm {action} Queue Group
            </AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-wrap">
              Are you sure you want to {action} this queue group?
            </AlertDialogDescription>
          </AlertDialogHeader>
          {action == 'reject' &&
            <div className="flex flex-col gap-2">
              <Label>
                Reason
              </Label>
              <Textarea placeholder="Type your reason here." onChange={(e) => setReason(e.target.value)} />
              {/* <Input
                id="reason"
                defaultValue=""
                className="col-span-3"
                onChange={(e) => setReason(e.target.value)}
              /> */}
            </div>}
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction disabled={action == 'reject' && reason == ''} onClick={() => handleConfirmAction(action)}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}
      {selectedGroup && games && games.length > 0 && countries && <InfoModal workspaceCode={workspaceCode} countries={countries} isSaving={isSaving} handleAction={handleAction} role={role} games={games} group={selectedGroup} open={openInfo} setOpen={setOpenInfo} userInfo={userInfo} />}
    </div>
  );


};
