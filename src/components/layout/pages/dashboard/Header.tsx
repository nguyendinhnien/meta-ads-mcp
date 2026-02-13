import { SidebarTrigger } from '@/components/ui/sidebar';
import { Gamepad2Icon } from 'lucide-react';

const Header = () => {
  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4 flex items-center justify-between gap-2">
        <div className="flex md:flex-row items-center gap-4 flex-1 min-w-0 overflow-hidden">
          <div className="self-start shrink-0">
            <SidebarTrigger className="-ml-1" />
          </div>

          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Gamepad2Icon className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-sm tracking-tight">UA Dashboard</h1>
            <p className="text-xs text-muted-foreground">Ad Analytics</p>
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
