"use client";

import dynamic from "next/dynamic";
import { Suspense, useCallback, useMemo, useState } from "react";

import { PHASE_DESCRIPTIONS, PHASE_LABELS } from "./budget-manage-constants";
import type { PhaseNumber } from "./budget-manage-types";
import { DashboardHeader } from "./components/layout/DashboardHeader";
import { PhaseNavigation } from "./components/layout/PhaseNavigation";
import { BudgetManageSkeleton, PhaseSkeleton } from "./components/shared/PhaseSkeleton";
import { BudgetManageProvider } from "./contexts/BudgetManageContext";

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
    <Suspense fallback={<BudgetManageSkeleton />}>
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
        return (
          <Suspense fallback={<PhaseSkeleton />}>
            <Phase1InitialApproval />
          </Suspense>
        );
      case 2:
        return (
          <Suspense fallback={<PhaseSkeleton />}>
            <Phase2OfficialApproval />
          </Suspense>
        );
      case 3:
        return (
          <Suspense fallback={<PhaseSkeleton />}>
            <Phase3Tracking />
          </Suspense>
        );
      // case 4:
      //   return (
      //     <Suspense fallback={<PhaseSkeleton />}>
      //       <Phase4Reporting />
      //     </Suspense>
      //   );
      default:
        return (
          <Suspense fallback={<PhaseSkeleton />}>
            <Phase1InitialApproval />
          </Suspense>
        );
    }
  }, [activePhase]);

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <PhaseNavigation activePhase={activePhase} onPhaseChange={handlePhaseChange} />

      <main className="p-6">
        <div className="max-w-400 mx-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-foreground">
              Phase {activePhase}: {phaseLabel}
            </h2>
            <p className="text-muted-foreground mt-1">{phaseDescription}</p>
          </div>

          {renderPhase}
        </div>
      </main>
    </div>
  );
}

export default BudgetManageSection;
