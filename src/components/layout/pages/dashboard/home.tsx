"use client";

import { useEffect, useState } from "react";

import { addDays } from "date-fns";
import { BarChart3Icon, LayoutDashboardIcon, WrenchIcon } from "lucide-react";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import BreakdownAnalysis from "@/components/layout/pages/dashboard/BreakdownAnalysis";
import CreativeAnalysis from "@/components/layout/pages/dashboard/CreativeAnalysis";
import CustomDashboard from "@/components/layout/pages/dashboard/CustomDashboard";
import FilterBar from "@/components/layout/pages/dashboard/FilterBar";
import Header from "@/components/layout/pages/dashboard/Header";
import PerformanceDetails from "@/components/layout/pages/dashboard/PerformanceDetails";
import SectionNavigator from "@/components/layout/pages/dashboard/SectionNavigator";
import UAOverallSection from "@/components/layout/pages/dashboard/UAOverallSection";

import { useKeys } from "@/providers/keys-provider";

import { loadLS, saveLS } from "./local-storage";

const DASHBOARD_STATE_KEY = "dashboard_state_v1";
const CREATIVE_INSTANCES_KEY = "creative_analysis_instances_v1";

type Filters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
};

type StoredDashboardState = {
  filters: Filters;
  dateRange?: {
    from?: string;
    to?: string;
  };
};

// Helper: Load initial state from localStorage (called once, result shared via closure)
let _cachedInitialState: StoredDashboardState | null | undefined = undefined;
function loadInitialState() {
  if (_cachedInitialState !== undefined) return _cachedInitialState;
  try {
    if (typeof window === "undefined") return (_cachedInitialState = null);
    _cachedInitialState = loadLS<StoredDashboardState>(DASHBOARD_STATE_KEY) ?? null;
    return _cachedInitialState;
  } catch {
    return (_cachedInitialState = null);
  }
}

// Helper: Get default filters
function getDefaultFilters(): Filters {
  return {
    game: "",
    geo: "",
    platform: "",
    channel: "",
  };
}

// Helper: Get default date range
function getDefaultDateRange(): DateRange {
  return {
    from: addDays(new Date(), -14),
    to: new Date(),
  };
}

const DashboardSection = () => {
  const { keys } = useKeys();
  // Initialize state from localStorage or defaults
  const [filters, setFilters] = useState<Filters>(() => {
    const saved = loadInitialState();
    return saved?.filters || getDefaultFilters();
  });

  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const saved = loadInitialState();
    if (saved?.dateRange?.from && saved?.dateRange?.to) {
      const from = new Date(saved.dateRange.from);
      const to = new Date(saved.dateRange.to);
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }
    return getDefaultDateRange();
  });

  const [creativeInstances, setCreativeInstances] = useState<string[]>(() => {
    try {
      if (typeof window === "undefined") return ["default"];
      const saved = loadLS<string[]>(CREATIVE_INSTANCES_KEY);
      if (saved && Array.isArray(saved) && saved.length > 0) {
        // Deduplicate any bad state from previous versions
        return Array.from(new Set(saved));
      }
    } catch {
      // ignore
    }
    return ["default"];
  });

  // 🔹 Persist on change
  useEffect(() => {
    saveLS(DASHBOARD_STATE_KEY, {
      filters,
      dateRange: dateRange
        ? {
            from: dateRange.from?.toISOString(),
            to: dateRange.to?.toISOString(),
          }
        : undefined,
    });
  }, [filters, dateRange]);

  // Persist creative analysis instance layout
  useEffect(() => {
    try {
      saveLS(CREATIVE_INSTANCES_KEY, creativeInstances);
    } catch {
      // ignore
    }
  }, [creativeInstances]);

  // Validate localStorage filters against manage permissions.
  // Logic: if stored game/geo is NOT in manage list → reset to default "".
  //        if stored game/geo IS in manage list → keep localStorage value.
  // Guard: wait until keys.games and keys.countries are actually populated
  // (non-empty) to avoid wiping valid filters during an intermediate loading state.
  useEffect(() => {
    if (
      !keys.games?.length ||
      !keys.countries?.length ||
      !keys.userInfo?.manageGames ||
      !keys.workspace?.manageGames ||
      !keys.workspace?.manageCountries
    )
      return;

    const userGames = keys.userInfo.manageGames;
    const workspaceGames = keys.workspace.manageGames;
    const manageGames = userGames.filter((g) => workspaceGames.includes(g));

    const validGameIds = keys.games
      .filter((game: any) => manageGames.includes(game.appNameID))
      .map((game: any) => game.appName);

    const validGeoCodes = keys.countries
      .filter((country: any) => keys.workspace?.manageCountries?.includes(country.code))
      .map((country: any) => country.code);

    setFilters((prev) => {
      const newGame = prev.game && !validGameIds.includes(prev.game) ? "" : prev.game;
      const newGeo = prev.geo && !validGeoCodes.includes(prev.geo) ? "" : prev.geo;
      if (newGame === prev.game && newGeo === prev.geo) return prev; // no change, skip re-render
      return { ...prev, game: newGame, geo: newGeo };
    });
  }, [
    keys.games,
    keys.userInfo?.manageGames,
    keys.workspace?.manageGames,
    keys.countries,
    keys.workspace?.manageCountries,
  ]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    toast.success(`Filter updated: ${key} → ${value}`);
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);
    toast.success("Date range updated");
  };

  const handleRefresh = () => {
    setFilters((prev) => ({ ...prev })); // trigger re-render to refresh data
    toast.success("Refreshed dashboard data");
  };

  const handleCloneCreative = () => {
    if (creativeInstances.length >= 3) {
      toast.error("Maximum 3 creative analysis instances allowed");
      return;
    }
    setCreativeInstances((prev) => {
      // Find the highest existing clone index and increment
      const maxIndex = prev.reduce((max, id) => {
        if (id.startsWith("clone-")) {
          const num = Number(id.slice("clone-".length));
          if (!Number.isNaN(num) && num > max) return num;
        }
        return max;
      }, 1);

      const nextIndex = maxIndex + 1;
      const nextId = `clone-${nextIndex}`;

      return [...prev, nextId];
    });
  };

  const handleRemoveCreative = (id: string) => {
    setCreativeInstances((prev) => {
      if (prev.length <= 1) {
        return prev; // enforce minimum 1 instance
      }
      const next = prev.filter((item) => item !== id);
      return next.length > 0 ? next : ["default"];
    });

    // Clear all group data for this view instance
    if (typeof window !== "undefined") {
      try {
        const prefix = `creative_groups::${id}::`;
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            localStorage.removeItem(key);
          }
        }
      } catch (e) {
        console.error("Failed to clear creative groups for instance", id, e);
      }
    }
  };

  return (
    <div className="bg-background min-h-screen">
      <Header />
      <SectionNavigator />

      <main className="container mx-auto px-4 py-6">
        <FilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onRefresh={handleRefresh}
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
        />

        <Tabs defaultValue="default" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="default" className="gap-2">
              <LayoutDashboardIcon className="h-4 w-4" />
              Default View
            </TabsTrigger>
            <TabsTrigger value="performance" className="gap-2">
              <BarChart3Icon className="h-4 w-4" />
              Performance Details
            </TabsTrigger>
            <TabsTrigger value="custom" className="gap-2" hidden>
              <WrenchIcon className="h-4 w-4" />
              Custom View
            </TabsTrigger>
          </TabsList>

          <TabsContent value="default" className="space-y-6">
            <UAOverallSection filters={filters} dateRange={dateRange} />
            <BreakdownAnalysis filters={filters} dateRange={dateRange} />
            <PerformanceDetails filters={filters} dateRange={dateRange} />
            {creativeInstances.map((id) => (
              <CreativeAnalysis
                key={id}
                instanceId={id}
                filters={filters}
                dateRange={dateRange}
                onClone={handleCloneCreative}
                onDelete={handleRemoveCreative}
                canDelete={creativeInstances.length > 1}
                canClone={creativeInstances.length < 3}
              />
            ))}
          </TabsContent>

          <TabsContent value="performance" className="space-y-6">
            <PerformanceDetails filters={filters} dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="custom">
            <CustomDashboard />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default DashboardSection;
