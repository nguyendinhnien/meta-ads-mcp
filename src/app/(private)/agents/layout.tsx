"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

// Agents Management — read access for any authenticated user (parallel to
// Knowledge Bases). Sprint 7 surfaces the static catalog; Sprint 8+ may
// gate Schedule actions per role once BE schedule CRUD ships.
export default function AgentsLayout({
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

  return <>{children}</>;
}
