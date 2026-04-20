"use client";
import { Suspense } from "react";
import { ChatShell } from "@/features/global-chat/shell/ChatShell";

export default function ChatPage() {
  return (
    <Suspense>
      <div className="h-svh w-full">
        <ChatShell />
      </div>
    </Suspense>
  );
}
