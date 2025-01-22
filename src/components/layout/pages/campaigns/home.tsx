"use client";
import { useEffect, useState, Suspense } from "react";

import { SkeletonLoading } from "@/components/layout/pages/campaign-clone/SkeletonLoading";
import { Header } from "@/components/layout/pages/campaign-clone/header";
import { Clone } from "@/components/layout/pages/campaign-clone/clone";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";

export const CampaignsSection = () => {
  return (
    <Suspense>
      <BoardComponent />
    </Suspense>
  );
};

function BoardComponent() {

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const { keys } = useKeys();
  // const id = params.get("id") ?? "";

  const userInfo = keys.userInfo;


  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  if (!inited) return;

  console.log(userInfo);

  return (
    <>
      Hello {userInfo?.userCode}
    </>
  );
}
