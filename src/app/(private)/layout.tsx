"use client";
import { ThemeProvider } from "next-themes";
import { useState, useEffect } from "react";
import { ActiveThemeProvider } from "@/providers/active-theme"
import { useCookies } from "react-cookie";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [inited, setInited] = useState(false);
  const [cookies,] = useCookies(["active_theme"]);

  useEffect(() => {
    if (inited) return;
    setInited(true);
  }, [inited]);

  const activeThemeValue = cookies?.active_theme || "default";

  if (!inited) return;

  return (
    <div className={cn(activeThemeValue ? `theme-${activeThemeValue}` : "")}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <ActiveThemeProvider initialTheme={activeThemeValue}>
          {children}
        </ActiveThemeProvider>
      </ThemeProvider>
    </div>
  );
}
