"use client";
import { useEffect, useState, Suspense, useCallback } from "react";

import { useApiUser } from "@/lib/hooks/use-api-user";
import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "./SkeletonLoading";
// import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { UserConfig } from "@/lib/types";
import { ListUsers } from "./list";
import { Header } from "./header";

export const UsersSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  /* const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString()); */
  const { keys } = useKeys();

  const [rand, setRand] = useState(0);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  const userInfo = keys?.userInfo;

  if (!userInfo) return;

  const workspace = keys?.workspace;
  console.log("workspace", workspace);

  // Get permission user for this workspace
  const role = userInfo?.workspaces?.find((w) => w.workspaceCode == workspace?.workspaceCode)?.role ?? "";
  const allowManageUsers = userInfo?.permission?.admin > 0 || role == "approverL1" || role == "approverL2";

  if (allowManageUsers === false) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">403</h1>
            <p className="text-lg">You do not have permission to access this page.</p>
        </div>
      </div>
    );
  }

  const isLoadingUI = false;

  const triggerRefresh = () => {
    setRand(Math.random());
  };

  return (
    <>
      {isLoadingUI ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header triggerRefresh={triggerRefresh} />

          <ListUsers rand={rand} triggerRefresh={triggerRefresh} />
        </>
      )}
    </>
  );
}
