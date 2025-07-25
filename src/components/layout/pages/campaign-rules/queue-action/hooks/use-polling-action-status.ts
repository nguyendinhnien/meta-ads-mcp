import { useApiRule } from "@/lib/hooks/use-api-rule";
import { useCallback, useRef } from "react";
import { toast } from "sonner";

export function useActionStatusPolling() {
  const { getActionStatus } = useApiRule();
  const pollingRefs = useRef<Record<string, NodeJS.Timeout>>({});

  const pollActionStatus = useCallback(
    async (actionId: string, ruleName: string) => {
      if (!actionId) return;

      let attempt = 0;
      const maxAttempts = 5;

      const poll = async () => {
        attempt++;

        if (attempt >= maxAttempts) {
          toast.info(`Rule ${ruleName} applied. Please check status manually in executions.`);
          delete pollingRefs.current[actionId];
          return;
        }

        try {
          const res = await getActionStatus(actionId);

          if (res.status === "failed") {
            toast.error(`Rule ${ruleName} failed after apply. ${res.error_message}`);
            delete pollingRefs.current[actionId];
            return;
          }

          if (res.status === "pending_provider_approval" || res.status === "completed") {
            toast.success(`Rule ${ruleName} applied successfully.`);
            delete pollingRefs.current[actionId];
            return;
          }
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
          delete pollingRefs.current[actionId];
          return;
        }

        // Schedule next poll
        pollingRefs.current[actionId] = setTimeout(poll, 1000);
      };

      // Initial delay before first poll
      pollingRefs.current[actionId] = setTimeout(poll, 1000);
    },
    [getActionStatus],
  );

  const stopPolling = useCallback((actionId: string) => {
    if (pollingRefs.current[actionId]) {
      clearTimeout(pollingRefs.current[actionId]);
      delete pollingRefs.current[actionId];
    }
  }, []);

  return {
    pollActionStatus,
    stopPolling,
  };
}
