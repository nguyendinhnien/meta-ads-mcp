import { Alert, AlertDescription } from "@/components/ui/alert";
import { UserRole } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";

interface RoleContentConfig {
  content: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}

interface RoleBasedAlertProps {
  // Mode 1: Role-based content
  roleContent?: Partial<Record<UserRole, RoleContentConfig>>;

  // Mode 2: Static content
  staticContent?: React.ReactNode;

  // Common props
  icon?: React.ComponentType<{ className?: string }>;
  variant?: "default" | "destructive";
  className?: string;
}

export function RoleBasedAlert({
  roleContent,
  staticContent,
  icon: StaticIcon,
  variant = "default",
  className = "",
}: RoleBasedAlertProps) {
  const { role } = useBudgetRole();

  // Static mode
  if (staticContent) {
    return (
      <Alert variant={variant} className={className}>
        {StaticIcon && <StaticIcon className="h-4 w-4" />}
        <AlertDescription>{staticContent}</AlertDescription>
      </Alert>
    );
  }

  // Role-based mode
  if (roleContent) {
    const config = roleContent[role];
    if (!config) return null;

    const Icon = config.icon || StaticIcon;
    const alertClassName = config.className || className;

    return (
      <Alert variant={variant} className={alertClassName}>
        {Icon && <Icon className="h-4 w-4" />}
        <AlertDescription>{config.content}</AlertDescription>
      </Alert>
    );
  }

  return null;
}
