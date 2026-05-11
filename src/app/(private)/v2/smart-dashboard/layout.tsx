"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

export default function SmartDashboardLayout({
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

  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
