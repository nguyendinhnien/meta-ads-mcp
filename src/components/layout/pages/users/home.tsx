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
  const { isLoading, isError, getUsers } = useApiUser();

  const userInfo = keys.userInfo;

  const [rand, setRand] = useState(0);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;
  if (!userInfo?.permission || userInfo?.permission?.admin !== 1) {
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
