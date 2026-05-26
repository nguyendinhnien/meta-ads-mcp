"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { addDays } from "date-fns";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UAOverallSection from "@/components/layout/pages/dashboard/UAOverallSection";
import { useV2Scope } from "@/features/v2-scope/use-v2-scope";
import SmartFilterBar from "./components/SmartFilterBar";
import SmartCreativeAnalysis from "./components/SmartCreativeAnalysis";
import SmartPerformanceDetails from "./components/SmartPerformanceDetails";
import {
  resolveSmartDashboardAdAccounts,
  type SmartDashboardAdAccountResolution,
} from "./scope-resolution";

type Filters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
};

const SMART_DASHBOARD_FILTERS_KEY = "smart_dashboard_filters_v1";
const SMART_CREATIVE_INSTANCES_KEY = "smart_dashboard_creative_instances_v1";
const SMART_DASHBOARD_PERF_ACCOUNTS_KEY = "smart_dashboard_perf_accounts_v1";
const MAX_CREATIVE_INSTANCES = 10;
const CREATIVE_INSTANCE_NAME_PREFIX = "Custom Analysis";

type DashboardTabValue = "ua-overall" | "performance" | "custom-analysis" | "insight";

const SMART_DASHBOARD_FLOW: Array<{
  value: DashboardTabValue;
  step: string;
  label: string;
  hint: string;
}> = [
  { value: "ua-overall", step: "1", label: "UA Overall", hint: "Health check" },
  { value: "performance", step: "2", label: "Performance Details", hint: "Break down data" },
  { value: "custom-analysis", step: "3", label: "Custom Analysis", hint: "Diagnose drivers" },
  { value: "insight", step: "4", label: "Recommendations", hint: "Take action" },
];

function FlowTabLabel({
  step,
  label,
  hint,
}: {
  step: string;
  label: string;
  hint: string;
}) {
  return (
    <span className="flex items-center gap-2 text-left">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border bg-background text-[11px] font-semibold">
        {step}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span>{label}</span>
        <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>
      </span>
    </span>
  );
}

function FlowNextAction({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <div className="mt-4 flex justify-end border-t border-border/50 pt-4">
      <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={onClick}>
        {label}
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

type CreativeInstance = {
  id: string;
  name: string;
  // Per-card ad-account selection. Smart Dashboard now enforces single
  // selection per card.
  selectedAdAccountIds?: string[];
};

function getCreativeInstanceName(order: number): string {
  return `${CREATIVE_INSTANCE_NAME_PREFIX} ${order}`;
}

function getDefaultCreativeInstances(): CreativeInstance[] {
  return [
    {
      id: "default",
      name: getCreativeInstanceName(1),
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
      // Backward compatibility: older shapes were string[] of ids, or objects
      // with workspaceCode/adAccountId fields (now scoped at page level).
      if (typeof item === "string" && item.trim() !== "") {
        normalized.push({ id: item, name: "" });
        continue;
      }
      if (!item || typeof item !== "object") continue;
      const candidate = item as Partial<CreativeInstance>;
      const id = typeof candidate.id === "string" && candidate.id.trim() !== "" ? candidate.id : null;
      if (!id) continue;
      const ids = Array.isArray(candidate.selectedAdAccountIds)
        ? candidate.selectedAdAccountIds
          .filter((v): v is string => typeof v === "string" && v.length > 0)
        : undefined;
      normalized.push({
        id,
        name: typeof candidate.name === "string" ? candidate.name : "",
        ...(ids ? { selectedAdAccountIds: ids } : {}),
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
  const [activeTab, setActiveTab] = useState<DashboardTabValue>("ua-overall");
  const [creativeInstances, setCreativeInstances] = useState<CreativeInstance[]>(
    loadStoredCreativeInstances,
  );
  const pageScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const previousCreativeCountRef = useRef<number>(creativeInstances.length);

  // Option list for the ad-account chip popover. When a specific game is
  // picked in FilterBar, narrow the list to accounts whose workspace manages
  // that game — chips outside the active scope are noise (BE filters by
  // app_name anyway so they'd return empty data for the picked game).
  //
  // `allGameOptions` covers every game across every workspace (vs the
  // scoped `gameOptions` which only returns games of the currently selected
  // workspace and would shrink to [] in cross-workspace mode).
  const { adAccountOptionsByWorkspace, allGameOptions } = useV2Scope();
  const adAccountResolution = useMemo<SmartDashboardAdAccountResolution>(
    () =>
      resolveSmartDashboardAdAccounts({
        gameName: filters.game,
        allGameOptions,
        adAccountOptionsByWorkspace,
      }),
    [adAccountOptionsByWorkspace, allGameOptions, filters.game],
  );
  const availableAdAccounts = adAccountResolution.accounts;
  const availableAdAccountIds = useMemo(
    () => availableAdAccounts.map((a) => a.id),
    [availableAdAccounts],
  );

  // Resolve effective per-card selection: intersect the cached selection with
  // currently visible accounts so a stored id from another game doesn't leak
  // into the active scope. Always keep selected accounts whenever options are available.
  const resolveEffectiveSelection = useCallback(
    (stored: string[] | undefined) => {
      if (availableAdAccountIds.length === 0) return [];
      if (!stored || stored.length === 0) return availableAdAccountIds;
      const intersect = stored.filter((id) => availableAdAccountIds.includes(id));
      return intersect.length > 0 ? intersect : availableAdAccountIds;
    },
    [availableAdAccountIds],
  );

  const handleCardAdAccountsChange = useCallback((instanceId: string, ids: string[]) => {
    setCreativeInstances((prev) =>
      prev.map((item) =>
        item.id === instanceId
          ? { ...item, selectedAdAccountIds: ids }
          : item,
      ),
    );
  }, []);

  // Performance Details tab — page-level selection state (single account),
  // cached in its own localStorage key.
  const [perfSelectedAdAccountIds, setPerfSelectedAdAccountIds] = useState<string[] | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(SMART_DASHBOARD_PERF_ACCOUNTS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      const ids = parsed.filter((v): v is string => typeof v === "string" && v.length > 0);
      return ids.length > 0 ? ids : null;
    } catch {
      return null;
    }
  });
  const isInitialLoadRef = useRef(true);
  const lastAvailableIdsRef = useRef<string[]>([]);
  useEffect(() => {
    const isSameList =
      availableAdAccountIds.length === lastAvailableIdsRef.current.length &&
      availableAdAccountIds.every((id) => lastAvailableIdsRef.current.includes(id));

    if (!isSameList) {
      if (isInitialLoadRef.current) {
        isInitialLoadRef.current = false;
        if (perfSelectedAdAccountIds === null && availableAdAccountIds.length > 0) {
          setPerfSelectedAdAccountIds(availableAdAccountIds);
        }
      } else {
        setPerfSelectedAdAccountIds(availableAdAccountIds);
        setCreativeInstances((prev) =>
          prev.map((item) => ({ ...item, selectedAdAccountIds: availableAdAccountIds })),
        );
      }
      lastAvailableIdsRef.current = availableAdAccountIds;
    }
  }, [availableAdAccountIds, perfSelectedAdAccountIds]);
  useEffect(() => {
    if (perfSelectedAdAccountIds === null) return;
    try {
      window.localStorage.setItem(
        SMART_DASHBOARD_PERF_ACCOUNTS_KEY,
        JSON.stringify(perfSelectedAdAccountIds),
      );
    } catch {
      // Ignore quota / disabled storage
    }
  }, [perfSelectedAdAccountIds]);

  const handlePerformanceAdAccountChange = useCallback((ids: string[]) => {
    setPerfSelectedAdAccountIds(ids);
  }, []);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    setDateRange((prev) => (prev ? { ...prev } : undefined));
  };

  const handleCloneCreative = () => {
    if (creativeInstances.length >= MAX_CREATIVE_INSTANCES) {
      toast.error(`Maximum ${MAX_CREATIVE_INSTANCES} cards allowed`);
      return;
    }
    setCreativeInstances((prev) => {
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
      toast.success(`${newestInstance?.name || "Custom Analysis"} created`);
      requestAnimationFrame(() => {
        const container = pageScrollContainerRef.current;
        if (!container) return;
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      });
    }
    previousCreativeCountRef.current = creativeInstances.length;
  }, [creativeInstances]);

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
        <SmartFilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onRefresh={handleRefresh}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />
      </div>
      <div className="px-6 pt-3 pb-6">
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as DashboardTabValue)}
          className="w-full"
        >
          <TabsList className="mb-4 h-auto flex-wrap items-stretch justify-start gap-1">
            {SMART_DASHBOARD_FLOW.map((item) => (
              <TabsTrigger
                key={item.value}
                value={item.value}
                className="h-auto justify-start px-3 py-2"
              >
                <FlowTabLabel step={item.step} label={item.label} hint={item.hint} />
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="custom-analysis" className="mt-0">
            {creativeInstances.map((instance) => (
              <SmartCreativeAnalysis
                key={instance.id}
                instanceId={instance.id}
                displayName={instance.name}
                surface="analysis"
                filters={filters}
                dateRange={dateRange}
                onClone={handleCloneCreative}
                onDelete={handleRemoveCreative}
                onRename={handleRenameCreative}
                canDelete={creativeInstances.length > 1}
                canClone={creativeInstances.length < MAX_CREATIVE_INSTANCES}
                availableAdAccounts={availableAdAccounts}
                adAccountResolution={adAccountResolution}
                selectedAdAccountIds={resolveEffectiveSelection(instance.selectedAdAccountIds)}
                onAdAccountsChange={(ids) => handleCardAdAccountsChange(instance.id, ids)}
              />
            ))}
            <FlowNextAction label="View Recommendations" onClick={() => setActiveTab("insight")} />
          </TabsContent>

          <TabsContent value="insight" className="mt-0">
            {creativeInstances.map((instance) => (
              <SmartCreativeAnalysis
                key={instance.id}
                instanceId={instance.id}
                displayName={instance.name}
                surface="insight"
                autoRunInsight
                filters={filters}
                dateRange={dateRange}
                availableAdAccounts={availableAdAccounts}
                adAccountResolution={adAccountResolution}
                selectedAdAccountIds={resolveEffectiveSelection(instance.selectedAdAccountIds)}
                onAdAccountsChange={(ids) => handleCardAdAccountsChange(instance.id, ids)}
              />
            ))}
          </TabsContent>

          <TabsContent value="performance" className="mt-0">
            <SmartPerformanceDetails
              filters={filters}
              dateRange={dateRange}
              availableAdAccounts={availableAdAccounts}
              adAccountResolution={adAccountResolution}
              selectedAdAccountIds={resolveEffectiveSelection(perfSelectedAdAccountIds ?? undefined)}
              onAdAccountsChange={handlePerformanceAdAccountChange}
            />
            <FlowNextAction
              label="Review Custom Analysis"
              onClick={() => setActiveTab("custom-analysis")}
            />
          </TabsContent>

          <TabsContent value="ua-overall" className="mt-0">
            <UAOverallSection filters={filters} dateRange={dateRange} />
            <FlowNextAction
              label="Drill into Performance Details"
              onClick={() => setActiveTab("performance")}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
