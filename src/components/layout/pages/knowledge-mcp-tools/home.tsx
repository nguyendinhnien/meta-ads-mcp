"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useApiMcpTools } from "@/lib/hooks/use-api-mcp-tools";
import { useKeys } from "@/providers/keys-provider";
import type { McpTool } from "@/lib/types/mcp-tool";
import { McpToolsHeader, type GroupFilter } from "./header";
import { McpToolsList } from "./list";
import { VI_LABELS } from "./strings";

export const McpToolsHomeSection = () => {
  return (
    <Suspense>
      <MainComponent />
    </Suspense>
  );
};

function isMockEnabled() {
  return process.env.NEXT_PUBLIC_MCP_TOOLS_MOCK === "1";
}

function MainComponent() {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;

  const { isLoading, isError, listMcpTools } = useApiMcpTools();

  const [tools, setTools] = useState<McpTool[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<GroupFilter>("all");

  useEffect(() => {
    if (!userInfo) return;
    let cancelled = false;
    (async () => {
      const res = await listMcpTools();
      if (cancelled) return;
      if ("error" in res && res.error) {
        toast.error(res.error || VI_LABELS.toast_error_generic);
        setTools([]);
        return;
      }
      setTools(res.tools ?? []);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo?.userCode]);

  const counts = useMemo(() => {
    return {
      all: tools.length,
      analysis: tools.filter((t) => t.group === "analysis").length,
      metric: tools.filter((t) => t.group === "metric").length,
    } as Record<GroupFilter, number>;
  }, [tools]);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tools.filter((t) => {
      if (selectedGroup !== "all" && t.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [tools, search, selectedGroup]);

  return (
    <>
      {isMockEnabled() ? (
        <div className="bg-amber-100 px-4 py-2 text-xs text-amber-900">
          {VI_LABELS.mock_banner}
        </div>
      ) : null}
      <McpToolsHeader
        search={search}
        selectedGroup={selectedGroup}
        counts={counts}
        onSearchChange={setSearch}
        onGroupChange={setSelectedGroup}
      />
      <McpToolsList
        tools={filteredTools}
        isLoading={isLoading}
        isError={isError}
        hasFilter={search.trim().length > 0 || selectedGroup !== "all"}
      />
    </>
  );
}
