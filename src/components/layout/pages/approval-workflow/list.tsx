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
import { ThumbsDownIcon, ExternalLinkIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig, QueueGroupConfig } from "@/lib/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonLoading } from "./SkeletonLoading";
import { toast } from "sonner";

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

  const { isLoading, isError, isSaving, getListQueueGroup, doActionQueueGroup } = useApiQueue();
  const getListQueueGroupRef = useRef(getListQueueGroup);


  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const status = params.get("status") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const [listQueueGroup, setListQueueGroup] = useState<QueueGroupConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");

  const [selectedGroupCode, setSelectedGroupCode] = useState<string>("");
  const [action, setAction] = useState<string>("");
  const [reason, setReason] = useState<string>("");

  // Get permission user for this workspace
  const role = userInfo?.workspaces?.find((w) => w.workspaceCode == workspaceCode)?.role ?? "";

  const fetchList = useCallback(async () => {
    const responseData = await getListQueueGroupRef.current({
      workspaceCode,
      // adAccountId, // tạm thời ko filter theo adAccountId
      page,
      search,
      from,
      to,
      status,
    });
    const listQueueGroup = responseData?.queueGroup ?? [];
    const totalPages = responseData?.totalPages ?? 0;

    setListQueueGroup(listQueueGroup);
    setTotalPages(totalPages);
  }, [workspaceCode, page, search, from, to, status]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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
  const handleInfo = (queue: QueueConfig) => (e: any) => {
    e.preventDefault();
    setInfoMessage(
      `Response: ${JSON.stringify(queue.facebookResponse)}\n${queue.message ? `Message: ${queue.message}` : ""}`,
    );
    setOpenInfo(true);
  };
  const handleOpenLink = (queue: QueueConfig) => (e: any) => {
    e.preventDefault();
    let url = "";
    if (queue.action == "create_campaign") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/campaigns/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&current_step=0`;
    } else if (queue.action == "create_adset") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/adsets/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_adset_ids=${queue.fbAdsetId}&current_step=0`;
    } else if (queue.action == "create_ad" || queue.action == "create_creative") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/ads/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&selected_adset_ids=${queue.fbAdsetId}&selected_ad_ids=${queue.fbAdId}&current_step=0`;
    }
    if (url) {
      window.open(url, "_blank");
    }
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

      setAction("");
      setReason("");
      handleShowConfirmAction(false);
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

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-2 rounded-xl p-2 pb-0">
        <div className="w-[40px] text-right">ID</div>
        <Separator orientation="vertical" />
        <div className="w-[180px] text-right">Created Time</div>
        <Separator orientation="vertical" />
        <div className="w-[110px] text-center">Status</div>
        <Separator orientation="vertical" />
        <div className="w-[180px]">Action</div>
        <Separator orientation="vertical" />
        {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Info
        </div> */}
        {/* <Separator orientation="vertical" /> */}
        <div className="w-[110px]"></div>
      </div>
      {!isLoading && listQueueGroup.length == 0 && <div className="p-10">No data found</div>}
      {isError && (
        <div className="p-10 text-center">
          Error fetching data
        </div>
      )}
      {isLoading && (
        <div className="text-center">
          <SkeletonLoading />
        </div>
      )}
      {listQueueGroup.map((g,) => (
        <div key={g.groupCode} className="bg-muted/50 flex flex-col gap-2 rounded-xl p-2 shadow-sm">
          <Collapsible className="">
            <CollapsibleTrigger asChild>
              <div className="flex cursor-pointer flex-row items-center gap-2 p-0 py-2">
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
                  <span className="text-xs text-muted-foreground">By: {g.creatorUser && g.creatorUser.username}</span>
                </div>
                <Separator orientation="vertical" />
                {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"> */}
                <div className="grow">
                  <div className="flex h-5 items-center gap-2 text-sm">
                    {/* <div>Queues: {g.totalQueue}</div> */}
                    {g.totalBudget > 0 && <><div>D.Budget: {formatCurrency(g.totalBudget, false)}</div><Separator orientation="vertical" /></>}
                    {g.totalCampaign > 0 && <><div>Campaigns: {g.totalCampaign}</div><Separator orientation="vertical" /></>}
                    {g.totalAdset > 0 && <><div>Adset: {g.totalAdset}</div><Separator orientation="vertical" /></>}
                    {g.totalAd > 0 && <><div>Ad: {g.totalAd}</div></>}
                  </div>
                  {g.rejectedReason && <div>
                    Rejected: {g.rejectedReason}
                  </div>}
                </div>
                <Separator orientation="vertical" />
                <div className="w-[180px] flex justify-end items-center gap-2">
                  {["approverL1", "approverL2"].includes(role) && g.statusApprovalWorkflow == 'new' && <>
                    <Button disabled={isSaving} variant={"default"} onClick={(e) => handleAction(e, g, 'approve-l1')}>Approve L1</Button>
                    <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
                  </>}
                  {role == "approverL2" && g.statusApprovalWorkflow == 'approved-l1' && <>
                    <Button disabled={isSaving} variant={"outline"} onClick={(e) => handleAction(e, g, 'approve-l2')}>Approve L2</Button>
                    <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
                  </>}
                  {/* {role == "approverL1" && g.statusApprovalWorkflow == 'approved-l1' && <>
                    <Button disabled={isSaving} variant="outline" onClick={(e) => handleAction(e, g, 'approve-l2')}>Approve L2</Button>
                    <Button disabled={isSaving} variant={"destructive"} onClick={(e) => handleAction(e, g, 'reject')}><ThumbsDownIcon /></Button>
                  </>} */}
                </div>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-6">
              <div className="rounded-lg bg-muted/90 p-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead></TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead></TableHead>
                      <TableHead>Executed At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isError && (
                      <TableRow>
                        <TableCell colSpan={4} className="p-10 text-center">
                          Error fetching data
                        </TableCell>
                      </TableRow>
                    )}
                    {/* {isLoading && (
              <TableRow>
                <TableCell colSpan={4} className="p-10 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )} */}

                    {!isLoading && listQueueGroup.length == 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="p-10 text-center">
                          No data found
                        </TableCell>
                      </TableRow>
                    )}

                    {g?.queues && g.queues.filter(q => q.action != 'create_creative').map((queue: QueueConfig) => (
                      <TableRow key={queue.idQueue}>
                        <TableCell>
                          <Badge
                            className={cn(queue.status == "done" ? "bg-blue-500" : "bg-red-500")}
                          >
                            {queue.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="text-base font-bold">{queue.action}</div>
                            {queue.action.includes("update") &&
                              <Button variant={"ghost"} onClick={() => handleViewFacebook(queue.originalAdAccountId, queue.originCampaignId, queue.originAdsetId)} >
                                <ExternalLinkIcon />
                              </Button>}
                            {queue.action.includes("update_campaign") && <div>#{queue.originCampaignId}</div>}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            {reviewAction(queue).map((action, idx) => (
                              <div key={idx}>{action}</div>
                            ))}
                          </div>

                          {/* {JSON.stringify(queue.facebookPayload)} */}
                        </TableCell>
                        <TableCell>
                          {queue.createdTime != queue.updatedTime &&
                            formatDateTime(queue.updatedTime)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CollapsibleContent>
          </Collapsible>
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
      <AlertDialog open={openInfo} onOpenChange={setOpenInfo}>
        <AlertDialogContent>
          <AlertDialogHeader className="overflow-auto">
            <AlertDialogTitle className="flex items-center gap-2">
              Queue Information
            </AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-wrap">
              {infoMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
    </div>
  );


};
