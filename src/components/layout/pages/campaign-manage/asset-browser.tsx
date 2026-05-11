"use client";
import { useState, useCallback, useEffect } from "react";
import { useApiTag } from "@/lib/hooks/use-api-tag";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagConfig, AssetConfig } from "@/lib/types";
import { useSearchParams } from "next/navigation";

import { GalleryAsset } from "../asset-library/gallery";
import { Header } from "../asset-library/header";
import { Button } from "@/components/ui/button";
import { SendIcon } from "lucide-react";

export const AssetBrowser = ({
  open,
  setOpen,
  handleAddAd,
  selectAdset,
  handleAddAds,
  defaultAssetsSelected = [],
  assetCodes = [],
  workspaceCode: workspaceCodeProp,
  adAccountId: adAccountIdProp,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  handleAddAd?: (asset: AssetConfig) => void;
  handleAddAds?: (assets: AssetConfig[]) => void;
  selectAdset?: any;
  defaultAssetsSelected?: AssetConfig[];
  assetCodes?: string[];
  workspaceCode?: string;
  adAccountId?: string;
}) => {
  const [tags, setTags] = useState<TagConfig[]>([]);
  const [listAssetSelected, setListAssetSelected] = useState<AssetConfig[]>([]);

  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const workspaceCode = workspaceCodeProp ?? params.get("workspaceCode") ?? "";
  const adAccountId = adAccountIdProp ?? params.get("adAccountId") ?? "";
  // const assetCodes = (params.get("assetCodes") ?? "").split(",").filter(code => code !== "");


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

  const handleDeployAdCreator = async () => {
    const url = `/fb/ad-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${assetCodes.join(',')}&open=selectAdsets`;
    window.open(url, '_blank');
  }
  const handleDeployAdsetCreator = async () => {
    const url = `/fb/adset-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${assetCodes.join(',')}&open=selectCampaigns`;
    window.open(url, '_blank');
  }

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
          <DialogTitle>Media Browser</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grow">
          {!assetCodes.length && <Header tags={tags} isBrowser selectAdset={selectAdset} handleClose={setOpen} />}
          <GalleryAsset
            selectAdset={selectAdset}
            tags={tags}
            setTags={setTags}
            handleAddAd={handleAddAd}
            handleAddAds={handleAddAds}
            handleSelectAsset={handleAssetSelected}
            defaultAssetsSelected={defaultAssetsSelected}
            workspaceCode={workspaceCode || undefined}
            adAccountId={adAccountId || undefined}
            isBrowser
            handleClose={setOpen}
            assetCodes={assetCodes}
          />
        </div>
        {assetCodes.length > 0 && <DialogFooter>
          <Button
            onClick={handleDeployAdCreator}
            className="px-4 py-2 transition"
          >
            <SendIcon className="w-3 h-3" />
            Ad Creator
          </Button>
          <Button
            onClick={handleDeployAdsetCreator}
            className="px-4 py-2 transition"
          >
            <SendIcon className="w-3 h-3" />
            Adset Creator
          </Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  );
};
