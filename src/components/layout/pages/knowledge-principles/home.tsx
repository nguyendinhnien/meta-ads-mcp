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
  const [showArchived, setShowArchived] = useState(false);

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

  // Client-side filter — BE returns the unified list (active + archived);
  // hide archived by default so the working set stays focused. Future
  // optimization: BE adds an `include_archived` query param so the filter
  // happens server-side once volume grows.
  const visiblePrinciples = showArchived
    ? principles
    : principles.filter((p) => p.status !== "archived");

  return (
    <>
      <PrinciplesHeader
        search={search}
        domain={domain}
        showArchived={showArchived}
        onSearchChange={setSearch}
        onDomainChange={setDomain}
        onShowArchivedChange={setShowArchived}
      />
      <PrinciplesList
        principles={visiblePrinciples}
        isLoading={isLoading}
        isError={isError}
      />
    </>
  );
}
