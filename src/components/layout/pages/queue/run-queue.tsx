"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TaskConfig } from "@/lib/types";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useEffect, useRef } from "react";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { QueueConfig } from "@/lib/types";
import { Loader2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar";

import { cn } from "@/lib/utils";

export const RunQueue = () => {
  const { isLoading, isError, runFacebookQueue, getStatsFacebookQueue } =
    useApiQueue();


  const [totalQueue, setTotalQueue] = useState(0);
  useEffect(() => {
    const intervalId = setInterval(() => {
      // Call immediately on first render
      getStatsQueue();
    }, 10000);
    const getStatsQueue = async () => {
      const responseData = await getStatsFacebookQueue();
      const totalQueueRun = (responseData?.stats?.pending ?? 0) + (responseData?.stats?.running ?? 0);
      // Count total queue run done
      setTotalQueue(totalQueueRun);
      /* if (totalQueueRun > 0) {
        setOpenProgress(true);
      } */
    };

    getStatsQueue();

    return () => clearInterval(intervalId);
  }, []);

  /* const [action, setAction] = useState('');
  const [totalQueue, setTotalQueue] = useState(0);
  const [openProgress, setOpenProgress] = useState(false);
  useEffect(() => {
    const intervalId = setInterval(() => {
      runQueue();
    }, 5000);
    const runQueue = async () => {
      setAction('...');

      const responseData = await runFacebookQueue();
      console.log("runQueue", responseData);

      const totalQueueRun = (responseData?.stats?.pending ?? 0) + (responseData?.stats?.running ?? 0);

      // Count total queue run done
      setTotalQueue(totalQueueRun);
      setAction(responseData?.action ?? '');

      if (totalQueueRun<=0) {
        setOpenProgress(false);
        clearInterval(intervalId);
        console.log("clearInterval");
      } else {
        setOpenProgress(true);
      }
    };
    runQueue();

    return () => clearInterval(intervalId);
  }, []); */

  return (
    <>
      <div className="flex gap-2">
        {/* {isLoading && <Loader2Icon className={cn("h-5 w-5", "animate-spin")} />} */}

        <Badge variant="outline">{totalQueue}</Badge>
      </div>
      {/* <AlertDialog open={openProgress} onOpenChange={setOpenProgress}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">Queue processing ({totalQueue}) {isLoading && <Loader2Icon className={cn("h-5 w-5", "animate-spin")} />}</AlertDialogTitle>
            <AlertDialogDescription>
              Queue is running, please keep the browser screen unchanged until
              processing is complete.<br/>
              <span>Action: {action}</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog> */}
    </>
  );
};
