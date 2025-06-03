"use client";
import { useEffect, useState, Suspense, useRef } from "react";

import { useSearchParams } from "next/navigation";
import { ConfigurationForm } from "./form";
import { Header } from "./header";

import { useKeys } from "@/providers/keys-provider";

export const SettingsSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {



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
