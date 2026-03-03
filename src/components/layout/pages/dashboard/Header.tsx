import { Gamepad2Icon } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

const Header = () => {
  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="flex w-full items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 flex-1 items-center gap-4 overflow-hidden md:flex-row">
          <div className="shrink-0 self-start">
            <SidebarTrigger className="-ml-1" />
          </div>

          <div className="bg-primary flex h-8 w-8 items-center justify-center rounded-lg">
            <Gamepad2Icon className="text-primary-foreground h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight">UA Dashboard</h1>
            <p className="text-muted-foreground text-xs">Ad Analytics</p>
          </div>
        </div>

        {/* <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="relative">
            <BellIcon className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
          </Button>
          <Button variant="ghost" size="icon">
            <UserIcon className="w-4 h-4" />
          </Button>
        </div> */}
      </div>
    </header>
  );
};

export default Header;
