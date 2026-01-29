import { cn } from "@/lib/utils";
import { BarChart3Icon, CheckCircleIcon, FileTextIcon, PieChartIcon } from "lucide-react";

interface PhaseNavigationProps {
  activePhase: number;
  onPhaseChange: (phase: number) => void;
}

const phases = [
  { id: 1, label: "Initial Approval", icon: FileTextIcon, description: "Monthly budget request" },
  { id: 2, label: "Official Approval", icon: CheckCircleIcon, description: "Budget revision" },
  { id: 3, label: "Tracking", icon: BarChart3Icon, description: "Run-rate monitoring" },
  // { id: 4, label: "Reporting", icon: PieChartIcon, description: "Performance summary" },
];

export const PhaseNavigation = ({ activePhase, onPhaseChange }: PhaseNavigationProps) => {
  return (
    <nav className="bg-card border-b px-6 py-3">
      <div className="flex items-center gap-1">
        {phases.map((phase, index) => {
          const Icon = phase.icon;
          const isActive = activePhase === phase.id;

          return (
            <button
              key={phase.id}
              onClick={() => onPhaseChange(phase.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-200",
                "hover:bg-secondary/80",
                isActive && "bg-primary text-primary-foreground shadow-md",
                !isActive && "text-muted-foreground"
              )}
            >
              <div className={cn(
                "flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold",
                isActive ? "bg-primary-foreground/20" : "bg-secondary"
              )}>
                {phase.id}
              </div>
              <Icon className="h-4 w-4" />
              <div className="text-left hidden lg:block">
                <p className="text-sm font-medium">{phase.label}</p>
              </div>
              {index < phases.length - 1 && (
                <div className={cn(
                  "hidden md:block w-8 h-0.5 ml-2",
                  phase.id < activePhase ? "bg-primary" : "bg-border"
                )} />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
