"use client";
import { Suspense, useEffect, useState } from "react";

import { ConfigurationForm } from "./form";
import { Header } from "./header";


export const OptimizerSection = () => {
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
