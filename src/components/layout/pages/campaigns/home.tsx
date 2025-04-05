"use client";
import { useEffect, useState, Suspense } from "react";

import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "./SkeletonLoading";
// import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { ListCampaigns } from "./list";
import { Header } from "./header";

export const CampaignsSection = () => {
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

  // const userInfo = keys.userInfo;
  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;
  // console.log(adAccounts);

  const defaultId = adAccounts?.[0] ? adAccounts?.[0].id : "";
  const adAccountId = params.get("adAccountId") ?? "";
  const workspaceCode = params.get("workspaceCode") ?? "";

  useEffect(() => {
    if (adAccountId != "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("adAccountId", defaultId);
    window.history.pushState({}, "", url.toString());
  }, [adAccountId, defaultId]);

  useEffect(() => {
    if (workspaceCode == "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("workspaceCode", workspaceCode);
    window.history.pushState({}, "", url.toString());
  }, [workspaceCode]);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspaceCode) return;

  const isLoading = false;
  const defaultView = "list";

  if (adAccounts?.length == 0) {
    return (
      <div className="mt-10 text-center">
        <h1 className="text-2xl font-bold">No ad account found</h1>
        <p className="mt-2 text-gray-500">Please add an ad account to continue</p>
      </div>
    );
  }

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header />

          {(keys.options?.campaigns?.layout == "list" || defaultView == "list") && (
            <ListCampaigns />
          )}
          {/* {keys.options?.campaigns?.layout=="board" && <BoardCampaigns />} */}
        </>
      )}
    </>
  );
}
