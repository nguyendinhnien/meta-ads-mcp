"use client";

import { Button } from "@/components/ui/button";
import type { ReportResponse } from "@/components/layout/pages/budget-report/types-budget-report";
import { PaginatedResponse } from "@/lib/types-rule";
import { useKeys } from "@/providers/keys-provider";
import { format, subYears } from "date-fns";
import { SlidersHorizontalIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../components/budget-filter";
import { useApiBudgetReport, type BudgetReportFilter } from "../hooks/use-api-budget-report";
import { BudgetTable } from "./budget-table";

export function BudgetProjectionSection() {
  const { keys } = useKeys();
  const games = useMemo(() => keys.games || [], [keys.games]);
  const workspace = useMemo(() => keys.workspace, [keys.workspace]);
  const adAccounts = useMemo(() => keys.adAccounts || [], [keys.adAccounts]);
  const currentAdAccount = useMemo(() => adAccounts[0], [adAccounts]);
  const countries = useMemo(() => keys.countries, [keys.countries]);
  const filteredCountries =
    Array.isArray(countries) &&
      Array.isArray(workspace?.manageCountries)
      ? countries.filter(
        (country: any) =>
          workspace.manageCountries.includes(country.code)
      ).sort((a: any, b: any) => a.code.localeCompare(b.code))
      : [];


  const { getBudgetReports } = useApiBudgetReport();

  const [data, setData] = useState<PaginatedResponse<ReportResponse>>({ items: [], metadata: { page: 1, page_size: 20, total: 0, pages: 0, has_next: false, has_prev: false } });
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(true);

  // State for new reusable filter component
  const [filters, setFilters] = useState<BudgetFilterState>(createDefaultFilters);

  const convertGroupBy = useCallback((): string[] => {
    console.log("convertGroupBy", filters.groupBy);
    return filters.groupBy || [];
  }, [filters.groupBy]);

  const convertFilters = useCallback((): BudgetReportFilter => {
    console.log("convertFilters");
    const activeFilters: BudgetReportFilter = {};
    if (filters.countryCode.length > 0) activeFilters.country_code = filters.countryCode;
    if (filters.gameGroup.length > 0) activeFilters.game_group = filters.gameGroup;
    if (filters.portal.length > 0) activeFilters.portal = filters.portal;
    if (filters.platform.length > 0) activeFilters.platform = filters.platform;
    if (filters.month) activeFilters.month = filters.month;
    if (filters.version) activeFilters.version = filters.version;
    return activeFilters;
  }, [filters.countryCode, filters.gameGroup, filters.month, filters.platform, filters.portal, filters.version]);

  // Handle pagination and filter changes
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const activeFilters: BudgetReportFilter = convertFilters();
        const groupBy = convertGroupBy();

        const response = await getBudgetReports({
          page: 1,
          page_size: 100,
          filters: activeFilters,
          group_by: groupBy,
        });

        setData(response);
      }
      catch (error) {
        console.error("Failed to fetch budget reports:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentPage, filters, convertFilters, convertGroupBy, getBudgetReports]);


  // Generate month options for the last 2 years
  const monthOptions = useMemo(() => {
    const options: Array<{ value: string; label: string }> = [];
    const currentDate = new Date();
    const twoYearsAgo = subYears(currentDate, 2);

    // Generate months from 2 years ago to current month
    let date = new Date(twoYearsAgo.getFullYear(), twoYearsAgo.getMonth(), 1);
    const endDate = currentDate;

    while (date <= endDate) {
      const value = format(date, 'MM/yyyy');
      options.push({
        value,
        label: value
      });

      // Move to next month
      date = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    }

    return options.reverse(); // Most recent first
  }, []);

  const filterOptions: BudgetFilterOptions = {
    groupByOptions: [
      { value: "country", label: "Country" },
      { value: "game_group", label: "Game Group" },
      { value: "portal", label: "Portal" },
      { value: "platform", label: "Platform" },
    ],
    countryCodeOptions: filteredCountries.map((country: any) => ({
      value: country.code,
      label: `${country.code.toUpperCase()} - ${country.name}`
    })),
    platformOptions: [
      { value: "IOS", label: "iOS" },
      { value: "AND", label: "Android" },
      { value: "WEB", label: "Web" },
    ],
    gameGroupOptions: [
      { value: "group_1", label: "Group 1" },
      { value: "group_2", label: "Group 2" },
      { value: "group_3", label: "Group 3" },
    ],
    portalOptions: [
      { value: "portal_1", label: "Portal 1" },
      { value: "portal_2", label: "Portal 2" },
      { value: "portal_3", label: "Portal 3" },
    ],
    monthOptions,
    versionOptions: [
      { value: "*", label: "All" },
      { value: "v1", label: "Version 1" },
      { value: "v2", label: "Version 2" },
    ],
  };

  const enabledFilters: BudgetFilterType[] = [
    'groupBy', 'countryCode', 'gameGroup', 'portal', 'platform', 'month', 'version'
  ];

  // Handle filter changes from the reusable component
  const handleFiltersChange = useCallback((newFilters: BudgetFilterState) => {
    // using function to force rerender
    setFilters(() => ({ ...newFilters }));
  }, []);

  return (
    <div className="py-6 px-6 max-h-dvh
">
      {/* Header with Filter Toggle */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold">Budget Projection</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      <BudgetFilterGroup
        filters={filters}
        onFiltersChange={handleFiltersChange}
        enabledFilters={enabledFilters}
        filterOptions={filterOptions}
        isVisible={showFilters}
        onToggleVisibility={() => setShowFilters(!showFilters)}
        onSearch={() => {
          if (currentPage !== 1) setCurrentPage(1);
        }}
        onClear={() => {
          setCurrentPage(1);
        }}
      />

      {/* Budget Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-muted-foreground">Loading budget reports...</div>
        </div>
      ) : (
        <BudgetTable data={data.items} groupBy={filters.groupBy} />
      )}
    </div>
  );
}
