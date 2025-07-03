"use client";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import AppSidebarAdmin from "@/components/app-sidebar-admin";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";
import { useRouter } from "next/navigation"; // For Client
import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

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

  const userInfo = keys?.userInfo;

  if (!userInfo?.permission.admin) {
    return (
      <div className="p-10 flex h-full w-full flex-col items-center justify-center">
        <div className="text-center flex flex-col items-center justify-center">
          <h1 className="text-2xl font-bold">403</h1>
          <p className="text-lg">You do not have permission to access this page.</p>
          <p className="text-lg">Please contact your administrator.</p>
          <p className="text-lg">If you are the administrator, please contact support.</p>
          <Link href="/" passHref>
            <Button variant="outline" className="mt-6 flex items-center gap-2">
              <ArrowLeftIcon className="h-4 w-4" />
              Go to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <SidebarProvider>
        <AppSidebarAdmin />
        <SidebarInset>{children}</SidebarInset>
      </SidebarProvider>
    </>
  );
}
