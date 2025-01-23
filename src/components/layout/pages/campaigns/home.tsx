"use client";
import { useEffect, useState, Suspense } from "react";

import { SkeletonLoading } from "./SkeletonLoading";
import { Header } from "./header";
import { ListCampaigns } from "./list";
import { BoardCampaigns } from "./board";

import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";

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
  const id = params.get("id") ?? "";

  const userInfo = keys.userInfo;


  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  if (!inited) return;

  const isLoading = false;

  const defaultView = "list";

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header id={id}/>

          {(keys.options?.campaigns?.layout=="list" || defaultView=="list") && <ListCampaigns id={id} />}
          {keys.options?.campaigns?.layout=="board" && <BoardCampaigns id={id} />}
        </>
      )}
    </>
  );
}
