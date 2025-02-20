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
import { ChevronDown, Edit, LayoutGridIcon, TrashIcon, EditIcon, Loader2Icon } from "lucide-react";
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
import { Fancybox } from "@fancyapps/ui";

import { AssetComponent } from "./asset";

import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { AssetConfig } from "@/lib/types";

Fancybox.bind('[data-fancybox="gallery"]', {
  // Your custom options
});

const tags = ["Pusoy", "Poker"];

export const GalleryAsset = () => {
  const { keys, setKeys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListAssets } = useApiAsset();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const status = params.get("status") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const rand = params.get("rand") ?? "";
  const userInfo = keys.userInfo;

  const [listAsset, setListAsset] = useState<AssetConfig[] | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [infoMessage, setInfoMessage] = useState<string>("");

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListAssets({ page, search, from, to, status });
      const listAsset = responseData?.assets ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* listAsset.sort((a: AssetConfig, b: AssetConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setListAsset(listAsset);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_ASSET",
    });
  }, [page, search, from, to, status, rand]);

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

  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl p-2 md:min-h-min">
      <div className="relative w-full rounded-xl bg-white p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <div className="relative">
          {isError && (
            <div className="w-full p-10 text-center text-red-500" role="alert">
              Error fetching data
            </div>
          )}
          {!isLoading && listAsset?.length == 0 && (
            <div className="w-full p-10 text-center text-blue-500" role="alert">
              No data found
            </div>
          )}

          {isLoading && !listAsset && (
            <div className="flex w-full justify-center p-5 text-blue-500" role="alert">
              <Loader2Icon className={cn("h-10 w-10", "animate-spin")} />
            </div>
          )}
          {/* <ScrollArea className="h-[600px] w-full"> */}
          <div className="grid grid-cols-3 gap-4 pb-4 lg:grid-cols-4 xl:grid-cols-6">
            {listAsset &&
              listAsset.map((asset) => (
                <AssetComponent
                  key={asset.assetCode}
                  asset={asset}
                  tags={tags}
                  className="w-full"
                  aspectRatio="square"
                  width={150}
                  height={150}
                />
              ))}
          </div>
          {/* <ScrollBar orientation="vertical" />
          </ScrollArea> */}
          {listAsset && listAsset.length > 0 && (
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
          )}
        </div>
      </div>
      <AlertDialog open={openInfo} onOpenChange={setOpenInfo}>
        <AlertDialogContent>
          <AlertDialogHeader className="overflow-auto">
            <AlertDialogTitle className="flex items-center gap-2">
              Asset Information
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
