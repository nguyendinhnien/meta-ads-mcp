"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import { Separator } from "@/components/ui/separator";
import { PHASE_DESCRIPTIONS, PHASE_LABELS } from "./budget-manage-constants";
import type { BudgetManageMetadata, PhaseNumber } from "./budget-manage-types";
import { FilterBar } from "./components/filters/FilterBar";
import { DashboardHeader } from "./components/layout/DashboardHeader";
import { PhaseSkeleton } from "./components/shared/PhaseSkeleton";
import { BudgetManageProvider, useBudgetManage } from "./contexts/BudgetManageContext";
import useApiBudgetManage from "./hooks/use-api-budget-manage";

// Dynamic imports for code splitting (bundle-dynamic-imports)
// Each phase loads only when needed
const Phase1InitialApproval = dynamic(
  () => import("./components/phases/Phase1InitialApproval"),
  {
    loading: () => <PhaseSkeleton />,
    ssr: false,
  }
);

const Phase2OfficialApproval = dynamic(
  () => import("./components/phases/Phase2OfficialApproval"),
  {
    loading: () => <PhaseSkeleton />,
    ssr: false,
  }
);

const Phase3Tracking = dynamic(
  () => import("./components/phases/Phase3Tracking"),
  {
    loading: () => <PhaseSkeleton />,
    ssr: false,
  }
);

const Phase4Reporting = dynamic(
  () => import("./components/phases/Phase4Reporting"),
  {
    loading: () => <PhaseSkeleton />,
    ssr: false,
  }
);

/**
 * Main section component for Budget Manage feature
 * Wraps content in Suspense boundary for streaming
 */
export const BudgetManageSection = () => {
  return (
    <Suspense >
      <BudgetManageProvider>
        <MainComponent />
      </BudgetManageProvider>
    </Suspense>
  );
};

/**
 * Main component with phase navigation and rendering
 */
function MainComponent() {
  // API hooks
  const {
    getMetadata,
  } = useApiBudgetManage();

  const { filters, setFilters, resetFilters } = useBudgetManage();
  const [metadata, setMetadata] = useState<BudgetManageMetadata | null>(null);
  // State with lazy initialization (rerender-lazy-state-init)
  const [activePhase, setActivePhase] = useState<PhaseNumber>(() => 1);

  // Memoized phase change handler (useCallback)
  const handlePhaseChange = useCallback((phase: number) => {
    setActivePhase(phase as PhaseNumber);
  }, []);

  // Memoized phase label and description
  const { phaseLabel, phaseDescription } = useMemo(() => ({
    phaseLabel: PHASE_LABELS[activePhase - 1],
    phaseDescription: PHASE_DESCRIPTIONS[activePhase],
  }), [activePhase]);

  // Render active phase component with Suspense boundary
  const renderPhase = useMemo(() => {
    switch (activePhase) {
      case 1:
        return <Phase1InitialApproval />
      case 2:
        return <Phase2OfficialApproval />
      case 3:
        return <Phase3Tracking />
      // case 4:
      //   return (
      //     <Suspense fallback={<PhaseSkeleton />}>
      //       <Phase4Reporting />
      //     </Suspense>
      //   );
      default:
        return <Phase1InitialApproval />
    }
  }, [activePhase]);

  const fetchMetadata = useCallback(async () => {
    try {
      const meta = await getMetadata();
      setMetadata(meta?.data || null);
    } catch (error) {
      console.error("Failed to fetch metadata:", error);
    }
  }, [getMetadata]);

  // Fetch metadata on mount
  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  console.log("BudgetManageSection", "BudgetManageSection rendered");

  if (!metadata) return <PhaseSkeleton />;

  return (
    <div className="flex flex-col h-full">
      <DashboardHeader activePhase={activePhase} onPhaseChange={handlePhaseChange} />
      <Separator className="my-2" />

      <div className="px-4 mb-6">
        <h2 className="text-2xl font-bold text-foreground">
          Phase {activePhase}: {phaseLabel}
        </h2>
        <p className="text-muted-foreground mt-1">{phaseDescription}</p>
      </div >

      {/* Stick filters */}
      <div className="px-4 sticky top-0 z-20 bg-background backdrop-blur">
        <FilterBar metadata={metadata} />
      </div>
      <Separator className="my-2" />
      < div className="px-4 w-full overflow-x-auto" >
        {renderPhase}
      </div>
    </div>
  );
}
