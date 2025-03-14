"use client";
import { useApiQueue } from "@/lib/hooks/use-api-queue";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";

export const RunQueue = ({ workspaceCode }: { workspaceCode: string }) => {
  const { getStatsFacebookQueue } = useApiQueue();

  const [totalQueue, setTotalQueue] = useState(0);
  useEffect(() => {
    if (workspaceCode === "") return;

    const intervalId = setInterval(() => {
      // Call immediately on first render
      getStatsQueue();
    }, 15000);
    const getStatsQueue = async () => {
      const responseData = await getStatsFacebookQueue({ workspaceCode });
      const totalQueueRun =
        (responseData?.stats?.pending ?? 0) + (responseData?.stats?.running ?? 0);
      // Count total queue run done
      setTotalQueue(totalQueueRun);
      /* if (totalQueueRun > 0) {
        setOpenProgress(true);
      } */
    };

    getStatsQueue();

    return () => clearInterval(intervalId);
  }, [workspaceCode]);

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
