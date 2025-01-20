"use client";
import { useEffect, useState, Suspense } from "react";

import { SkeletonLoading } from "@/components/layout/pages/workspace/SkeletonLoading";
import { Header } from "@/components/layout/pages/workspace/header";
import { Board } from "@/components/layout/pages/workspace/board";
import { useSearchParams } from "next/navigation";
import { useKeys } from "@/providers/keys-provider";

export const WorkspaceSection = () => {
  return (
    <Suspense>
      <BoardComponent />
    </Suspense>
  );
};

function BoardComponent() {
  const {keys,  } = useKeys();

  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());

  const id = params.get("id") ?? "";

  /* const options = useMemo(() => {
    return {
      tab, channel: Number(channel), id,offer_id,provider,deep_link,notification
    };
  }, []); */

  /* useEffect(() => {

  }, []);
  */


  const isLoading = false;

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);
  if (!inited) return;

  return (
    <>
      {isLoading ? (
        <>
          <SkeletonLoading />
        </>
      ) : (
        <>
          <Header id={id}/>

          {keys.options.workspace.layout=="board" && <Board id={id} />}
          {keys.options.workspace.layout=="files" && <div>Files</div>}
        </>
      )}
    </>
  );
}
