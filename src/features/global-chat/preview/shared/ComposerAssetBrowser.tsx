"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SendIcon } from "lucide-react";
import { useApiTag } from "@/lib/hooks/use-api-tag";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Header } from "@/components/layout/pages/asset-library/header";
import type { AssetConfig, TagConfig } from "@/lib/types";
import { ComposerGalleryAsset } from "./ComposerGalleryAsset";

type ComposerAssetBrowserProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
  handleAddAd?: (asset: AssetConfig) => void;
  handleAddAds?: (assets: AssetConfig[]) => void;
  selectAdset?: any;
  defaultAssetsSelected?: AssetConfig[];
  assetCodes?: string[];
  workspaceCode?: string;
  adAccountId?: string;
};

// Composer-only asset browser clone. It keeps the legacy library URL/query
// contract isolated inside the dialog so global-chat routes don't need to
// carry workspace/ad-account/view query params.
export function ComposerAssetBrowser({
  open,
  setOpen,
  handleAddAd,
  selectAdset,
  handleAddAds,
  defaultAssetsSelected = [],
  assetCodes = [],
  workspaceCode: workspaceCodeProp,
  adAccountId: adAccountIdProp,
}: ComposerAssetBrowserProps) {
  const [tags, setTags] = useState<TagConfig[]>([]);
  const params = useSearchParams();
  const previousSearchRef = useRef<string | null>(null);

  const workspaceCode = workspaceCodeProp ?? params.get("workspaceCode") ?? "";
  const adAccountId = adAccountIdProp ?? params.get("adAccountId") ?? "";

  const { getListTags } = useApiTag();

  const fetchTags = useCallback(async () => {
    if (!workspaceCode) return;
    const responseData = await getListTags({ workspaceCode });
    setTags(responseData?.tags ?? []);
  }, [getListTags, workspaceCode]);

  useEffect(() => {
    if (!open) return;
    fetchTags();
  }, [open, fetchTags]);

  useEffect(() => {
    if (!open) return;
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (previousSearchRef.current === null) previousSearchRef.current = url.search;
    if (workspaceCode) url.searchParams.set("workspaceCode", workspaceCode);
    if (adAccountId) url.searchParams.set("adAccountId", adAccountId);
    if (!url.searchParams.get("view")) url.searchParams.set("view", "shared");
    if (!url.searchParams.get("page")) url.searchParams.set("page", "1");
    window.history.replaceState({}, "", url.toString());
  }, [open, workspaceCode, adAccountId]);

  useEffect(() => {
    if (open) return;
    if (typeof window === "undefined") return;
    if (previousSearchRef.current === null) return;
    const url = new URL(window.location.href);
    url.search = previousSearchRef.current;
    window.history.replaceState({}, "", url.toString());
    previousSearchRef.current = null;
  }, [open]);

  const handleDeployAdCreator = async () => {
    const url = `/fb/ad-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${assetCodes.join(",")}&open=selectAdsets`;
    window.open(url, "_blank");
  };

  const handleDeployAdsetCreator = async () => {
    const url = `/fb/adset-creator/?workspaceCode=${workspaceCode}&adAccountId=${adAccountId}&assets=${assetCodes.join(",")}&open=selectCampaigns`;
    window.open(url, "_blank");
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="items-between flex h-full max-w-[425px] flex-col justify-between sm:h-9/10 sm:max-w-9/10"
      >
        <DialogHeader>
          <DialogTitle>Media Browser</DialogTitle>
          <DialogDescription />
        </DialogHeader>
        <div className="grow">
          {!assetCodes.length && (
            <Header tags={tags} isBrowser selectAdset={selectAdset} handleClose={setOpen} />
          )}
          <ComposerGalleryAsset
            selectAdset={selectAdset}
            tags={tags}
            setTags={setTags}
            handleAddAd={handleAddAd}
            handleAddAds={handleAddAds}
            defaultAssetsSelected={defaultAssetsSelected}
            workspaceCode={workspaceCode || undefined}
            adAccountId={adAccountId || undefined}
            isBrowser
            handleClose={setOpen}
            assetCodes={assetCodes}
          />
        </div>
        {assetCodes.length > 0 && (
          <DialogFooter>
            <Button onClick={handleDeployAdCreator} className="px-4 py-2 transition">
              <SendIcon className="w-3 h-3" />
              Ad Creator
            </Button>
            <Button onClick={handleDeployAdsetCreator} className="px-4 py-2 transition">
              <SendIcon className="w-3 h-3" />
              Adset Creator
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
