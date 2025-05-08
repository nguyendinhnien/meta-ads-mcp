"use client";
import { useEffect, useState, Suspense } from "react";

import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "./SkeletonLoading";
// import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { ListActivities } from "./list";
import { Header } from "./header";

export const ActivitiesSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const searchParams = useSearchParams();
  const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]);
  const { keys } = useKeys();

  const userInfo = keys.userInfo;

  // const adAccounts = userInfo?.manageAdAccounts;
  const workspace = keys.workspace;
  const adAccounts = workspace?.manageAdAccounts;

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

  const [rand, setRand] = useState(0);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!workspaceCode) return;

  const isLoading = false;

  const triggerRefresh = () => {
    setRand(Math.random());
  };

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header triggerRefresh={triggerRefresh} />

          <ListActivities rand={rand} triggerRefresh={triggerRefresh} />
        </>
      )}
    </>
  );
}
