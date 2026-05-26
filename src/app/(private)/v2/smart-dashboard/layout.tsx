"use client";

import { ChatGlobalShell } from "@/features/global-chat/shell/ChatGlobalShell";

export default function SmartDashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <ChatGlobalShell>{children}</ChatGlobalShell>;
}
