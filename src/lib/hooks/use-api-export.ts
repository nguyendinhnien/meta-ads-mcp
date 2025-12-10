import { formatPage } from "@/lib/utils";
import { useState } from "react";

import { exportQueueApi } from "@/lib/api";

export const useApiExport = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  const exportQueue = async ({}: {}) => {
    setIsLoading(true);
    try {
      const response = await exportQueueApi({});

      return {
        result: "success",
      };
    } catch (error) {
      setIsError(true);
      console.error("Error fetch:", error);
      return {};
      // toast.error("Failed to fetch");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isError,
    exportQueue,
  };
};
