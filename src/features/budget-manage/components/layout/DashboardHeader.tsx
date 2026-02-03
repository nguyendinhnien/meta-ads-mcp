import { SidebarTrigger } from "@/components/ui/sidebar";
import type { PhaseNumber } from "../../budget-manage-types";
import { RoleSwitcher } from "../shared/RoleSwitcher";
import { PhaseNavigation } from "./PhaseNavigation";

interface DashboardHeaderProps {
  activePhase: PhaseNumber;
  onPhaseChange: (phase: PhaseNumber) => void;
}

export function DashboardHeader({
  activePhase,
  onPhaseChange,
}: DashboardHeaderProps) {
  return (
    <header className="h-16 items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4 flex items-center justify-between gap-2">
        <div className="flex md:flex-row items-center gap-4 flex-1 min-w-0 overflow-hidden">
          <div className="self-start shrink-0">
            <SidebarTrigger className="-ml-1" />
          </div>

          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <div className="w-10 h-10 rounded-lg bg-primary flex shrink-0 items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">MB</span>
            </div>
            <div className="min-w-0 hidden sm:block">
              <h1 className="whitespace-nowrap truncate font-bold text-sm">Marketing Budget</h1>
              <p className="whitespace-nowrap truncate text-muted-foreground text-xs">Budget Management System</p>
            </div>
          </div>

          <div className="flex-1 min-w-0 overflow-hidden">
            <PhaseNavigation activePhase={activePhase} onPhaseChange={onPhaseChange} />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <RoleSwitcher />
        </div>
      </div>
    </header>
  );
};
