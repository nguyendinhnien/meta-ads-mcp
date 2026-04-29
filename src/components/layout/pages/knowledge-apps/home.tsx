"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useApiAppV2 } from "@/lib/hooks/use-api-app-v2";
import { useKeys } from "@/providers/keys-provider";
import type { App } from "@/lib/types/app";
import { AppsHeader } from "./header";
import { AppsList } from "./list";
import { VI_LABELS } from "./strings";

type ActiveFilter = "all" | "true" | "false";

export const AppsAdminSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function MainComponent() {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const isAdmin = userInfo?.permission?.admin === 1;

  const { isLoading, isError, listApps } = useApiAppV2();

  const [apps, setApps] = useState<App[]>([]);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<ActiveFilter>("all");

  useEffect(() => {
    if (!userInfo) return;
    let cancelled = false;
    (async () => {
      const res = await listApps();
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_error_generic);
        setApps([]);
        return;
      }
      setApps(res.apps ?? []);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo?.userCode]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (active !== "all" && String(a.active) !== active) return false;
      if (q && !a.appName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [apps, search, active]);

  const hasFilter = search.trim().length > 0 || active !== "all";

  return (
    <>
      <AppsHeader
        search={search}
        active={active}
        canCreate={isAdmin}
        onSearchChange={setSearch}
        onActiveChange={setActive}
      />
      <AppsList
        apps={filteredApps}
        isLoading={isLoading}
        isError={isError}
        hasFilter={hasFilter}
      />
    </>
  );
}
