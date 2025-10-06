"use client";
import { useState, useCallback, useEffect } from "react";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagConfig, AssetConfig } from "@/lib/types";
import { useSearchParams } from "next/navigation";

import { GalleryAsset } from "../asset-library/gallery";
import { Header } from "../asset-library/header";

export const AssetBrowser = ({
  open,
  setOpen,
  handleAddAd,
  selectAdset,
  handleAddAds,
  defaultAssetsSelected = [],
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  handleAddAd: (asset: AssetConfig) => void;
  handleAddAds: (assets: AssetConfig[]) => void;
  selectAdset?: any;
  defaultAssetsSelected?: AssetConfig[];
}) => {
  const [tags, setTags] = useState<TagConfig[]>([]);
  const [listAssetSelected, setListAssetSelected] = useState<AssetConfig[]>([]);

  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);

  const workspaceCode = params.get("workspaceCode") ?? "";

  const { isLoading: isLoadingTag, isError: isErrorTag, getListTags } = useApiTag();

  const fetchList = useCallback(async () => {
    const fetchTags = async () => {
      const responseData = await getListTags({ workspaceCode });
      const tags = responseData?.tags ?? [];

      setTags(tags);
    };
    fetchTags();
  }, []);

  const handleAssetSelected = useCallback(
    (assets: AssetConfig[]) => {
      console.log("handleAssetSelected", assets);
      // setListAssetSelected((prev) => {
      //   const isSelected = prev.some((a) => a.assetCode === asset.assetCode);
      //   if (isSelected) {
      //     return prev.filter((a) => a.assetCode !== asset.assetCode);
      //   } else {
      //     return [...prev, asset];
      //   }
      // });
    }
    ,
    []
  );

  useEffect(() => {
    fetchList();
  }, []);

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full max-w-[425px] flex-col justify-between sm:h-9/10 sm:max-w-9/10"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Asset Browser</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grow">
          <Header tags={tags} isBrowser selectAdset={selectAdset} handleClose={setOpen} />
          <GalleryAsset
            selectAdset={selectAdset}
            tags={tags}
            setTags={setTags}
            handleAddAd={handleAddAd}
            handleAddAds={handleAddAds}
            handleSelectAsset={handleAssetSelected}
            defaultAssetsSelected={defaultAssetsSelected}
            isBrowser
            handleClose={setOpen}
          />
        </div>
        {/* <DialogFooter>
          <Button>Save changes</Button>
        </DialogFooter> */}
      </DialogContent>
    </Dialog>
  );
};
