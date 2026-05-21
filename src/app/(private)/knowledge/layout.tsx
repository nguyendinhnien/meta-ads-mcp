"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebarKnowledge from "@/components/app-sidebar-knowledge";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

// Knowledge Management layout — read access for all authenticated roles
// per BA scope lock 2026-04-29 (UA operator visible). Write actions are
// gated per-component by governance role allowlists, with legacy
// `userInfo.permission.admin === 1` as fallback where BE still accepts it.

export default function KnowledgeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    const userInfo = keys?.userInfo;
    if (!userInfo) {
      router.push("/login");
    }
  }, [router, keys]);

  useEffectOnce({
    callback: () => {
      const fetchInfo = async () => {
        const userInfo = await getUserInfo();
        if (!userInfo) {
          router.push("/login");
        }
      };
      fetchInfo();
    },
  });

  return (
    <SidebarProvider>
      <AppSidebarKnowledge />
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}
