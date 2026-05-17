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
import { Loader2Icon, XIcon } from "lucide-react";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Fancybox } from "@fancyapps/ui";

import { EditCreative } from "@/components/layout/pages/asset-library/edit-creative";
import { CreateTag } from "@/components/layout/pages/asset-library/create-tag";
import { AssetComponent } from "@/components/layout/pages/asset-library/asset";

import { useApiAsset } from "@/lib/hooks/use-api-asset";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import { AssetConfig, TagConfig } from "@/lib/types";
import { toast } from "sonner";
import AssetTagEditor from "@/components/layout/pages/asset-library/AssetTagEditor";
import { Button } from "@/components/ui/button";
import { FeaturesConst } from "@/constants/build-config";

Fancybox.bind('[data-fancybox="gallery"]', {
  // Your custom options
});

export const ComposerGalleryAsset = ({
  tags,
  setTags,
  handleAddAd,
  handleAddAds,
  handleSelectAsset,
  isBrowser,
  selectAdset,
  handleClose,
  defaultAssetsSelected,
  assetCodes = [],
  workspaceCode: workspaceCodeProp,
  adAccountId: adAccountIdProp,
}: {
  tags: TagConfig[];
  setTags: React.Dispatch<React.SetStateAction<TagConfig[]>>;
  handleAddAd?: (asset: AssetConfig) => void;
  handleSelectAsset?: (assets: AssetConfig[]) => void;
  handleAddAds?: (assets: AssetConfig[]) => void;
  isBrowser?: boolean;
  selectAdset?: any;
  handleClose?: (open: boolean) => void;
  defaultAssetsSelected?: AssetConfig[];
  assetCodes?: string[];
  workspaceCode?: string;
  adAccountId?: string;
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

  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const page = parseInt(params.get("page") ?? "1");
  const workspaceCode = workspaceCodeProp ?? params.get("workspaceCode") ?? "";
  const adAccountId = adAccountIdProp ?? params.get("adAccountId") ?? "";
  const search = params.get("search") ?? "";
  const tag = params.get("tag") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const rand = params.get("rand") ?? "";
  const includeStatus = isBrowser ? "done,new" : "";
  // Composer picker defaults to shared, but still follows tab/query changes.
  const view = params.get("view") ?? (isBrowser ? "shared" : "personal");
  // const assetCodes = (params.get("assetCodes") ?? "").split(",").filter(code => code !== "");

  const userInfo = keys.userInfo;

  // const [tags, setTags] = useState<TagConfig[]>([]);
  const [listAsset, setListAsset] = useState<AssetConfig[]>([]);
  const [listAssetSelected, setListAssetSelected] = useState<AssetConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openInfo, setOpenInfo] = useState<boolean>(false);
  const [openEditCreative, setOpenEditCreative] = useState<boolean>(false);
  const [openCreateTag, setOpenCreateTag] = useState<boolean>(false);
  const [currentRandom, setCurrentRandom] = useState<string>('');

  const [assetsEdit, setAssetsEdit] = useState<AssetConfig[]>([]);
  const [assetSelect, setAssetSelect] = useState<AssetConfig | null>(null);
  const [assetsSelected, setAssetsSelected] = useState<AssetConfig[]>(defaultAssetsSelected ?? []);

  const [infoMessage] = useState<string>("");

  const fetchList = useCallback(async () => {

    console.log("Fetching assets with assetCodes:", assetCodes);

    const responseData = await getListAssets({
      workspaceCode,
      page,
      search,
      from,
      to,
      tag,
      includeStatus,
      adAccountId,
      assetCodes,
      view: FeaturesConst.libraryShared ? view : "shared",
      limit: 21, // Default limit
    });
    if (responseData?.error) {
      // Force logout if error
      document.location.href = "/login";
      return;
    }


    const listAsset = responseData?.assets ?? [];
    const totalPages = responseData?.totalPages ?? 0;
    //setListAssetSelected([]);
    setListAssetSelected(prevSelected => {
      const currentAssetCodes = new Set(listAsset.map((asset: AssetConfig) => asset.assetCode));
      return prevSelected.filter(selectedAsset =>
        currentAssetCodes.has(selectedAsset.assetCode)
      );
    });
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
    view,
    assetCodes,
  ]);

  useEffect(() => {
    if (!userInfo) return;

    /* let force = 0;
    if (currentRandom !== rand) {
      setCurrentRandom(rand);
      force = 1;
    } */

    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_ASSET",
    });

    const interval = setInterval(async () => {
      await fetchList();
    }, 10000);
    return () => clearInterval(interval);


  }, [workspaceCode, page, search, from, to, tag, includeStatus, adAccountId, view, rand]);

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

  const handleApplyChangeShared = async (asset: AssetConfig) => {
    await updateAsset(workspaceCode, asset);

    // update asset in listAsset
    setListAsset((prevList) =>
      prevList.map((item) =>
        item.assetCode === asset.assetCode ? { ...item, isShared: asset.isShared } : item
      )
    );

    // fetchList(); // updated to directly call fetchList after removal
  };

  const assetSelected = async (asset: AssetConfig, isSelected: boolean) => {
    let arr = [];
    if (isSelected) {
      arr = [...listAssetSelected, asset]
      await setListAssetSelected(arr);
    } else {
      arr = listAssetSelected.filter((item) => item.assetCode !== asset.assetCode);
      await setListAssetSelected(arr);
    }
    if (handleSelectAsset) {
      handleSelectAsset(arr);
    }
  };

  /**
 * handleApplyTag
 * @param asset AssetConfig | null
 * @param tag TagConfig
 * @param forceRemove boolean? Nếu true, luôn xóa tag này khỏi asset
 * @param forceAdd boolean? Nếu true, luôn thêm tag này vào asset (nếu chưa có)
 */
  const handleApplyTag = async (
    asset: AssetConfig | null,
    tag: TagConfig,
    forceRemove?: boolean,
    forceAdd?: boolean
  ) => {
    if (!asset?.assetCode) {
      toast.error("Invalid asset");
      return;
    }

    try {
      const hasTag = asset.tags.includes(tag.tag);

      // Xác định hành động dựa trên forceRemove/forceAdd
      let shouldRemove = false;
      let shouldAdd = false;

      if (forceRemove) {
        shouldRemove = hasTag;
      } else if (forceAdd) {
        shouldAdd = !hasTag;
      } else {
        // Mặc định: toggle
        shouldRemove = hasTag;
        shouldAdd = !hasTag;
      }

      let result: any = { result: "success" };

      if (shouldRemove) {
        result = await unLinkTag({ tag: tag.tag, assetCode: asset.assetCode });
      } else if (shouldAdd) {
        result = await linkTag({ tag: tag.tag, assetCode: asset.assetCode });
      }

      if (result.result !== "success") {
        toast.error(
          `Failed to ${shouldRemove ? "remove" : shouldAdd ? "apply" : "update"} tag`
        );
        return;
      }

      // Cập nhật listAsset
      setListAsset((prevList) =>
        prevList.map((item) =>
          item.assetCode === asset.assetCode
            ? {
              ...item,
              tags: shouldRemove
                ? item.tags.filter((t) => t !== tag.tag)
                : shouldAdd
                  ? [...item.tags, tag.tag]
                  : item.tags,
            }
            : item
        )
      );

      // Cập nhật listAssetSelected để reflect tag mới nhất
      setListAssetSelected((prevSelected) =>
        prevSelected.map((item) =>
          item.assetCode === asset.assetCode
            ? {
              ...item,
              tags: shouldRemove
                ? item.tags.filter((t) => t !== tag.tag)
                : shouldAdd
                  ? [...item.tags, tag.tag]
                  : item.tags,
            }
            : item
        )
      );

      // Cập nhật tags nếu cần
      if (shouldAdd) {
        setTags((prevTags) => {
          const isExist = prevTags.find((t) => t.tag === tag.tag);
          if (!isExist) {
            const newTag = { tag: tag.tag } as TagConfig;
            return [...prevTags, newTag].sort((a, b) => a.tag.localeCompare(b.tag));
          }
          return prevTags;
        });
      }

      toast.success(
        `Tag ${shouldRemove
          ? "removed"
          : shouldAdd
            ? "applied"
            : "updated"
        } successfully`
      );

      if (handleSelectAsset) {
        handleSelectAsset(
          listAssetSelected.map((item) =>
            item.assetCode === asset.assetCode
              ? {
                ...item,
                tags: shouldRemove
                  ? item.tags.filter((t) => t !== tag.tag)
                  : shouldAdd
                    ? [...item.tags, tag.tag]
                    : item.tags,
              }
              : item
          )
        );
      }
    } catch (error) {
      console.error("Tag operation failed:", error);
      toast.error("An error occurred while processing your request");
    }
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
          advancedCreative: asset.advancedCreative,
          status: asset.status,
        }
        : item;
    });
    setListAsset(newAssets);
  };

  const handleSelectAd = (asset: AssetConfig) => {
    if (assetsSelected && assetsSelected.find((as: AssetConfig) => as.assetCode == asset.assetCode)) {
      setAssetsSelected(assetsSelected.filter((a) => a.assetCode !== asset.assetCode));
    } else {
      setAssetsSelected([...assetsSelected, asset]);
    }
  };

  const handleClearAssets = () => {
    setAssetsSelected([]);
  }
  const handleSaveAssets = () => {
    if (assetsSelected.length === 0) {
      toast.error("No assets selected");
      return;
    }
    if (handleAddAds) {
      handleAddAds(assetsSelected);
    }
    /* if (handleAddAd) {
      assetsSelected.forEach((asset) => {
        handleAddAd(asset);
      });
    } */
    setAssetsSelected([]);
    toast.success("Assets saved successfully");

    if (handleClose) {
      handleClose(false);
    }
  }


  return (
    <>

      <div className="relative mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">

        <div className="bg-muted/50 relative w-full rounded-xl  p-4 shadow-md">
          {/* Make overlay loading */}
          {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

          {
            listAssetSelected.length > 0 &&
            (<div className="mt-2 flex" style={{ minWidth: 220, marginBottom: '16px' }}>
              <AssetTagEditor
                selectedAssets={listAssetSelected}
                onAddAssets={async (updated, tag_value) => {
                  const tag = { tag: tag_value } as TagConfig;
                  // Sequentially apply tag to each asset to avoid parallel handleApplyTag calls
                  for (const asset of updated) {
                    // eslint-disable-next-line no-await-in-loop
                    await handleApplyTag(asset, tag, false, true);
                  }
                }}
                onRemoveAssets={async (updated, tag_value) => {
                  const tag = { tag: tag_value } as TagConfig;
                  // Sequentially remove tag from each asset to avoid parallel handleApplyTag calls
                  for (const asset of updated) {
                    // eslint-disable-next-line no-await-in-loop
                    await handleApplyTag(asset, tag, true, false);
                  }
                }}
              />
            </div>)
          }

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
            <div className={cn("grid grid-cols-3 gap-4 pb-4 lg:grid-cols-7 overflow-auto", isBrowser && " h-[60vh]")}>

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
                    handleApplyChangeShared={handleApplyChangeShared}
                    handleApplyTag={handleApplyTag}
                    handleOpenCreateTagModal={handleOpenCreateTagModal}
                    handleAddAd={handleAddAd}
                    assetSelect={assetSelected}
                    view={view}
                    assetsSelected={assetsSelected}
                    handleSelectAd={handleSelectAd}
                    assetCodes={assetCodes}
                    isBrowser={isBrowser}

                  />
                ))}
            </div>
            {/* <ScrollBar orientation="vertical" />
          </ScrollArea> */}
            {totalPages > 1 && listAsset && listAsset.length > 0 && (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      className={cn(page == 1 && "disabled")}
                      href="#"
                      onClick={(e) => handlePage(e, "prev")}
                    />
                  </PaginationItem>
                  <PaginationItem className="text-sm mx-6">{page} / {totalPages}</PaginationItem>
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

        {assetsSelected.length > 0 && <div className="absolute bottom-0 right-0 pb-2 pr-4 flex items-center gap-2">
          <div className="rounded"><Button variant={"outline"} onClick={handleClearAssets} ><XIcon /></Button></div>
          <div className="shadow-xl rounded"><Button onClick={handleSaveAssets} >Save selected</Button></div>
        </div>}
      </div>
      {openEditCreative && (
        <EditCreative
          openEditCreative={openEditCreative}
          setOpenEditCreative={setOpenEditCreative}
          assetsEdit={assetsEdit}
          handleSave={handleSaveAsset}
          advantageCreatives={keys?.advantageCreatives}
          workspaceCode={workspaceCode}
          adAccountId={adAccountId}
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
