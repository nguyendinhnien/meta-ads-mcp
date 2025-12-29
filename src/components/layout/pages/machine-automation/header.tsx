"use client";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { useBrowserNotifications } from "@/hooks/use-browser-notifications";
import { BellIcon, BellOffIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Header = () => {
  const { permission, requestPermission, isSupported, isGranted, sendNotification } = useBrowserNotifications();

  const handleToggleNotifications = async (checked: boolean) => {
    if (checked) {
      const result = await requestPermission();
      if (result === 'granted') {
        toast.success("Notifications enabled!");
        sendNotification("Notifications Enabled", {
          body: "You will now receive browser notifications from Machine Automation.",
          icon: "/favicon.ico"
        });
      } else if (result === 'denied') {
        toast.error("Notification permission denied. Please enable it in your browser settings.");
      }
    }
  };

  return (
    <header className="items-centerX mt-2 flex shrink-0 flex-col items-start gap-2">
      <div className="w-full px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hiddenX md:blockX">
                  <BreadcrumbLink href="#">{`${process.env.NEXT_PUBLIC_ENVIRONMENT != "production" ? process.env.NEXT_PUBLIC_ENVIRONMENT + "-" : ""}`}Machine </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hiddenX md:blockX" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Automation</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {isSupported && (
            <div className="flex items-center gap-2">
              <div className="flex items-center space-x-2">
                <Label htmlFor="notifications-toggle" className="flex items-center gap-1 cursor-pointer">
                  {isGranted ? <BellIcon className="h-4 w-4 text-primary" /> : <BellOffIcon className="h-4 w-4 text-muted-foreground" />}
                  <span className="text-xs font-medium">Notifications</span>
                </Label>
                <Switch
                  id="notifications-toggle"
                  checked={isGranted}
                  onCheckedChange={handleToggleNotifications}
                />
              </div>
            </div>
          )}
        </div>
        
      </div>
    </header>
  );
};
