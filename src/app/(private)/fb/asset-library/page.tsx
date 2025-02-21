import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/app-sidebar";

import { AssetLibrarySection } from "@/components/layout/pages/asset-library/home";

export default function Page() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AssetLibrarySection />
      </SidebarInset>
    </SidebarProvider>
  );
}
