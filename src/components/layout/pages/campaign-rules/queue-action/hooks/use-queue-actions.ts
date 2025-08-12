// components/queue-actions/hooks/useQueueActions.ts
import type {
  PaginatedResponse,
  TargetHasActionPendingData,
  TargetPending,
} from "@/lib/types-rule";
import { formatRequestedAt, toQueueActionFilter } from "../utils/queue-actions-utils";
import { OptimizerFilters } from "@/components/custom/campaign-rules/rule-filter";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";

// init metadata
const initialMetadata = {
  page: 1,
  page_size: 10,
  total: 0,
  pages: 0,
  has_next: false,
  has_prev: false,
};

export function useQueueActions(ruleFilters: OptimizerFilters, adAccountId: string) {
  const { getTargetHasActionPending } = useApiRule();
  const [currentPage, setCurrentPage] = useState(1);
  const size = useMemo(() => 100, []);
  const targetType = useMemo(
    () => ruleFilters.targetSingle || "campaign",
    [ruleFilters.targetSingle],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [dataConvert, setDataConvert] = useState<PaginatedResponse<TargetPending>>({
    items: [],
    metadata: initialMetadata,
  });

  const isFetchingRef = useRef(false);
  const convertResponseData = useCallback(
    (data: PaginatedResponse<TargetHasActionPendingData>): PaginatedResponse<TargetPending> => {
      const targetsMap = new Map<string, TargetPending>();

      data.items.forEach(({ date, targets }) => {
        const formattedDate = formatRequestedAt(date);
        targets.forEach((target) => {
          const key = `${target.target_id}|${formattedDate}`;
          if (!targetsMap.has(key)) {
            targetsMap.set(key, {
              ...target,
              date: formattedDate,
            });
          }
        });
      });

      const items: TargetPending[] = Array.from(targetsMap.values()).map((target) => ({
        ...target,
        target_type: target.target_type ?? "campaign",
      }));

      return {
        items,
        metadata: data.metadata,
      };
    },
    [],
  );

  const forceRefreshData = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (isFetchingRef.current) return;

      isFetchingRef.current = true;
      setIsLoading(true);

      try {
        const response = await getTargetHasActionPending({
          page: currentPage,
          size: size,
          filters: toQueueActionFilter(ruleFilters),
        });

        const convertData = convertResponseData(response);
        setDataConvert(convertData);
      } catch (error) {
        console.error("Failed to fetch action pending:", error);
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger, ruleFilters, currentPage, size, adAccountId]);

  return {
    dataConvert,
    isLoading,
    currentPage,
    setCurrentPage,
    targetType,
    forceRefreshData,
  };
}
