import { useCallback, useMemo, useState } from "react";
import type {
  DataGapClassification,
  DecisionEvent,
  WeightSource,
} from "@/lib/types/decision-event";

export type UseDataGapResult = {
  classification: DataGapClassification;
  missingFields: string[];
  weightSource?: WeightSource;
  appCode?: string;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
};

export function useDataGap(decisionEvent: DecisionEvent | null): UseDataGapResult {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const derived = useMemo(() => {
    if (!decisionEvent) {
      return {
        classification: "none" as DataGapClassification,
        missingFields: [] as string[],
        weightSource: undefined as WeightSource | undefined,
        appCode: undefined as string | undefined,
      };
    }
    return {
      classification: decisionEvent.data_gap_classification,
      missingFields: decisionEvent.data_gap_missing_fields,
      weightSource: decisionEvent.reasoning_trace?.weight_source,
      appCode: decisionEvent.app_code ?? undefined,
    };
  }, [decisionEvent]);

  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  return {
    ...derived,
    isModalOpen,
    openModal,
    closeModal,
  };
}
