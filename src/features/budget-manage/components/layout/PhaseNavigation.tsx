import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3Icon, CheckCircleIcon, FileTextIcon } from "lucide-react";
import type { PhaseNumber } from "../../budget-manage-types";

interface PhaseNavigationProps {
  activePhase: PhaseNumber;
  onPhaseChange: (phase: PhaseNumber) => void;
}

const phases = [
  { id: 1, label: "Initial Approval", icon: FileTextIcon, description: "Monthly budget request" },
  { id: 2, label: "Official Approval", icon: CheckCircleIcon, description: "Budget revision" },
  { id: 3, label: "Tracking", icon: BarChart3Icon, description: "Run-rate monitoring" },
  // { id: 4, label: "Reporting", icon: PieChartIcon, description: "Performance summary" },
];

export const PhaseNavigation = ({ activePhase, onPhaseChange }: PhaseNavigationProps) => {
  return (
    <Tabs
      value={activePhase.toString()}
      onValueChange={(value) => onPhaseChange(Number(value) as PhaseNumber)}
      className="w-fit justify-start bg-card border rounded-lg"
    >
      <TabsList className="bg-card border shadow-sm h-12 p-1">
        {phases.map((phase) => {
          return (
            <TabsTrigger
              key={phase.id}
              value={phase.id.toString()}
              className=" rounded-lg transition-all duration-200 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-6 py-2"
            >
              Phase {phase.id}: {phase.label}
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};
