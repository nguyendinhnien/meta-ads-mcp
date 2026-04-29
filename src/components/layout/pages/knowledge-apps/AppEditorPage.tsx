"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApiAppV2 } from "@/lib/hooks/use-api-app-v2";
import { useKeys } from "@/providers/keys-provider";
import type { App } from "@/lib/types/app";
import { AppEditor } from "./AppEditor";
import { VI_LABELS } from "./strings";

export function AppEditorPage({
  mode,
  appId,
}: {
  mode: "create" | "edit";
  appId?: string;
}) {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const isAdmin = userInfo?.permission?.admin === 1;

  const { getApp } = useApiAppV2();
  const [app, setApp] = useState<App | undefined>(undefined);
  const [loaded, setLoaded] = useState(mode === "create");

  useEffect(() => {
    if (mode !== "edit" || !appId) return;
    let cancelled = false;
    (async () => {
      const res = await getApp(appId);
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_load_error);
        setLoaded(true);
        return;
      }
      setApp(res.app);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId, mode]);

  if (!loaded) {
    return (
      <div className="p-6 text-muted-foreground">{VI_LABELS.btn_submitting}</div>
    );
  }

  if (mode === "edit" && !app) {
    return (
      <div className="p-6 text-muted-foreground">{VI_LABELS.toast_load_error}</div>
    );
  }

  return (
    <div className="px-4 py-3">
      <h1 className="px-2 text-xl font-bold">
        {mode === "create"
          ? VI_LABELS.page_title_new
          : VI_LABELS.page_title_edit}
      </h1>
      <AppEditor mode={mode} initial={app} isAdmin={isAdmin} />
    </div>
  );
}
