import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useKeys } from "@/providers/keys-provider";
import { useBudgetRole } from "../../contexts/BudgetManageContext";
import { RoleSwitcher } from "../shared/RoleSwitcher";
import { PhaseNavigation } from "./PhaseNavigation";

interface DashboardHeaderProps {
  activePhase: number;
  onPhaseChange: (phase: number) => void;
}

export function DashboardHeader({
  activePhase,
  onPhaseChange,
}: DashboardHeaderProps) {
  const { keys } = useKeys();
  const { role, getRoleLabel } = useBudgetRole();
  return (
    <header className="h-16 items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">MB</span>
            </div>
            <div>
              <h1 className="whitespace-nowrap truncate font-bold">Marketing Budget</h1>
              <p className="whitespace-nowrap truncate text-muted-foreground">Budget Management System</p>
            </div>
          </div>
          <Separator orientation="vertical" className="mr-2 h-4" />
          <PhaseNavigation activePhase={activePhase} onPhaseChange={onPhaseChange} />
        </div>

        <div className="flex items-center gap-2">
          <RoleSwitcher />
        </div>
      </div>
    </header>
  );
};
