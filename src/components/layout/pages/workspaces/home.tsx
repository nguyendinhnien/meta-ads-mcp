"use client";
import { useEffect, useState, Suspense } from "react";

import { useKeys } from "@/providers/keys-provider";
import { SkeletonLoading } from "./SkeletonLoading";
// import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { ListWorkspaces } from "./list";
import { Header } from "./header";

export const WorkspacesSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  /* const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString()); */

  const [rand, setRand] = useState(0);

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;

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

          <ListWorkspaces rand={rand} triggerRefresh={triggerRefresh} />
        </>
      )}
    </>
  );
}
