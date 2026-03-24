import { CliCallback } from "@/components/layout/pages/cli-callback/cli-callback-content";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CLI Login - UA-Booster",
  description: "",
};

export default function CliCallbackPage() {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-xl">
        <CliCallback />
      </div>
    </div>
  );
}
