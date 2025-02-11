"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TaskConfig } from "@/lib/types";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useEffect, useRef } from "react";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig } from "@/lib/types";
import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

export const RunQueue = () => {
  const { isLoading, isError, runFacebookQueue, getStatsFacebookQueue } =
    useApiQueue();

  /* useEffect(() => {
      const runQueue = async () => {
        const responseData = await runFacebookQueue();
      };
      runQueue();
  }, []); */
  /* useEffect(() => {
      const runQueue = async () => {
        const responseData = await getStatsFacebookQueue();
      };
      runQueue();
  }, []); */

  const [totalPending, setTotalPending] = useState(0);
  useEffect(() => {
    const intervalId = setInterval(() => {
      const runQueue = async () => {
        const responseData = await getStatsFacebookQueue();
        console.log(responseData.stats);
        setTotalPending(responseData.stats.pending ?? 0);
      };
      runQueue();
    }, 3000);
    return () => clearInterval(intervalId);
  }, [totalPending]);

  const [totalRunning, setTotalRunning] = useState(0);
  useEffect(() => {
    const intervalId = setInterval(() => {
      const runQueue = async () => {
        const responseData = await runFacebookQueue();
        console.log(responseData);
      };
      runQueue();

      setTotalRunning((prev) => prev + 1);
    }, 3000);
    return () => clearInterval(intervalId);
  }, [totalRunning]);

  return (
    <div className="flex items-center gap-2">
      <Loader2Icon className={cn("h-5 w-5", isLoading ? "animate-spin" : "opacity-50")} />/{" "}
      {totalPending}
    </div>
  );
};
