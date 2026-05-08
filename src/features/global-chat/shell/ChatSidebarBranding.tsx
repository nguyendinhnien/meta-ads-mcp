"use client";

import { useEffect, useState } from "react";
import { SparklesIcon } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useKeys } from "@/providers/keys-provider";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";
import { WorkspaceConfig } from "@/lib/types";

// Mounted in the /chat sidebar header. Two responsibilities:
// 1. Bootstrap workspace state from URL into keys (fetch list, sync active workspace).
//    /chat may be the first page after login, so downstream components need
//    keys.workspace populated even if no human-facing UI triggers it here.
// 2. Render the "UA Companion" branding row.
//
// Workspace/ad-account switching is intentionally hidden inside /chat — users
// pick those on /fb (or other tool pages) before opening the chat.
export function ChatSidebarBranding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceCode = searchParams.get("workspaceCode") ?? "";
  const { setKeys } = useKeys();
  const { getListWorkspaces } = useApiWorkspace();

  const [inited, setInited] = useState(false);

  useEffect(() => {
    if (!inited) setInited(true);
  }, [inited]);

  useEffect(() => {
    if (!inited) return;
    const fetchList = async () => {
      const responseData = await getListWorkspaces({ position: "team", limit: 9999 });
      const list: WorkspaceConfig[] = responseData?.workspaces
        ? responseData.workspaces.filter((w: WorkspaceConfig) => w.isActive)
        : [];
      list.sort((a, b) => (a.name === b.name ? 0 : a.name < b.name ? -1 : 1));

      if (workspaceCode === "") {
        const ws = list[0];
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
          const url = new URL(window.location.href);
          url.searchParams.set("workspaceCode", ws.workspaceCode);
          window.history.pushState({}, "", url.toString());
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      } else {
        const ws = list.find((w) => w.workspaceCode === workspaceCode);
        if (ws) {
          setKeys((prev) => ({ ...prev, workspace: ws }));
        } else {
          toast.error("No workspace found");
          router.push("/");
        }
      }
    };
    const id = setTimeout(fetchList, 1000);
    return () => clearTimeout(id);
  }, [inited, workspaceCode]);

  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <SparklesIcon className="h-4 w-4 text-primary shrink-0" />
      <span className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        UA Companion
      </span>
    </div>
  );
}
