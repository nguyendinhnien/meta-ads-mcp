"use client";
import { useEffect, useState, Suspense } from "react";

import { SkeletonLoading } from "./SkeletonLoading";
import { GalleryAsset } from "./gallery";
import { Header } from "./header";

import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

export const AssetLibrarySection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const { keys } = useKeys();

  const userInfo = keys.userInfo;

  const adAccounts = userInfo?.manageAdAccounts;

  const defaultId = adAccounts?.[0].id ?? "";
  const adId = params.get("adId") ?? "";

  /* useEffect(() => {
    if (adId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adId, defaultId]); */

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;

  const isLoading = false;
  const defaultView = "list";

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
          <Header />
          <GalleryAsset />
        </>
      )}
    </>
  );
}
