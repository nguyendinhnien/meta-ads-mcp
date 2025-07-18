// components/queue-actions/hooks/useQueueActions.ts
import { OptimizerFilters } from "@/components/custom/campaign-rules/rule-filter";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import type {
  PaginatedResponse,
  TargetHasActionPendingData,
  TargetPending,
} from "@/lib/types-rule";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatRequestedAt, toQueueActionFilter } from "../utils/queue-actions-utils";

// init metadata
const initialMetadata = {
  page: 1,
  page_size: 10,
  total: 0,
  pages: 0,
  has_next: false,
  has_prev: false,
};

export function useQueueActions(ruleFilters: OptimizerFilters) {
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
      const targetsData: Record<string, TargetPending> = {};

      for (const item of data.items) {
        const formatDate = formatRequestedAt(item.date);
        for (const target of item.targets) {
          const key = `${target.target_id}|${formatDate}`;
          if (!targetsData[key]) {
            targetsData[key] = {
              target_id: target.target_id,
              target_name: target.target_name,
              target_type: target.target_type,
              target_parent_id: target.target_parent_id,
              target_parent_name: target.target_parent_name,
              target_parent_type: target.target_parent_type,
              date: formatDate,
              rules: target.rules,
            };
          }
        }
      }

      const finalData: TargetPending[] = Object.values(targetsData).map((target) => ({
        target_name: target.target_name,
        target_id: target.target_id,
        target_type: target.target_type ? target.target_type : "campaign",
        target_parent_id: target.target_parent_id,
        target_parent_name: target.target_parent_name,
        target_parent_type: target.target_parent_type,
        date: target.date,
        rules: target.rules,
      }));

      return {
        items: finalData,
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
        const filterTtargetType = ruleFilters.targetSingle || "campaign";

        const response = await getTargetHasActionPending({
          page: currentPage,
          size: size,
          target_type: filterTtargetType,
          filters: toQueueActionFilter(ruleFilters, filterTtargetType),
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
  }, [refreshTrigger, ruleFilters, currentPage, size]);

  return {
    dataConvert,
    isLoading,
    currentPage,
    setCurrentPage,
    targetType,
    forceRefreshData,
  };
}
