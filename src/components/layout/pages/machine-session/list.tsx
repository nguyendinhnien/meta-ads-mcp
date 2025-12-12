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
import { useApiSession } from "@/lib/hooks/use-api-session";

import { QueueConfig, SessionConfig } from "@/lib/types";
import { toast } from "sonner";
import { FeaturesConst } from "@/constants/build-config";
import { generateCategoricalChart } from "recharts/types/chart/generateCategoricalChart";
import { SkeletonLoading } from "./SkeletonLoading";
import Link from "next/link";
export const ListQueue = () => {
  const { keys } = useKeys();

  // const { isLoading, isError, getListQueue, doCreateQueueBulkFacebook, doGroupQueueRetryFacebook } = useApiQueue();
  const { isLoading, isError, getListSessions, deleteSession } = useApiSession();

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
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const userInfo = keys.userInfo;

  const [listSession, setListSession] = useState<SessionConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");
  const [showConfirmTurn, setShowConfirmTurn] = useState<string>("");
  const [selectedSessionCodes, setSelectedSessionCodes] = useState<string[]>([]);
  const [selectedSessions, setSelectedSessions] = useState<SessionConfig[]>([]);


  useEffect(() => {
    if (!userInfo) return;

  }, []);

  useEffect(() => {
    if (!userInfo) return;

    const intervalId = setInterval(() => {
      // Call immediately on first render
      fetchList();
    }, 15000);
    const fetchList = async () => {
      const responseData = await getListSessions({
        workspaceCode,
        page,
        search,
        from,
        to,
      });
      if (responseData?.error) {
        // Force logout if error
        document.location.href = "/login";
        return;
      }
      const listSessions = responseData?.sessions ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      setListSession(listSessions);
      setTotalPages(totalPages);
    };

    fetchList();

    return () => clearInterval(intervalId);
  }, [workspaceCode, page, search, from, to]);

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
  const handleOpenLink = (s: SessionConfig) => (e: any) => {
    e.preventDefault();
    const url = `/machine/creator?sessionCode=${s.sessionCode}&workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`;
    window.location.href = url;
  };

  const handleSelect = (e: any, action: string, session: SessionConfig) => {
    e.preventDefault();
    setShowConfirmTurn(action);
    setSelectedSessions([session]);
  }

  const handleCloseAction = () => {
    setShowConfirmTurn("");
    setSelectedSessionCodes([]);
    setSelectedSessions([]);
  }
  const handleConfirmAction = async () => {
    setShowConfirmTurn("");
    setSelectedSessionCodes([]);
    setSelectedSessions([]);

    // Delete sessions in selectedSessions using Promise.all
    const deletePromises = selectedSessions.map((session) => deleteSession(session));
    const responses = await Promise.all(deletePromises);

    // Check if all deletions were successful
    const hasFailures = responses.some((response) => response.result !== "success");

    if (hasFailures) {
      toast.error("Failed to delete some sessions");
    } else {
      toast.success(`Deleted ${selectedSessions.length} session(s) successfully`);
      // Refresh the list after successful deletion
      const responseData = await getListSessions({
        workspaceCode,
        page,
        search,
        from,
        to,
      });
      if (!responseData?.error) {
        setListSession(responseData?.sessions ?? []);
        setTotalPages(responseData?.totalPages ?? 0);
      }
    }
  }

  return (
    <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-col gap-4 rounded-xl md:min-h-min">
      <div className="flex gap-4 rounded-xl p-4 pb-0">
        <div className="w-[180px] text-right">Created Time</div>
        {/* <Separator orientation="vertical" />
        <div className="w-[110px] text-left">User</div> */}
        {/* <Separator orientation="vertical" />
        <div className="w-[110px] text-center">Status</div> */}
        <Separator orientation="vertical" />
        <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap">
          Title
        </div>
      </div>

      {isLoading && listSession.length == 0 && <SkeletonLoading />}

      {!isLoading && listSession.length == 0 && <div className="p-10">No data found</div>}
      {listSession.map((g, index) => (
        <div key={g.sessionCode} className="bg-muted/50 flex flex-col gap-2 rounded-xl p-4  shadow-sm">
          <Link href={`/machine/creator?sessionCode=${g.sessionCode}&workspaceCode=${workspaceCode}&adAccountId=${adAccountId}`}>
            <div className="flex cursor-pointer flex-row items-center gap-4">
              <div className="w-[180px] text-right">{formatDateTime(g.createdTime)}</div>
              {/* <Separator orientation="vertical" />
            <div className="w-[110px] text-left">
              {g.username}
            </div> */}
              {/* <Separator orientation="vertical" />
            <div className="w-[110px] text-center">
              <Badge className={cn(g.status == "done" ? "bg-blue-500" : "bg-red-500")}>
                    {g.status}
                  </Badge>
            </div> */}
              <Separator orientation="vertical" />
              {/* <div className="max-w-full overflow-hidden text-ellipsis whitespace-nowrap"> */}
              <div className=" flex justify-between items-center gap-2 grow">
                <div>
                  {g.sessionTitle}
                  <div className="text-sm text-muted-foreground">
                    {g.username}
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

                        <DropdownMenuItem onClick={(e) => handleSelect(e, "remove", g)}>
                          <Trash2Icon />
                          <span>Remove</span>
                        </DropdownMenuItem>

                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu> : <div />}
                </div>
              </div>
            </div>
          </Link>
        </div>
      ))}

      <div className="relative w-full rounded-xl p-4 shadow-md">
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

      <AlertDialog open={showConfirmTurn != ""}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Session
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure to <b className="uppercase">{showConfirmTurn}</b> this session?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading} onClick={() => handleCloseAction()}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="w-[90px]" disabled={isLoading} onClick={() => handleConfirmAction()}>
              {isLoading ? <Loader2Icon className="h-5 w-5 animate-spin" /> : <span>Confirm</span>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
