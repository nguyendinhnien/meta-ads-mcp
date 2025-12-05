// components/queue-actions/hooks/useQueueActionsFilters.ts
import {
  createDefaultFilters,
  OptimizerFilterOptions,
  OptimizerFilters,
  OptimizerFilterType,
} from "@/components/custom/campaign-rules/rule-filter";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { addDays } from "date-fns";
import { useCallback, useMemo, useState } from "react";
import { useKeysProvider } from "../../hooks/use-keys-provider";

const ENABLED_FILTERS: OptimizerFilterType[] = [
  "target",
  "campaignName",
  "adsetName",
  "ruleName",
  "game",
  "platform",
  "countryCode",
  "dateRange",
];

export function useQueueActionsFilters() {
  // Memoize values from keys
  const {
    filteredGames,
    filteredCountries,
    adAccountId,
    adAccounts,
    defaultAdAccountId,
    handleChangeAdAccount,
  } = useKeysProvider();

  // Memoize filter options
  const filterOptions: OptimizerFilterOptions = useMemo(
    () => ({
      targetOptions: getEnabledOptions("typeTarget"),
      gameOptions: filteredGames.map((game) => ({
        value: game.appNameID,
        label: `${game.appNameID} (${game.appName})`,
      })),
      platformOptions: getEnabledOptions("platformsDevice"),
      countryCodeOptions: filteredCountries.map((country: any) => ({
        value: country.code,
        label: `${country.code.toUpperCase()} - ${country.name}`,
      })),
    }),
    [filteredGames, filteredCountries],
  );

  // Memoize initial filters
  const initialFilters = useMemo(
    () => ({
      dateRange: {
        from: addDays(new Date(), -7),
        to: new Date(),
      },
    }),
    [],
  );

  const [ruleFilters, setRuleFilters] = useState<OptimizerFilters>(() =>
    createDefaultFilters(initialFilters),
  );

  const handleFiltersChange = useCallback((newFilters: OptimizerFilters) => {
    setRuleFilters(newFilters);
  }, []);

  const [isFiltersOpen, setIsFiltersOpen] = useState(true);

  return {
    ruleFilters,
    filterOptions,
    enabledFilters: ENABLED_FILTERS,
    isFiltersOpen,
    setIsFiltersOpen,
    handleFiltersChange,
    adAccounts,
    defaultAdAccountId,
    adAccountId,
    handleChangeAdAccount,
  };
}
