// components/queue-actions/hooks/useQueueActionsFilters.ts
import {
  createDefaultFilters,
  OptimizerFilterOptions,
  OptimizerFilters,
  OptimizerFilterType,
} from "@/components/custom/campaign-rules/rule-filter";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useKeys } from "@/providers/keys-provider";
import { addDays } from "date-fns";
import { useCallback, useMemo, useState } from "react";

export function useQueueActionsFilters() {
  const { keys } = useKeys();
  // Memoize values from keys
  const games = useMemo(() => keys.games || [], [keys.games]);
  const workspace = useMemo(() => keys.workspace, [keys.workspace]);
  const countries = useMemo(() => keys.countries || [], [keys.countries]);
  const filteredCountries = useMemo(() => {
    if (!Array.isArray(countries) || !Array.isArray(workspace?.manageCountries)) {
      return [];
    }
    return countries
      .filter((country: any) => workspace.manageCountries.includes(country.code))
      .sort((a: any, b: any) => a.code.localeCompare(b.code));
  }, [countries, workspace]);

  // Memoize filter options
  const filterOptions: OptimizerFilterOptions = useMemo(
    () => ({
      targetSingleOptions: getEnabledOptions("typeTarget"),
      gameOptions: games.map((game) => ({
        value: game.appNameID,
        label: `${game.appNameID} (${game.appName})`,
      })),
      platformOptions: getEnabledOptions("platformsDevice"),
      countryCodeOptions: filteredCountries.map((country: any) => ({
        value: country.code,
        label: `${country.code.toUpperCase()} - ${country.name}`,
      })),
    }),
    [games, filteredCountries],
  );

  // Memoize enabled filters array
  const enabledFilters: OptimizerFilterType[] = useMemo(
    () => [
      "targetSingle",
      "ruleName",
      "dateRange",
      "game",
      "platform",
      "countryCode",
      "campaignName",
      "adsetName",
    ],
    [],
  );

  // Memoize initial filters
  const initialFilters = useMemo(
    () => ({
      dateRange: {
        from: addDays(new Date(), -7),
        to: new Date(),
      },
      targetSingle: "campaign",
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
    enabledFilters,
    isFiltersOpen,
    setIsFiltersOpen,
    handleFiltersChange,
  };
}
