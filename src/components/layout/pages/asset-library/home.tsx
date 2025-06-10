"use client";
import { useEffect, useState, Suspense, useCallback } from "react";
import { toast } from "sonner";

import { useKeys } from "@/providers/keys-provider";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { SkeletonLoading } from "./SkeletonLoading";
import { useSearchParams } from "next/navigation";
import { GalleryAsset } from "./gallery";
import { AssetConfig, TagConfig } from "@/lib/types";
import { Header } from "./header";
import { on } from "events";
import { useApiAsset } from "@/lib/hooks/use-api-asset";
export const AssetLibrarySection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  // const { keys } = useKeys();

  // const userInfo = keys.userInfo;

  // const adAccounts = userInfo?.manageAdAccounts;

  // const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  // const adAccountId = params.get("adAccountId") ?? "";

  /* useEffect(() => {
    if (adAccountId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, defaultId]); */
  const [tags, setTags] = useState<TagConfig[]>([]);
  const [selectedAssets, setSelectedAssets] = useState<AssetConfig[]>([]);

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

  const workspaceCode = params.get("workspaceCode") ?? "";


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
      // console.log("handleAssetSelected", assets);
      // setListAssetSelected((prev) => {
      //   const isSelected = prev.some((a) => a.assetCode === asset.assetCode);
      //   if (isSelected) {
      //     return prev.filter((a) => a.assetCode !== asset.assetCode);
      //   } else {
      //     return [...prev, asset];
      //   }
      // });
      onAssetsSelectChanged(assets);
    }
    ,
    []
  );

  const onAssetsSelectChanged = useCallback(
    (assets: AssetConfig[]) => {
      console.log("onAssetsSelectChanged", assets);
      // setListAssetSelected(assets);
      // if (assets.length > 0) {
      //   handleAddAd(assets[0]);
      // }
    }
    ,
    []
  );

  useEffect(() => {
    fetchList();
  }, []);

  const { keys } = useKeys();

  // const userInfo = keys.userInfo;
  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;

  const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  const adAccountId = params.get("adAccountId") ?? "";

  useEffect(() => {
    if (adAccountId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, defaultId]);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;

  const isLoading2 = false;
  // const defaultView = "list";

  /* if (adAccounts?.length == 0) {
    return (
      <div className="text-center mt-10">
        <h1 className="text-2xl font-bold">No ad account found</h1>
        <p className="text-gray-500 mt-2">Please add an ad account to continue</p>
      </div>
    );
  } */

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
            <Header
              tags={tags}
              selectAdset={selectedAssets} // truyền state sang Header
              handleClose={() => {

              }}
            />
            <GalleryAsset
              tags={tags}
              setTags={setTags}
              handleSelectAsset={setSelectedAssets}
            />
        </>
      )}
    </>
  );
}
