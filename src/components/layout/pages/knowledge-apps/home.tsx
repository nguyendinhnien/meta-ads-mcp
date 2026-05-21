"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useApiAppV2 } from "@/lib/hooks/use-api-app-v2";
import { useKeys } from "@/providers/keys-provider";
import type { App } from "@/lib/types/app";
import {
  canManageKnowledgeApps,
  computeScopedAppNames,
} from "@/lib/utils/scoped-app-names";
import { AppsHeader } from "./header";
import { AppsList } from "./list";
import { VI_LABELS } from "./strings";

type ActiveFilter = "all" | "true" | "false";
type ScopeFilter = "all" | "mine";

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
  const canManageApps = canManageKnowledgeApps(userInfo);

  const { isLoading, isError, listApps } = useApiAppV2();

  const [apps, setApps] = useState<App[]>([]);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<ActiveFilter>("all");
  const [scope, setScope] = useState<ScopeFilter>("all");

  // Game-level slugs the user can act on. Used for the "Bạn quản lý" badge,
  // sort-priority, and the optional "Chỉ scope của tôi" filter. Logic shared
  // with the sidebar count badges via computeScopedAppNames.
  const scopedAppNames = useMemo(
    () => computeScopedAppNames(keys),
    [
      keys?.games,
      keys?.workspace?.manageGames,
      keys?.userInfo?.manageGames,
      keys?.userInfo?.permission?.admin,
      keys?.userInfo?.governanceRole,
    ],
  );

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
    const filtered = apps.filter((a) => {
      if (active !== "all" && String(a.active) !== active) return false;
      if (q && !a.appName.toLowerCase().includes(q)) return false;
      if (scope === "mine" && !scopedAppNames.has(a.appName)) return false;
      return true;
    });
    // Stable sort: in-scope rows first so user sees what they can act on at the top.
    return [...filtered].sort((a, b) => {
      const am = scopedAppNames.has(a.appName) ? 1 : 0;
      const bm = scopedAppNames.has(b.appName) ? 1 : 0;
      return bm - am;
    });
  }, [apps, search, active, scope, scopedAppNames]);

  const hasFilter =
    search.trim().length > 0 || active !== "all" || scope !== "all";

  return (
    <>
      <AppsHeader
        search={search}
        active={active}
        scope={scope}
        canCreate={canManageApps}
        onSearchChange={setSearch}
        onActiveChange={setActive}
        onScopeChange={setScope}
      />
      <AppsList
        apps={filteredApps}
        scopedAppNames={scopedAppNames}
        isLoading={isLoading}
        isError={isError}
        hasFilter={hasFilter}
      />
    </>
  );
}
