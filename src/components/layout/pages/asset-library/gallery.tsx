"use client";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useState, useEffect, useCallback } from "react";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";
import { cn, collectLog } from "@/lib/utils";
import { Loader2Icon } from "lucide-react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Fancybox } from "@fancyapps/ui";

import { EditCreative } from "./edit-creative";
import { CreateTag } from "./create-tag";
import { AssetComponent } from "./asset";

import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import { AssetConfig, TagConfig } from "@/lib/types";
import { toast } from "sonner";

Fancybox.bind('[data-fancybox="gallery"]', {
  // Your custom options
});

export const GalleryAsset = ({
  tags,
  setTags,
  handleAddAd,
  isBrowser,
  selectAdset,
}: {
  tags: TagConfig[];
  setTags: React.Dispatch<React.SetStateAction<TagConfig[]>>;
  handleAddAd?: (asset: AssetConfig) => void;
  isBrowser?: boolean;
  selectAdset?: any;
}) => {
  const { keys } = useKeys();

  const { isLoading, isError, getListAssets, updateAsset, removeAsset } = useApiAsset();
  const {
    isLoading: isLoadingTag,
    isError: isErrorTag,
    getListTags,
    linkTag,
    unLinkTag,
  } = useApiTag();

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const page = parseInt(params.get("page") ?? "1");
  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";
  const search = params.get("search") ?? "";
  const tag = params.get("tag") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const rand = params.get("rand") ?? "";
  const includeStatus = isBrowser ? "done,new" : "";
  const userInfo = keys.userInfo;

  // const [tags, setTags] = useState<TagConfig[]>([]);
  const [listAsset, setListAsset] = useState<AssetConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [openEditCreative, setOpenEditCreative] = useState<boolean>(false);
  const [openCreateTag, setOpenCreateTag] = useState<boolean>(false);

  const [assetsEdit, setAssetsEdit] = useState<AssetConfig[]>([]);
  const [assetSelect, setAssetSelect] = useState<AssetConfig | null>(null);

  const [infoMessage] = useState<string>("");

  const fetchList = useCallback(async () => {
    const responseData = await getListAssets({
      workspaceCode,
      page,
      search,
      from,
      to,
      tag,
      includeStatus,
      adAccountId,
    });
    const listAsset = responseData?.assets ?? [];
    const totalPages = responseData?.totalPages ?? 0;

    setListAsset(listAsset);
    setTotalPages(totalPages);

    /* const fetchTags = async () => {
      const responseData = await getListTags({ workspaceCode });
      const tags = responseData?.tags ?? [];

      setTags(tags);
    };
    fetchTags(); */
  }, [
    workspaceCode,
    page,
    search,
    from,
    to,
    tag,
    includeStatus,
    adAccountId,
    getListAssets,
    getListTags,
  ]);

  useEffect(() => {
    if (!userInfo) return;

    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_ASSET",
    });
  }, [workspaceCode, page, search, from, to, tag, includeStatus, adAccountId, rand]);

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

  const handleOpenEditCreativeModal = (asset: AssetConfig) => {
    setOpenEditCreative(true);
    setAssetsEdit([asset]);
  };

  const handleRemove = async (asset: AssetConfig) => {
    await removeAsset(asset);

    // remove asset from listAsset
    setListAsset((prevList) => prevList.filter((item) => item.assetCode !== asset.assetCode));

    // fetchList(); // updated to directly call fetchList after removal
  };
  const handleApplyTag = async (asset: AssetConfig | null, tag: TagConfig) => {
    if (!asset?.assetCode) {
      toast.error("Invalid asset");
      return;
    }

    try {
      const isTagged = asset.tags.includes(tag.tag);
      const result = isTagged
        ? await unLinkTag({ tag: tag.tag, assetCode: asset.assetCode })
        : await linkTag({ tag: tag.tag, assetCode: asset.assetCode });

      if (result.result !== "success") {
        toast.error(`Failed to ${isTagged ? "remove" : "apply"} tag`);
        return;
      }

      setListAsset((prevList) =>
        prevList.map((item) =>
          item.assetCode === asset.assetCode
            ? {
              ...item,
              tags: isTagged ? item.tags.filter((t) => t !== tag.tag) : [...item.tags, tag.tag],
            }
            : item,
        ),
      );

      const isExist = tags.find((t) => t.tag === tag.tag);
      if (!isExist) {
        const newTag = { tag: tag.tag } as TagConfig;
        setTags((prevTags) => [...prevTags, newTag]);
      }

      toast.success(`Tag ${isTagged ? "removed" : "applied"} successfully`);
    } catch (error) {
      console.error("Tag operation failed:", error);
      toast.error("An error occurred while processing your request");
    }

    //
  };

  const handleOpenCreateTagModal = (asset: AssetConfig) => {
    setOpenCreateTag(true);
    setAssetSelect(asset);
  };

  const handleSaveAsset = async (assets: AssetConfig[]) => {
    const updatePromises = assets.map(async (asset) => {
      const response = await updateAsset(workspaceCode, asset);
      if (response.result !== "success") {
        toast.error("Failed to update asset");
      }
      return response;
    });
    await Promise.all(updatePromises);
    setOpenEditCreative(false);
    toast.success("Updated asset(s) successfully");

    // replace asset in list
    const newAssets = listAsset.map((item) => {
      const asset = assets.find((a) => a.assetCode === item.assetCode);
      return asset
        ? {
          ...item,
          assetName: asset.assetName,
          creativeAction: asset.creativeAction,
          creativeTitles: asset.creativeTitles,
          creativeBodies: asset.creativeBodies,
          creativePlacements: asset.creativePlacements,
          status: asset.status,
        }
        : item;
    });
    setListAsset(newAssets);
  };

  return (
    <>
      <div className="mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
        <div className="bg-muted/50 relative w-full rounded-xl  p-4 shadow-md">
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
            <div className="grid grid-cols-3 gap-4 pb-4 lg:grid-cols-6 xl:grid-cols-8 overflow-auto h-[60vh]">

              {listAsset &&
                listAsset.map((asset) => (
                  <AssetComponent
                    key={asset.assetCode}
                    selected={selectAdset?.ads.some(
                      (ad: any) => ad.creative?.asset_code === asset.assetCode,
                    )}
                    asset={asset}
                    tags={tags}
                    className="w-full"
                    handleOpenEditCreativeModal={handleOpenEditCreativeModal}
                    handleRemove={handleRemove}
                    handleApplyTag={handleApplyTag}
                    handleOpenCreateTagModal={handleOpenCreateTagModal}
                    handleAddAd={handleAddAd}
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
      {openEditCreative && (
        <EditCreative
          openEditCreative={openEditCreative}
          setOpenEditCreative={setOpenEditCreative}
          assetsEdit={assetsEdit}
          handleSave={handleSaveAsset}
        />
      )}
      <CreateTag
        openCreateTag={openCreateTag}
        setOpenCreateTag={setOpenCreateTag}
        assetSelect={assetSelect}
        handleSave={handleApplyTag}
      />
    </>
  );
};
