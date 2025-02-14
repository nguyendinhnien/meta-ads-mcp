"use client";
import { useState, useEffect } from "react";
import { useKeys } from "@/providers/keys-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useSearchParams } from "next/navigation";
import {
  cn,
  collectLog,
  formatDateTime,
  formatNumberWithThousandSeparator,
} from "@/lib/utils";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { CopyIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import { useRouter } from "next/navigation"; // For Client
import { Badge } from "@/components/ui/badge"

import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig } from "@/lib/types";

export const ListQueue = () => {
  const { keys, setKeys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListQueue } = useApiQueue();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const adId = params.get("adId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [listQueue, setListQueue] = useState<QueueConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");

  useEffect(() => {
    if (!userInfo) return;

    const fetchCampaigns = async () => {
      const responseData = await getListQueue({ adId, page, search, from, to });
      const listQueue = responseData?.queue ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* listQueue.sort((a: QueueConfig, b: QueueConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setListQueue(listQueue);
      setTotalPages(totalPages);
    };
    fetchCampaigns();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_CAMPAIGN",
      adAccountId: adId,
    });
  }, [adId, page, search, from, to]);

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
      `Response: ${JSON.stringify(queue.facebookResponse)}\n${queue.message?`Message: ${queue.message}`:""}`
    );
    setOpenInfo(true);
  }

  return (
    <div className="flex flex-1 flex-row gap-4 mx-4 mb-4 p-2 min-h-[100vh] rounded-xl bg-muted/30 md:min-h-min">
      <div className="p-4 bg-white rounded-xl shadow-md w-full relative">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No.</TableHead>
              <TableHead>Account ID</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {/* {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )} */}

            {!isLoading && listQueue.length == 0 && (
              <TableRow>
                <TableCell colSpan={6} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {listQueue.map((queue, index) => (
              <TableRow key={index}>
                <TableCell>{queue.idQueue}</TableCell>
                <TableCell className="text-base font-bold">
                  {queue.adAccountId}
                </TableCell>
                <TableCell>{queue.action}</TableCell>
                <TableCell className="flex items-center gap-2">
                  <Badge className={cn(queue.status=="done"?"bg-blue-500":"bg-red-500")}>{queue.status}</Badge>

                  <Button variant={"ghost"} onClick={handleInfo(queue)}><InfoIcon/></Button>
                </TableCell>
                <TableCell>{formatDateTime(queue.createdTime)}</TableCell>
                <TableCell>
                  {queue.createdTime != queue.updatedTime &&
                    formatDateTime(queue.updatedTime)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={6}>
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
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              Queue Information
            </AlertDialogTitle>
            <AlertDialogDescription className="whitespace-pre-line">{infoMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
