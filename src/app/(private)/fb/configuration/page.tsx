import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/app-sidebar";

import { ConfigurationSection } from "@/components/layout/pages/configuration/home";

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <ConfigurationSection />
      </SidebarInset>
    </SidebarProvider>
  );
}
