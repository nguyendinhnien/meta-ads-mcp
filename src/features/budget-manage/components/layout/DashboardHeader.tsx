import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BellIcon, SettingsIcon, UserIcon } from "lucide-react";
import { useRole } from "../../contexts/BudgetManageContext";
import { RoleSwitcher } from "../shared/RoleSwitcher";

export const DashboardHeader = () => {
  const { role, getRoleLabel } = useRole();

  return (
    <header className="h-16 border-b bg-card px-6 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-lg">MB</span>
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">Marketing Budget</h1>
          <p className="text-xs text-muted-foreground">Budget Management System</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <RoleSwitcher />

        {/* <Button variant="ghost" size="icon" className="relative">
          <BellIcon className="h-5 w-5 text-muted-foreground" />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-destructive rounded-full" />
        </Button>

        <Button variant="ghost" size="icon">
          <SettingsIcon className="h-5 w-5 text-muted-foreground" />
        </Button> */}

        {/* <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                <UserIcon className="h-4 w-4 text-secondary-foreground" />
              </div>
              <span className="text-sm font-medium">{getRoleLabel(role)}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu> */}
      </div>
    </header>
  );
};
