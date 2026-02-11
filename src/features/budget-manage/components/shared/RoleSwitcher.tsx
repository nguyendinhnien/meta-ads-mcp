import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useKeys } from "@/providers/keys-provider";
import { Building2Icon, CrownIcon, UserIcon } from "lucide-react";
import { UserRole } from "../../budget-manage-types";
import { useBudgetRole } from "../../contexts/BudgetManageContext";

const roleConfig: Record<UserRole, { icon: typeof UserIcon; color: string; badgeVariant: "default" | "secondary" | "destructive" | "outline" }> = {
  requester: {
    icon: UserIcon,
    color: "text-blue-600",
    badgeVariant: "default",
  },
  finance: {
    icon: Building2Icon,
    color: "text-amber-600",
    badgeVariant: "secondary",
  },
  ceo: {
    icon: CrownIcon,
    color: "text-purple-600",
    badgeVariant: "outline",
  },
};

export const RoleSwitcher = () => {
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const isAdmin = userInfo?.permission?.admin === 1;
  const { role, setRole, getRoleLabel } = useBudgetRole();
  const config = roleConfig[role];
  const Icon = config.icon;

  if (!isAdmin) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 border rounded-md opacity-80 bg-muted/30">
        <Icon className={`h-4 w-4 ${config.color}`} />
        <span className="text-sm font-medium">{getRoleLabel(role)}</span>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Icon className={`h-4 w-4 ${config.color}`} />
          <span className="hidden sm:inline">{getRoleLabel(role)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 z-200">
        <DropdownMenuLabel>Switch Role</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => setRole("requester")}
          className={role === "requester" ? "bg-accent" : ""}
        >
          <UserIcon className="h-4 w-4 mr-2 text-blue-600" />
          Requester (PM)
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setRole("finance")}
          className={role === "finance" ? "bg-accent" : ""}
        >
          <Building2Icon className="h-4 w-4 mr-2 text-amber-600" />
          Finance
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setRole("ceo")}
          className={role === "ceo" ? "bg-accent" : ""}
        >
          <CrownIcon className="h-4 w-4 mr-2 text-purple-600" />
          CEO
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
