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

  const [metadata, setMetadata] = useState<BudgetManageMetadata | null>(null);

  // Get phase from context (managed via URL params)
  const { phase, setPhase } = useBudgetManage();

  // Memoized phase label and description
  const { phaseLabel, phaseDescription } = useMemo(() => ({
    phaseLabel: PHASE_LABELS[phase - 1],
    phaseDescription: PHASE_DESCRIPTIONS[phase],
  }), [phase]);

  // Render active phase component with Suspense boundary
  const renderPhase = useMemo(() => {
    switch (phase) {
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
  }, [phase]);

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

  if (!metadata) return <PhaseSkeleton />;

  return (
    <div className="flex flex-col h-full">
      <DashboardHeader activePhase={phase} onPhaseChange={setPhase} />
      <Separator className="my-2" />

      <div className="px-4 mb-6">
        <h2 className="text-2xl font-bold text-foreground">
          Phase {phase}: {phaseLabel}
        </h2>
        <p className="text-muted-foreground mt-1">{phaseDescription}</p>
      </div >

      {/* Stick filters */}
      <div className="px-4 sticky top-0 z-30 bg-background backdrop-blur">
        <FilterBar metadata={metadata} />
      </div>
      <div className="my-4" />
      < div className="px-4 w-full overflow-x-auto" >
        {renderPhase}
      </div>
    </div>
  );
}
