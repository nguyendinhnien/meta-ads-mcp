import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/app-sidebar";

import { CampaignsSection } from "@/components/layout/pages/campaigns/home";

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <CampaignsSection />
      </SidebarInset>
    </SidebarProvider>
  );
}
