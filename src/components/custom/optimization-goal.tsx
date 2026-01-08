import { Badge } from "@/components/ui/badge"

export default function OptimizationGoal({ optimization_goal }: { optimization_goal: string }) {
  if (!optimization_goal) {
    return null; // or handle the case where optimization_goal is not provided
  }
  const formatOptimizationGoal = (goal: string) => {
    switch (goal) {
      case "APP_INSTALLS":
        return "MAI"
      case "OFFSITE_CONVERSIONS":
        return "AEO"
      case "VALUE":
        return "VO"
      default:
        return goal
    }
  }
  return <Badge variant="outline" className="text-xs">
    {formatOptimizationGoal(optimization_goal)}
  </Badge>
}