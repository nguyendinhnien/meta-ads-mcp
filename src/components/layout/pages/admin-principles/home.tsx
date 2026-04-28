"use client";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { useKeys } from "@/providers/keys-provider";
import type { Principle, PrincipleDomain } from "@/lib/types/principle";
import { PrinciplesHeader } from "./header";
import { PrinciplesList } from "./list";
import { VI_LABELS } from "./strings";

export const PrinciplesAdminSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const { isLoading, isError, getPrinciples } = useApiPrinciple();

  const [principles, setPrinciples] = useState<Principle[]>([]);
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState<PrincipleDomain | undefined>(undefined);

  useEffect(() => {
    if (!userInfo) return;
    let cancelled = false;
    (async () => {
      const res = await getPrinciples({
        domain,
        q: search.trim() || undefined,
      });
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_error_generic);
        setPrinciples([]);
        return;
      }
      setPrinciples(res.principles ?? []);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, domain, userInfo?.userCode]);

  if (!userInfo?.permission || userInfo.permission.admin !== 1) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">403</h1>
          <p className="text-lg">You do not have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <PrinciplesHeader
        search={search}
        domain={domain}
        onSearchChange={setSearch}
        onDomainChange={setDomain}
      />
      <PrinciplesList
        principles={principles}
        isLoading={isLoading}
        isError={isError}
      />
    </>
  );
}
