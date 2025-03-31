"use client";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebarAdmin from "@/components/app-sidebar-admin";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";
import { useRouter } from "next/navigation"; // For Client
import { useEffect } from "react";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    // Redirect if not authenticated
    const userInfo = keys?.userInfo;
    if (!userInfo) {
      router.push("/login");
    }
  }, [router, keys]);

  /* useEffect(() => {
    const fetchInfo = async () => {
      const userInfo = await getUserInfo();
      if (!userInfo) {
        router.push("/login");
      }
    };
    fetchInfo();
  }, []); */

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
    <>
      <SidebarProvider>
        <AppSidebarAdmin />
        <SidebarInset>{children}</SidebarInset>
      </SidebarProvider>
    </>
  );
}
