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

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Separator } from "@/components/ui/separator";
import { InfoIcon, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig, QueueGroupConfig } from "@/lib/types";
export const ListQueue = () => {
  const { keys } = useKeys();



  const { isLoading, isError, getListQueueGroup, doActionQueueGroup } = useApiQueue();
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

  const handleAction = (queueGroup: QueueGroupConfig, action: string) => {
    setSelectedGroupCode(queueGroup.groupCode);
    setAction(action);
  }

  const handleShowConfirmAction = (show: boolean) => {
    if (!show) {
      setAction("");
      setSelectedGroupCode("");
    }
  }
  const handleConfirmAction = async (action: string) => {
    await doActionQueueGroup(action, selectedGroupCode, workspaceCode);

    fetchList();
    setAction("");
    handleShowConfirmAction(false);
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

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-2 rounded-xl p-2 pb-0">
        <div className="w-[180px] text-right">Created Time</div>
        <Separator orientation="vertical" />
        <div className="w-[110px] text-center">Status</div>
        <Separator orientation="vertical" />
        <div className="w-[110px]">Approver</div>
        <Separator orientation="vertical" />
        <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Info
        </div>
        <Separator orientation="vertical" />
        <div className="w-[110px]"></div>
      </div>

      {listQueueGroup.map((g,) => (
        <div key={g.groupCode} className="bg-muted/50 flex flex-col gap-2 rounded-xl p-2 shadow-sm">
          <Collapsible className="">
            <CollapsibleTrigger asChild>
              <div className="flex cursor-pointer flex-row items-center gap-2 p-0 py-2">
                <div className="w-[180px] text-right">{formatDateTime(g.createdTime)}<br />{g.creatorUser.username}</div>

                <Separator orientation="vertical" />
                <div className="w-[110px] text-center">
                  <Badge className={cn(colorApprovalStatus(g.statusApprovalWorkflow))}>
                    {g.statusApprovalWorkflow}
                  </Badge>
                </div>
                <Separator orientation="vertical" />
                <div className="w-[110px]">
                  {g.workflowUser && g.workflowUser.username}
                </div>
                <Separator orientation="vertical" />
                {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"> */}
                <div className="grow">
                  <div className="flex h-5 items-center gap-2">
                    <div>Queues: {g.totalQueue}</div>
                    <Separator orientation="vertical" />
                    <div>Campaigns: {g.totalCampaign}</div>
                    <Separator orientation="vertical" />
                    <div>adset: {g.totalAdset}</div>
                    <Separator orientation="vertical" />
                    <div>ad: {g.totalAd}</div>
                  </div>
                </div>
                <Separator orientation="vertical" />
                <div className="w-[180px] flex justify-end items-center gap-2">
                  {g.statusApprovalWorkflow == 'new' && <>
                    <Button variant={"default"} onClick={() => handleAction(g, 'approve')}>Approve</Button>
                    <Button variant={"destructive"} onClick={() => handleAction(g, 'reject')}>Reject</Button>
                  </>}
                </div>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-6">
              <div className="rounded-lg bg-muted/90 p-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Daily Budget</TableHead>
                      <TableHead></TableHead>
                      <TableHead>Updated</TableHead>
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

                    {g?.queues && g.queues.map((queue: QueueConfig) => (
                      <TableRow key={queue.idQueue}>
                        {/* <TableCell>{queue.idQueue}</TableCell> */}
                        <TableCell>
                          <div className="text-base font-bold">{queue.action}</div>
                          {queue.action != "create_creative" && queue.facebookPayload?.name}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(queue.status == "done" ? "bg-blue-500" : "bg-red-500")}
                          >
                            {queue.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {queue.facebookPayload?.daily_budget && formatCurrency(queue.facebookPayload?.daily_budget / 100)}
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
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleConfirmAction(action)}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}
    </div>
  );
};
