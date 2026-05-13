"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { addDays } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FilterBar from "@/components/layout/pages/dashboard/FilterBar";
import PerformanceDetails from "@/components/layout/pages/dashboard/PerformanceDetails";
import UAOverallSection from "@/components/layout/pages/dashboard/UAOverallSection";
import SmartCreativeAnalysis from "./components/SmartCreativeAnalysis";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";

type Filters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
};

const SMART_DASHBOARD_FILTERS_KEY = "smart_dashboard_filters_v1";
const SMART_CREATIVE_INSTANCES_KEY = "smart_dashboard_creative_instances_v1";
const MAX_CREATIVE_INSTANCES = 10;
const CREATIVE_INSTANCE_NAME_PREFIX = "Campaign Insights";

type CreativeInstance = {
  id: string;
  name: string;
  workspaceCode: string;
  adAccountId: string;
};

function getCreativeInstanceName(order: number): string {
  return `${CREATIVE_INSTANCE_NAME_PREFIX} ${order}`;
}

function getDefaultCreativeInstances(): CreativeInstance[] {
  return [
    {
      id: "default",
      name: getCreativeInstanceName(1),
      workspaceCode: "",
      adAccountId: "",
    },
  ];
}

function getNextCreativeInstanceName(instances: CreativeInstance[]): string {
  const usedNames = new Set(instances.map((item) => item.name.trim().toLowerCase()));
  let order = 1;
  while (usedNames.has(getCreativeInstanceName(order).toLowerCase())) {
    order += 1;
  }
  return getCreativeInstanceName(order);
}

function getDefaultDateRange(): DateRange {
  return { from: addDays(new Date(), -14), to: new Date() };
}

function loadStoredFilters(): Pick<Filters, "game" | "geo" | "platform"> {
  if (typeof window === "undefined") {
    return { game: "", geo: "", platform: "" };
  }
  try {
    const raw = window.localStorage.getItem(SMART_DASHBOARD_FILTERS_KEY);
    if (!raw) return { game: "", geo: "", platform: "" };
    const parsed = JSON.parse(raw) as Partial<Record<"game" | "geo" | "platform", unknown>>;
    return {
      game: typeof parsed.game === "string" ? parsed.game : "",
      geo: typeof parsed.geo === "string" ? parsed.geo : "",
      platform: typeof parsed.platform === "string" ? parsed.platform : "",
    };
  } catch {
    return { game: "", geo: "", platform: "" };
  }
}

function loadStoredCreativeInstances(): CreativeInstance[] {
  if (typeof window === "undefined") {
    return getDefaultCreativeInstances();
  }
  try {
    const raw = window.localStorage.getItem(SMART_CREATIVE_INSTANCES_KEY);
    if (!raw) return getDefaultCreativeInstances();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return getDefaultCreativeInstances();
    }

    const normalized: CreativeInstance[] = [];
    for (const item of parsed) {
      // Backward compatibility: older shape was string[] of ids.
      if (typeof item === "string" && item.trim() !== "") {
        normalized.push({ id: item, name: "", workspaceCode: "", adAccountId: "" });
        continue;
      }
      if (!item || typeof item !== "object") continue;
      const candidate = item as Partial<CreativeInstance>;
      const id = typeof candidate.id === "string" && candidate.id.trim() !== "" ? candidate.id : null;
      if (!id) continue;
      normalized.push({
        id,
        name: typeof candidate.name === "string" ? candidate.name : "",
        workspaceCode: typeof candidate.workspaceCode === "string" ? candidate.workspaceCode : "",
        adAccountId: typeof candidate.adAccountId === "string" ? candidate.adAccountId : "",
      });
    }

    if (normalized.length === 0) {
      return getDefaultCreativeInstances();
    }
    return normalized.map((item, index) => ({
      ...item,
      name: item.name.trim() || getCreativeInstanceName(index + 1),
    }));
  } catch {
    return getDefaultCreativeInstances();
  }
}

export function SmartDashboardPage() {
  const { getListWorkspaces } = useApiWorkspace();
  const {
    selectedWorkspaceCode,
    selectedAdAccountId,
  } = useV2Scope();
  const [workspaceNameByCode, setWorkspaceNameByCode] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<Filters>(() => {
    const stored = loadStoredFilters();
    return {
      game: stored.game,
      geo: stored.geo,
      platform: stored.platform,
      channel: "",
    };
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>(getDefaultDateRange);
  const [creativeInstances, setCreativeInstances] = useState<CreativeInstance[]>(
    loadStoredCreativeInstances,
  );
  const pageScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const previousCreativeCountRef = useRef<number>(creativeInstances.length);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    setDateRange((prev) => (prev ? { ...prev } : undefined));
  };

  const handleCloneCreative = (sourceId: string) => {
    if (creativeInstances.length >= MAX_CREATIVE_INSTANCES) {
      toast.error(`Maximum ${MAX_CREATIVE_INSTANCES} cards allowed`);
      return;
    }
    setCreativeInstances((prev) => {
      const source = prev.find((item) => item.id === sourceId) ?? prev[0];
      const maxCloneIndex = prev.reduce((max, item) => {
        if (!item.id.startsWith("clone-")) return max;
        const n = Number(item.id.slice("clone-".length));
        if (Number.isNaN(n)) return max;
        return Math.max(max, n);
      }, 1);
      return [
        ...prev,
        {
          id: `clone-${maxCloneIndex + 1}`,
          name: getNextCreativeInstanceName(prev),
          workspaceCode: source?.workspaceCode || selectedWorkspaceCode || "",
          adAccountId: source?.adAccountId || selectedAdAccountId || "",
        },
      ];
    });
  };

  const handleRenameCreative = (id: string, nextNameRaw: string) => {
    const nextName = nextNameRaw.trim();
    if (!nextName) {
      toast.error("Card name cannot be empty");
      return;
    }
    setCreativeInstances((prev) => {
      const duplicated = prev.some(
        (item) => item.id !== id && item.name.trim().toLowerCase() === nextName.toLowerCase(),
      );
      if (duplicated) {
        toast.error("Card name already exists");
        return prev;
      }
      return prev.map((item) => (item.id === id ? { ...item, name: nextName } : item));
    });
  };

  const handleRemoveCreative = (id: string) => {
    setCreativeInstances((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((item) => item.id !== id);
      return next.length > 0 ? next : prev;
    });
  };

  const handleChangeCreativeScope = (id: string, workspaceCode: string, adAccountId: string) => {
    if (!workspaceCode || !adAccountId) return;
    setCreativeInstances((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, workspaceCode, adAccountId }
          : item,
      ),
    );
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SMART_DASHBOARD_FILTERS_KEY,
        JSON.stringify({
          game: filters.game,
          geo: filters.geo,
          platform: filters.platform,
        }),
      );
    } catch {
      // Ignore storage write failures (private mode / disabled storage)
    }
  }, [filters.game, filters.geo, filters.platform]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SMART_CREATIVE_INSTANCES_KEY,
        JSON.stringify(creativeInstances),
      );
    } catch {
      // Ignore storage write failures
    }
  }, [creativeInstances]);

  useEffect(() => {
    const previousCount = previousCreativeCountRef.current;
    if (creativeInstances.length > previousCount) {
      const newestInstance = creativeInstances[creativeInstances.length - 1];
      toast.success(`${newestInstance?.name || "Campaign Insights"} created`);
      requestAnimationFrame(() => {
        const container = pageScrollContainerRef.current;
        if (!container) return;
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      });
    }
    previousCreativeCountRef.current = creativeInstances.length;
  }, [creativeInstances]);

  useEffect(() => {
    if (!selectedWorkspaceCode && !selectedAdAccountId) return;
    setCreativeInstances((prev) =>
      prev.map((item) => ({
        ...item,
        workspaceCode: item.workspaceCode || selectedWorkspaceCode || "",
        adAccountId: item.adAccountId || selectedAdAccountId || "",
      })),
    );
  }, [selectedWorkspaceCode, selectedAdAccountId]);

  useEffect(() => {
    let active = true;
    const fetchWorkspaceNames = async () => {
      const response = await getListWorkspaces({ position: "team", limit: 9999 });
      if (!active || !response?.workspaces || !Array.isArray(response.workspaces)) return;
      const mapping: Record<string, string> = {};
      for (const workspace of response.workspaces) {
        if (!workspace?.workspaceCode) continue;
        mapping[workspace.workspaceCode] = workspace.name || workspace.workspaceCode;
      }
      setWorkspaceNameByCode(mapping);
    };
    fetchWorkspaceNames();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div ref={pageScrollContainerRef} className="overflow-auto h-full">
      <div className="flex items-center justify-between px-6 pt-6 pb-4">
        <h1 className="text-xl font-semibold">Smart Dashboard</h1>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/overview">
            <ArrowUpRightIcon className="h-4 w-4 mr-1.5" />
            Full Dashboard
          </Link>
        </Button>
      </div>
      <div className="sticky top-0 z-40 border-b border-border/40 bg-background/95 px-6 py-2 backdrop-blur-sm">
        <FilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onRefresh={handleRefresh}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />
      </div>
      <div className="px-6 pt-3 pb-6">
        <Tabs defaultValue="custom-analysis" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="custom-analysis">Campaign Insights</TabsTrigger>
            <TabsTrigger value="performance">Performance Details</TabsTrigger>
            <TabsTrigger value="ua-overall">UA Overall</TabsTrigger>
          </TabsList>

          <TabsContent value="custom-analysis" className="mt-0">
            {creativeInstances.map((instance) => (
              <SmartCreativeAnalysis
                key={instance.id}
                instanceId={instance.id}
                displayName={instance.name}
                filters={filters}
                dateRange={dateRange}
                scopeWorkspaceCode={instance.workspaceCode}
                scopeAdAccountId={instance.adAccountId}
                onClone={handleCloneCreative}
                onDelete={handleRemoveCreative}
                onRename={handleRenameCreative}
                onScopeChange={handleChangeCreativeScope}
                workspaceNameByCode={workspaceNameByCode}
                canDelete={creativeInstances.length > 1}
                canClone={creativeInstances.length < MAX_CREATIVE_INSTANCES}
              />
            ))}
          </TabsContent>

          <TabsContent value="performance" className="mt-0">
            <PerformanceDetails filters={filters} dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="ua-overall" className="mt-0">
            <UAOverallSection filters={filters} dateRange={dateRange} apiVariant="v2" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
