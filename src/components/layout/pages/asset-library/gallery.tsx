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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, collectLog, formatDateTime, formatNumberWithThousandSeparator } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { CopyIcon, ExternalLinkIcon, InfoIcon, ExternalLink } from "lucide-react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation"; // For Client

import { AlbumArtwork } from "./album-artwork";

import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig } from "@/lib/types";

interface Album {
  name: string;
  artist: string;
  cover: string;
}

const madeForYouAlbums: Album[] = [
  {
    name: "Thinking Components",
    artist: "Lena Logic",
    cover: "https://images.unsplash.com/photo-1615247001958-f4bc92fa6a4a?w=300&dpr=2&q=80",
  },
  {
    name: "Functional Fury",
    artist: "Beth Binary",
    cover: "https://images.unsplash.com/photo-1513745405825-efaf9a49315f?w=300&dpr=2&q=80",
  },
  {
    name: "React Rendezvous",
    artist: "Ethan Byte",
    cover: "https://images.unsplash.com/photo-1614113489855-66422ad300a4?w=300&dpr=2&q=80",
  },
  {
    name: "Stateful Symphony",
    artist: "Beth Binary",
    cover: "https://images.unsplash.com/photo-1446185250204-f94591f7d702?w=300&dpr=2&q=80",
  },
  {
    name: "Async Awakenings",
    artist: "Nina Netcode",
    cover: "https://images.unsplash.com/photo-1468817814611-b7edf94b5d60?w=300&dpr=2&q=80",
  },
  {
    name: "The Art of Reusability",
    artist: "Lena Logic",
    cover: "https://images.unsplash.com/photo-1490300472339-79e4adc6be4a?w=300&dpr=2&q=80",
  },
  {
    name: "Thinking Components",
    artist: "Lena Logic",
    cover: "https://images.unsplash.com/photo-1615247001958-f4bc92fa6a4a?w=300&dpr=2&q=80",
  },
  {
    name: "Functional Fury",
    artist: "Beth Binary",
    cover: "https://images.unsplash.com/photo-1513745405825-efaf9a49315f?w=300&dpr=2&q=80",
  },
  {
    name: "React Rendezvous",
    artist: "Ethan Byte",
    cover: "https://images.unsplash.com/photo-1614113489855-66422ad300a4?w=300&dpr=2&q=80",
  },
  {
    name: "Stateful Symphony",
    artist: "Beth Binary",
    cover: "https://images.unsplash.com/photo-1446185250204-f94591f7d702?w=300&dpr=2&q=80",
  },
  {
    name: "Async Awakenings",
    artist: "Nina Netcode",
    cover: "https://images.unsplash.com/photo-1468817814611-b7edf94b5d60?w=300&dpr=2&q=80",
  },
  {
    name: "The Art of Reusability",
    artist: "Lena Logic",
    cover: "https://images.unsplash.com/photo-1490300472339-79e4adc6be4a?w=300&dpr=2&q=80",
  },
];

const tags = ["Pusoy", "Poker"];

export const GalleryAsset = () => {
  const { keys, setKeys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListQueue } = useApiQueue();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const adId = params.get("adId") ?? "";
  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const status = params.get("status") ?? "";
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
      const responseData = await getListQueue({ adId, page, search, from, to, status });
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
  }, [adId, page, search, from, to, status]);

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

  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl p-2 md:min-h-min">
      <div className="relative w-full rounded-xl bg-white p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <div className="relative">
          <ScrollArea className="h-[200px] w-full">
            <div className="flex space-x-4 pb-4">
              {madeForYouAlbums.map((album, k) => (
                <AlbumArtwork
                  key={`${k}-${album.name}`}
                  album={album}
                  tags={tags}
                  className="w-[150px]"
                  aspectRatio="square"
                  width={150}
                  height={150}
                />
              ))}
            </div>
            <ScrollBar orientation="vertical" />
          </ScrollArea>
        </div>

        <Table>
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
            {/* {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )} */}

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
    </div>
  );
};
