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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, collectLog, formatDateTime } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Separator } from "@/components/ui/separator";
import { InfoIcon, ExternalLinkIcon, ChevronDownIcon, EditIcon, Edit2Icon, PowerIcon, PowerOffIcon, Loader2Icon, Trash2Icon, CloudUploadIcon, CloudDownloadIcon, RefreshCcwIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig } from "@/lib/types";
import { toast } from "sonner";
import { FeaturesConst } from "@/constants/build-config";
export const ListQueue = () => {
  const { keys } = useKeys();

  const { isLoading, isError, getListQueue, doCreateQueueBulkFacebook, doGroupQueueRetryFacebook } = useApiQueue();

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
  const id = parseInt(params.get("id") ?? "0");
  const highlightQueueGroupId = parseInt(params.get("highlight") ?? "0");

  const userInfo = keys.userInfo;
  const [glowQueueGroupId, setGlowQueueGroupId] = useState<number>(0);

  const [listQueue, setListQueue] = useState<QueueConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");
  const [showConfirmTurn, setShowConfirmTurn] = useState<string>("");
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);

  /* useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListQueue({
        workspaceCode,
        adAccountId,
        page,
        search,
        from,
        to,
        status,
      });
      const listQueue = responseData?.queue ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      setListQueue(listQueue);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_QUEUE",
      adAccountId: adAccountId,
    });
  }, [adAccountId, page, search, from, to, status]); */

  useEffect(() => {
    if (!userInfo) return;
    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_QUEUE",
      adAccountId: adAccountId,
    });
  }, []);

  useEffect(() => {
    if (!userInfo) return;

    const intervalId = setInterval(() => {
      // Call immediately on first render
      fetchList();
    }, 15000);
    const fetchList = async () => {
      const responseData = await getListQueue({
        workspaceCode,
        adAccountId, // mở lại filter theo adAccountId
        page,
        search,
        from,
        to,
        status,
        id,
        group: 1,
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const listQueue = responseData?.queue ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      setListQueue(listQueue);
      setTotalPages(totalPages);
    };

    fetchList();

    return () => clearInterval(intervalId);
  }, [adAccountId, page, search, from, to, id, status]);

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
  const handleInfoResponse = (queue: QueueConfig) => (e: any) => {
    e.preventDefault();
    setInfoMessage(
      `Response: ${JSON.stringify(queue.facebookResponse)}\n${queue.message ? `Message: ${queue.message}` : ""}`,
    );
    setOpenInfo(true);
  };
  const handleInfoRequest = (queue: QueueConfig) => (e: any) => {
    e.preventDefault();
    setInfoMessage(
      `Request: ${JSON.stringify(queue.facebookPayload)}\n${queue.message ? `Message: ${queue.message}` : ""}`,
    );
    setOpenInfo(true);
  };
  const handleOpenLink = (queue: QueueConfig) => (e: any) => {
    e.preventDefault();
    let url = "";
    if (queue.action == "create_campaign") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/campaigns/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&current_step=0`;
    } else if (queue.action == "create_adset") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/adsets/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&selected_adset_ids=${queue.fbAdsetId}&current_step=0`;
    } else if (queue.action == "create_ad" || queue.action == "create_creative") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/ads/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&selected_adset_ids=${queue.fbAdsetId}&selected_ad_ids=${queue.fbAdId}&current_step=0`;
    } else if (queue.action == "update_campaign") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/campaigns/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.originCampaignId}&current_step=0`;
    } else if (queue.action == "update_adset") {
      url = `https://adsmanager.facebook.com/adsmanager/manage/adsets/edit/standalone?act=${queue.adAccountId}&business_id=${process.env.NEXT_PUBLIC_BUSINESS_ID}&selected_campaign_ids=${queue.fbCampaignId}&selected_adset_ids=${queue.originAdsetId}&current_step=0`;
    }
    if (url) {
      window.open(url, "_blank");
    }
  };

  // Scroll to + glow highlighted queue group when landing via chat deep link
  // (queue_url in PRD-06 queue_ref.metadata). The glow clears after 3s.
  useEffect(() => {
    if (!highlightQueueGroupId || listQueue.length === 0) return;
    const target = document.getElementById(`queue-group-${highlightQueueGroupId}`);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setGlowQueueGroupId(highlightQueueGroupId);
    const timer = window.setTimeout(() => setGlowQueueGroupId(0), 3000);
    return () => window.clearTimeout(timer);
  }, [highlightQueueGroupId, listQueue.length]);

  // create a group queue group by idQueueGroup
  const listQueueGroupTmp = listQueue.reduce((acc: any, queue: QueueConfig) => {
    if (!acc[queue.idQueueGroup]) {
      acc[queue.idQueueGroup] = [];
    }
    acc[queue.idQueueGroup].push(queue);
    return acc;
  }, {});
  // convert object to array
  const listQueueGroup = Object.keys(listQueueGroupTmp).map((key) => ({
    idQueueGroup: parseInt(key),
    createdTime: listQueueGroupTmp[key][0].createdTime,
    adAccountId: listQueueGroupTmp[key][0].adAccountId,
    totalJobs: listQueueGroupTmp[key].length,
    totalCampaigns: listQueueGroupTmp[key].filter((queue: QueueConfig) =>
      queue.action.includes("campaign"),
    ).length,
    totalAdsets: listQueueGroupTmp[key].filter((queue: QueueConfig) =>
      queue.action.includes("adset"),
    ).length,
    totalAds: listQueueGroupTmp[key].filter((queue: QueueConfig) => queue.action.slice(-2) === "ad")
      .length,
    queues: listQueueGroupTmp[key],
    status:
      listQueueGroupTmp[key].filter((queue: QueueConfig) => queue.status === "pending").length > 0
        ? "pending"
        : listQueueGroupTmp[key].filter((queue: QueueConfig) => queue.status === "failed").length >
          0
          ? "failed"
          : listQueueGroupTmp[key].filter((queue: QueueConfig) => queue.status === "running")
            .length > 0
            ? "running"
            : "done",
    haveStatusDone: listQueueGroupTmp[key].filter(
      (queue: QueueConfig) => queue.status === "done",
    ).length > 0,
    campaignIds: listQueueGroupTmp[key]
      .filter((queue: QueueConfig) => queue.action.includes("campaign"))
      .map((queue: QueueConfig) => queue.fbCampaignId),
  }));

  const handleUpdateBulkEdit = async (type: string, action: string, payloadData: any) => {

    const payload = { ...payloadData, ids: selectedCampaignIds };
    // Update Queue turn on/off campaign
    const res = await doCreateQueueBulkFacebook({
      workspaceCode,
      adAccountId,
      type,
      action,
      payload,
    });
    if (res.result === "success") {
      toast.success(
        res.stats.total + " queues created successfully",
      );
      setShowConfirmTurn("");
      // setOpenBulkSection("");
      setSelectedCampaignIds([]);
    }
  };

  const handleSelect = (action: string, campaignIds: string[]) => {
    setShowConfirmTurn(action);
    setSelectedCampaignIds(campaignIds);
  }
  const handleRetry = async (idQueueGroup: number) => {
    const res = await doGroupQueueRetryFacebook({
      workspaceCode,
      idQueueGroup
    });
    if (res.result === "success") {
      toast.success("Retry successfully");
    } else {
      toast.error("Retry failed");
    }
  }
  const handleCloseAction = () => {
    setShowConfirmTurn("");
    setSelectedCampaignIds([]);
  }
  // reverse the order of listQueueGroup
  listQueueGroup.reverse();

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-4 rounded-xl p-4 pb-0">
        <div className="w-[50px] text-right">ID</div>
        <Separator orientation="vertical" />
        <div className="w-[180px] text-right">Created Time</div>
        <Separator orientation="vertical" />
        <div className="w-14 text-center">Queues</div>
        <Separator orientation="vertical" />
        <div className="w-[110px] text-center">Status</div>
        <Separator orientation="vertical" />
        <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Ad Account / Info
        </div>
      </div>

      {!isLoading && listQueueGroup.length == 0 && <div className="p-10">No data found</div>}
      {listQueueGroup.map((g, index) => (
        <div
          key={g.idQueueGroup}
          id={`queue-group-${g.idQueueGroup}`}
          className={cn(
            "bg-muted/50 flex flex-col gap-2 rounded-xl p-4 shadow-sm transition-shadow",
            glowQueueGroupId === g.idQueueGroup && "ring-2 ring-primary ring-offset-2 shadow-lg",
          )}
        >
          <Collapsible className="">
            <CollapsibleTrigger asChild>
              <div className="flex cursor-pointer flex-row items-center gap-4">
                <div className="w-[50px] text-right">{g.idQueueGroup}</div>
                <Separator orientation="vertical" />
                <div className="w-[180px] text-right">{formatDateTime(g.createdTime)}</div>
                <Separator orientation="vertical" />
                <div className="w-14 text-center">{g.totalJobs}</div>
                <Separator orientation="vertical" />
                <div className="w-[110px] text-center">
                  <Badge className={cn(g.status == "done" ? "bg-blue-500" : "bg-red-500")}>
                    {g.status}
                  </Badge>
                </div>
                <Separator orientation="vertical" />
                {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"> */}
                <div className=" flex justify-between gap-2 grow">
                  <div>
                    <div className="text-base font-bold">{g.adAccountId}</div>
                    <div className="flex h-5 items-center gap-2">
                      <div>Campaigns: {g.totalCampaigns}</div>
                      <Separator orientation="vertical" />
                      <div>adset: {g.totalAdsets}</div>
                      <Separator orientation="vertical" />
                      <div>ad: {g.totalAds}</div>
                    </div>
                  </div>
                  <div>
                    {userInfo?.permission?.admin ? <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant={"outline"}>
                          <Edit2Icon /> Action <ChevronDownIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuLabel>Action</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          {FeaturesConst.retryQueueGroup && g.status != "done" && <DropdownMenuItem disabled={isLoading} onClick={() => handleRetry(g.idQueueGroup)}>
                            <RefreshCcwIcon />
                            <span>Retry</span>
                          </DropdownMenuItem>}

                          <DropdownMenuItem onClick={() => handleSelect("off", g.campaignIds)}>
                            <PowerOffIcon />
                            <span>Turn off</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={true} onClick={() => handleSelect("archive", g.campaignIds)}>
                            <Trash2Icon />
                            <span>Make archive</span>
                          </DropdownMenuItem>

                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu> : <div />}
                  </div>
                </div>
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-6">
              <div className="rounded-lg bg-muted/90 p-2 mt-2">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Status</TableHead>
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

                    {!isLoading && listQueue.length == 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="p-10 text-center">
                          No data found
                        </TableCell>
                      </TableRow>
                    )}

                    {g.queues.map((queue: QueueConfig) => (
                      <TableRow key={queue.idQueue}>
                        {/* <TableCell>{queue.idQueue}</TableCell> */}
                        <TableCell>
                          <div className="text-base font-bold">{queue.action} #{queue.idQueue}</div>
                          {queue.action != "create_creative" && queue.facebookPayload?.name}
                          {queue.action.includes("update_campaign") && <div>#{queue.originCampaignId}</div>}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={cn(queue.status == "done" ? "bg-blue-500" : "bg-red-500")}
                          >
                            {queue.status}
                          </Badge>
                        </TableCell>

                        {userInfo?.permission.admin ? <TableCell className="flex items-center gap-2">
                          <Button variant={"ghost"} onClick={handleInfoRequest(queue)}>
                            <CloudUploadIcon />
                          </Button>
                          <Button variant={"ghost"} onClick={handleInfoResponse(queue)}>
                            <CloudDownloadIcon />
                          </Button>
                          {queue.status == "done" && (
                            <Button variant={"ghost"} onClick={handleOpenLink(queue)}>
                              <ExternalLinkIcon />
                            </Button>
                          )}
                        </TableCell> : <TableCell className="flex items-center gap-2"></TableCell>}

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
                  <Button variant={"ghost"} onClick={handleInfoResponse(queue)}>
                    <InfoIcon />
                  </Button>
                  {queue.status == "done" && (
                    <Button variant={"ghost"} onClick={handleOpenLink(queue)}>
                      <ExternalLinkIcon />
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

      <AlertDialog open={showConfirmTurn != ""} /* onOpenChange={(open) => { setShowConfirmTurn(open ? showConfirmTurn : ""); }} */>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change campaign status
            </AlertDialogTitle>
            <AlertDialogDescription>
              You are {showConfirmTurn == 'archive' ? 'making' : 'turning'} <b className="uppercase">{showConfirmTurn}</b> this Group
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading} onClick={() => handleCloseAction()}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="w-[90px]" disabled={isLoading} onClick={() => handleUpdateBulkEdit("campaign", "change_status", { status: showConfirmTurn })}>
              {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
