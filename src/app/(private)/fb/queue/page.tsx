import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/app-sidebar";

import { QueueSection } from "@/components/layout/pages/queue/home";

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <QueueSection />
      </SidebarInset>
    </SidebarProvider>
  );
}
