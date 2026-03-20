"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { CheckIcon, CopyIcon, ExternalLinkIcon } from "lucide-react";
import { toast } from "sonner";
import version from "../../../../../version.json";

const COUNTDOWN_SECONDS = 10;

export const CliCallback = () => {
  return (
    <Suspense>
      <CliCallbackContent />
    </Suspense>
  );
};

function CliCallbackContent({ className, ...props }: React.ComponentProps<"div">) {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const redirectUri = params.get("redirect_uri") ?? "";

  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [copied, setCopied] = useState(false);
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const redirectUrl = redirectUri
    ? `${redirectUri}${redirectUri.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`
    : "";

  const handleRedirect = useCallback(() => {
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
  }, [redirectUrl]);

  useEffect(() => {
    if (paused || countdown <= 0) return;

    intervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [paused, countdown]);

  useEffect(() => {
    if (countdown === 0 && !paused) {
      handleRedirect();
    }
  }, [countdown, paused, handleRedirect]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      toast.success("Token copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy token");
    }
  };

  const handleTogglePause = () => {
    setPaused((prev) => !prev);
  };

  if (!token || !redirectUri) {
    return (
      <div className={cn("flex flex-col gap-6", className)} {...props}>
        <div className="relative w-full">
          <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-orange-400 via-red-500 to-pink-500 opacity-75 blur-xl" />
          <Card className="relative rounded-lg bg-white p-6 shadow-lg">
            <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
              <h1 className="text-2xl font-bold">Invalid Request</h1>
              <p className="text-muted-foreground">Missing token or redirect URI.</p>
              <Button onClick={() => (window.location.href = "/login")} className="w-60">
                Back to Login
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="relative w-full">
        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-orange-400 via-red-500 to-pink-500 opacity-75 blur-xl" />
        <Card className="relative rounded-lg bg-white p-6 shadow-lg">
          <CardContent className="flex flex-col items-center gap-6 p-6 md:p-8">
            <div className="flex flex-col items-center text-center gap-2">
              <h1 className="text-2xl font-bold">Login Successful!</h1>
              <p className="text-muted-foreground text-balance">
                You have been authenticated for UA-Booster CLI.
              </p>
            </div>

            <div className="w-full max-w-md space-y-2">
              <label className="text-sm font-medium">Your Token</label>
              <div className="flex gap-2">
                <Input readOnly value={token} className="font-mono text-sm" />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                >
                  {copied ? (
                    <CheckIcon className="h-4 w-4 text-green-600" />
                  ) : (
                    <CopyIcon className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  {countdown > 0
                    ? `Redirecting in ${countdown} second${countdown !== 1 ? "s" : ""}...`
                    : "Redirecting now..."}
                </span>
              </div>

              <div className="h-1.5 w-48 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-1000 ease-linear"
                  style={{ width: `${((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100}%` }}
                />
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleTogglePause}>
                  {paused ? "Resume" : "Pause"}
                </Button>
                <Button size="sm" onClick={handleRedirect}>
                  <ExternalLinkIcon className="mr-2 h-4 w-4" />
                  Redirect Now
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="text-muted-foreground [&_a]:hover:text-primary flex flex-col text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4">
        ©{new Date().getFullYear()} ZingPlay. All rights reserved.
        <small>
          Version: {version.major}.{version.minor}.{version.revision}
        </small>
      </div>
    </div>
  );
}
