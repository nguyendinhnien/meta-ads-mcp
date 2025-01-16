
import { OfflineSection } from "@/components/layout/sections/offline";
import type { Metadata } from "next";

const APP_NAME = "Approval Workflow";
const APP_DEFAULT_TITLE = "Approval Workflow Tool";
const APP_TITLE_TEMPLATE = "%s - Approval Workflow";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_DEFAULT_TITLE,
    template: APP_TITLE_TEMPLATE,
  },
  manifest: "/manifest.json",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#FFFFFF",
};

export default function Home() {
  return (
    <>
      <OfflineSection />
      {/* <FooterMiniSection /> */}
    </>
  );
}
