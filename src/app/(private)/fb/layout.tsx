"use client";
import { useKeys } from "@/providers/keys-provider";
import { useRouter } from "next/navigation"; // For Client
import { useEffect } from "react";
import { useApiSignIn } from "@/lib/hooks/use-api-authentication";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { keys } = useKeys();
  const router = useRouter();
  const { getUserInfo } = useApiSignIn();

  useEffect(() => {
    // Redirect if not authenticated
    const userInfo = keys?.userInfo;
    if (!userInfo) {
      router.push("/login");
    }

  }, [router, keys]);

  useEffect(() => {
    const fetchUserInfo = async () => {
      await getUserInfo();
    };
    fetchUserInfo();

  }, []);


  return <>{children}</>;
}
