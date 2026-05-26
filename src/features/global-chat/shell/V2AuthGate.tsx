"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
import { useEffectOnce } from "@/lib/hooks/use-general";
import { useKeys } from "@/providers/keys-provider";

interface V2AuthGateProps {
  children: React.ReactNode;
}

export function V2AuthGate({ children }: V2AuthGateProps) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiAuthentication();

  useEffect(() => {
    if (!keys?.userInfo) {
      router.push("/login");
    }
  }, [keys?.userInfo, router]);

  useEffectOnce({
    callback: () => {
      const fetchInfo = async () => {
        const userInfo = await getUserInfo();
        if (!userInfo) {
          router.push("/login");
        }
      };
      void fetchInfo();
    },
  });

  return <>{children}</>;
}
