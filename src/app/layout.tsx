import GoogleAnalytics from "@/components/GoogleAnalytics";
import { KeysProvider } from "@/providers/keys-provider";
import ServiceWorker from "@/components/ServiceWorker";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";

import DevToolsWelcome from '@/components/layout/sections/DevToolsWelcome';
import Script from "next/script";
import { GlobalChatProvider } from "@/features/global-chat/GlobalChatContext";
import { GlobalChatToggle } from "@/features/global-chat/GlobalChatToggle";
import { GlobalChatOverlay } from "@/features/global-chat/GlobalChatOverlay";
import { AgentChatWidget } from "@/features/agent-chat";


import "@fancyapps/ui/dist/fancybox/fancybox.css";
import "./zps_globals.css";
import "./globals.css";
import "./themes.scss";
import { cn, collectErrorLog } from "@/lib/utils";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const APP_NAME = "UA-Booster";
const APP_DEFAULT_TITLE = "UA-Booster - ZPS";
const APP_TITLE_TEMPLATE = "%s - UA-Booster App";
const APP_DESCRIPTION = "UA-Booster";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_DEFAULT_TITLE,
    template: APP_TITLE_TEMPLATE,
  },
  description: APP_DESCRIPTION,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_DEFAULT_TITLE,
    // startUpImage: [],
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};



export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en">
      <head>
        {/* put this in the <head> */}
        {process.env.NODE_ENV === "development" && (
          <Script
            src="//unpkg.com/react-grab/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </head>
      <body className={cn(`${geistSans.variable} ${geistMono.variable} antialiased`)}>
        <DevToolsWelcome />
        <ServiceWorker />
        {process.env.NEXT_PUBLIC_ENVIRONMENT === "production" && <GoogleAnalytics />}
        <Toaster visibleToasts={3} richColors />
        <GlobalChatProvider>
          <div className="fixed top-[5px] left-0 right-0 z-[9999] flex justify-center">
            <div className="pointer-events-auto">
              <GlobalChatToggle />
            </div>
          </div>
          <KeysProvider>
            <div style={{ paddingTop: "40px" }}>{children}</div>
            <AgentChatWidget />
            <GlobalChatOverlay />
          </KeysProvider>
        </GlobalChatProvider>
      </body>
    </html>
  );
}
