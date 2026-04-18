"use client";
import { Suspense } from "react";
import { ChatShell } from "@/features/global-chat/shell/ChatShell";

export default function ChatPage() {
  return (
    <Suspense>
      <div className="h-[calc(100vh-40px)] w-full">
        <ChatShell mode="route" />
      </div>
    </Suspense>
  );
}
