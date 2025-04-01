"use client";
import { useEffect, useState, Suspense } from "react";

import { useSearchParams } from "next/navigation";
import { ConfigurationForm } from "./form";
import { Header } from "./header";

import { useKeys } from "@/providers/keys-provider";

export const ConfigurationSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  // const searchParams = useSearchParams();
  // const params = new URLSearchParams(searchParams.toString());
  // const workspaceCode = params.get("workspaceCode") ?? "";

  /* useEffect(() => {
    if (workspaceCode == "") return;
    const url = new URL(window.location.href);
    url.searchParams.set("workspaceCode", workspaceCode);
    window.history.pushState({}, "", url.toString());
  }, [workspaceCode]); */

  const { keys } = useKeys();

  const [inited, setInited] = useState(false);
  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  if (!inited) return;

  const isLoading = false;

  return (
    <>
      {isLoading ? (
        <></>
      ) : (
        <>
          <Header />
          <ConfigurationForm />
        </>
      )}
    </>
  );
}
