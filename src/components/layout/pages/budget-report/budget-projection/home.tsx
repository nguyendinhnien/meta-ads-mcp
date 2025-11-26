"use client";

import type { BudgetMetadata, CreateOrUpdateReportRequest, ReportIdentifier, ReportResponse } from "@/components/layout/pages/budget-report/types-budget-report";
import { Button } from "@/components/ui/button";
import { useKeys } from "@/providers/keys-provider";
import { format, subYears } from "date-fns";
import { CheckIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../components/budget-filter";
import { useApiBudgetReport, type BudgetReportFilter } from "../hooks/use-api-budget-report";
import { BudgetTable } from "./budget-table";

function convertGroupBy(filters: BudgetFilterState): string[] {
  return filters.groupBy || [];
}

function convertFilters(filters: BudgetFilterState): BudgetReportFilter {
  const activeFilters: BudgetReportFilter = {};
  if (filters.country.length > 0) activeFilters.country = filters.country;
  if (filters.gameGroup.length > 0) activeFilters.game_group = filters.gameGroup;
  if (filters.portal.length > 0) activeFilters.portal = filters.portal;
  if (filters.platform.length > 0) activeFilters.platform = filters.platform;
  if (filters.version) activeFilters.version = filters.version;
  return activeFilters;
}

// Check report have change
export type ReportEditableKeys = keyof Pick<
  ReportResponse,
  | "gross_rev"
  | "net_rev"
  | "fb_app_install"
  | "fb_boost_post"
  | "google"
  | "apple"
  | "avow"
  | "apploving"
>;

interface FieldDiff {
  field: ReportEditableKeys;
  valueA: number;
  valueB: number;
  delta: number; // The difference
}

const compareSelectedFields = (
  reportA: Partial<ReportResponse>,
  reportB: Partial<ReportResponse>,
  fieldsToCompare: ReportEditableKeys[] = [
    'gross_rev',
    'net_rev',
    'fb_app_install',
    'fb_boost_post',
    'google',
    'apple',
    'avow',
    'apploving'
  ]
): FieldDiff[] => {

  return fieldsToCompare.map(key => {
    const valA = reportA[key] ?? 0;
    const valB = reportB[key] ?? 0;
    const delta = valA - valB;
    return {
      field: key,
      valueA: valA,
      valueB: valB,
      delta: delta
    };
  });
};

export function BudgetProjectionSection() {
  const { keys } = useKeys();
  const games = useMemo(() => keys.games || [], [keys.games]);
  const workspace = useMemo(() => keys.workspace, [keys.workspace]);
  const adAccounts = useMemo(() => keys.adAccounts || [], [keys.adAccounts]);
  const currentAdAccount = useMemo(() => adAccounts[0], [adAccounts]);

  const {
    getBudgetReports,
    getMetadata,
    createOrUpdateReport,
    approveReports,
    declineReports
  } = useApiBudgetReport();

  const [data, setData] = useState<ReportResponse[]>([]);
  const [metadata, setMetadata] = useState<BudgetMetadata>({
    countries: [],
    game_groups: [],
    portals: [],
    platforms: []
  });
  const [loading, setLoading] = useState(false);

  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<ReportResponse | null>(null);

  const [showFilters, setShowFilters] = useState(true);

  // State for new reusable filter component
  const [filters, setFilters] = useState<BudgetFilterState>(createDefaultFilters);

  // Handle filter changes
  // Extract fetchData as a standalone callback
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const report_month = filters.month;
      const activeFilters: BudgetReportFilter = convertFilters(filters);
      const groupBy = convertGroupBy(filters);

      const response = await getBudgetReports({
        report_month: report_month,
        filters: activeFilters,
        group_by: groupBy,
      });

      setData(response);
    } catch (error) {
      console.error("Failed to fetch budget reports:", error);
    } finally {
      setLoading(false);
    }
  }, [filters, getBudgetReports]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch metadata on mount
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const meta = await getMetadata();
        setMetadata(meta);
      } catch (error) {
        console.error("Failed to fetch metadata:", error);
      }
    };
    fetchMetadata();
  }, [getMetadata]);

  // Generate month options for the last 2 years in YYYY-MM format
  const monthOptions = useMemo(() => {
    const options: Array<{ value: string; label: string }> = [];
    const currentDate = new Date();
    const twoYearsAgo = subYears(currentDate, 2);

    // Generate months from 2 years ago to current month
    let date = new Date(twoYearsAgo.getFullYear(), twoYearsAgo.getMonth(), 1);
    const endDate = currentDate;

    while (date <= endDate) {
      const value = format(date, 'yyyy-MM'); // yyyy-MM format for backend
      const label = format(date, 'MM/yyyy'); // Human-readable format
      options.push({
        value,
        label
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
    countryOptions: metadata?.countries.map((country: string) => ({
      value: country,
      label: country
    })),
    platformOptions: [
      { value: "IOS", label: "iOS" },
      { value: "AND", label: "Android" },
      { value: "WEB", label: "Web" },
    ],
    gameGroupOptions: metadata?.game_groups.map((game_group: string) => ({
      value: game_group,
      label: game_group
    })),
    portalOptions: metadata?.portals.map((portal: string) => ({
      value: portal,
      label: portal
    })),
    monthOptions,
    versionOptions: [
      { value: "*", label: "All" },
      { value: "v1", label: "Version 1" },
      { value: "v2", label: "Version 2" },
    ],
  };

  const enabledFilters: BudgetFilterType[] = [
    'groupBy', 'country', 'gameGroup', 'portal', 'platform', 'month', 'version'
  ];

  // Handle filter changes from the reusable component
  const handleFiltersChange = useCallback((newFilters: BudgetFilterState) => {
    // using function to force rerender
    setFilters(() => ({ ...newFilters }));
  }, []);


  // Handler for approving selected reports
  const handleApproveReports = useCallback(async () => {
    if (selectedRows.size === 0) {
      alert("Please select at least one report to approve");
      return;
    }

    const pendingReports = data.filter(
      item => item.status === "pending"
    );

    if (pendingReports.length === 0) {
      alert("No pending reports selected");
      return;
    }

    if (!confirm(`Are you sure you want to approve ${pendingReports.length} report(s)? This will create a new version for all reports in the affected months.`)) {
      return;
    }

    try {
      setLoading(true);
      //await approveReports(pendingReports.map(r => r.id));

      // Refresh data after approval
      fetchData();
      setSelectedRows(new Set());
      alert("Reports approved successfully!");
    } catch (error) {
      console.error("Failed to approve reports:", error);
      alert("Failed to approve reports. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [selectedRows.size, data, fetchData]);

  // Handle row selection toggle
  const handleRowSelect = useCallback((identifier: ReportIdentifier) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      return newSet;
    });
  }, []);

  // Handle select all toggle
  const handleSelectAll = useCallback(() => {
    if (selectedRows.size === data.length) {
      setSelectedRows(new Set());
    } else {
      //setSelectedRows(new Set(data.map(item => item.id)));
    }
  }, [selectedRows.size, data]);

  // Handle create new report from table
  const handleCreateReport = useCallback(async (
    data: CreateOrUpdateReportRequest
  ) => {
    try {
      setLoading(true);
      await createOrUpdateReport(data);

      // Refresh data to show new report
      await fetchData();
    } catch (error) {
      console.error("Failed to create report:", error);
      throw error; // Re-throw to let table component handle error display
    } finally {
      setLoading(false);
    }
  }, [createOrUpdateReport, fetchData]);

  // Handle inline update report
  const handleCreateReportChange = useCallback(async (
    identifier: ReportIdentifier,
    updatedData: Partial<ReportResponse>
  ) => {
    try {
      // Find the original report using identifier
      const originalReport = data.find(report =>
        report.portal === identifier.portal &&
        report.platform === identifier.platform &&
        report.report_month === identifier.report_month &&
        report.version === identifier.version
      );

      if (!originalReport) {
        throw new Error("Report not found");
      }

      // Check if any values have actually changed
      const comparison = compareSelectedFields(originalReport, updatedData);
      const hasChanges = Object.keys(updatedData).some(key => {
        const typedKey = key as keyof typeof updatedData;
        return updatedData[typedKey] !== undefined &&
          updatedData[typedKey] !== originalReport[typedKey];
      });

      if (!hasChanges) {
        alert("No changes detected. Please modify at least one value before updating.");
        return;
      }

      // Construct request including version
      const reportData: CreateOrUpdateReportRequest = {
        portal: identifier.portal,
        platform: identifier.platform,
        report_month: identifier.report_month,
        gross_rev: (updatedData.gross_rev ?? originalReport.gross_rev),
        net_rev: (updatedData.net_rev ?? originalReport.net_rev),
        fb_app_install: (updatedData.fb_app_install ?? originalReport.fb_app_install),
        fb_boost_post: (updatedData.fb_boost_post ?? originalReport.fb_boost_post),
        google: (updatedData.google ?? originalReport.google),
        apple: (updatedData.apple ?? originalReport.apple),
        avow: (updatedData.avow ?? originalReport.avow),
        apploving: (updatedData.apploving ?? originalReport.apploving),
      };

      // Call API to update report
      const updatedReport = await createOrUpdateReport(reportData);

      // Update state using identifier
      setData(prevData => prevData.map(report => {
        const matchesReport =
          report.portal === identifier.portal &&
          report.platform === identifier.platform &&
          report.report_month === identifier.report_month &&
          report.version === identifier.version;
        return matchesReport ? updatedReport : report;
      }));
    } catch (error) {
      console.error("Failed to update report:", error);
      throw error; // Re-throw to keep row in edit mode
    }
  }, [data, createOrUpdateReport]);

  // Handle individual report approval
  const handleApproveChanges = useCallback(async (
    identifiers: ReportIdentifier[]
  ) => {
    try {
      setLoading(true);

      // Call API with version client is viewing
      const updatedReports = await approveReports(identifiers);

      // Update state using updatedReports
      setData(prevData => prevData.map(report => {
        // Find the original report inlcude in updatedReports
        const matchesReport = updatedReports.find(updatedReport =>
          report.portal === updatedReport.portal &&
          report.platform === updatedReport.platform &&
          report.report_month === updatedReport.report_month
        );

        return matchesReport ? matchesReport : report;
      }));

      alert("Report approved successfully!");
    } catch (error) {
      console.error("Failed to approve report:", error);
      alert("Failed to approve report. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [approveReports]);

  // Handle individual report decision (decline)
  const handleDeclideChanges = useCallback(async (
    identifiers: ReportIdentifier[]
  ) => {
    try {
      setLoading(true);

      // Call API with version client is viewing
      const updatedReports = await declineReports(identifiers);

      // Update state using updatedReports
      setData(prevData => prevData.map(report => {
        // Find the original report inlcude in updatedReports
        const matchesReport = updatedReports.find(updatedReport =>
          report.portal === updatedReport.portal &&
          report.platform === updatedReport.platform &&
          report.report_month === updatedReport.report_month
        );

        return matchesReport ? matchesReport : report;
      }));
      alert("Report declined successfully!");
    } catch (error) {
      console.error("Failed to decline report:", error);
      alert("Failed to decline report. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [declineReports]);

  return (
    <div className="py-6 px-6 max-h-dvh">
      {/* Header */}
      <div className="mb-6">
        {/* <div className="mb-6 flex justify-between items-center"> */}
        <h1 className="text-2xl font-bold mb-4">Budget Projection</h1>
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
        }}
        onClear={() => {
        }}
      />

      {/* Action Buttons */}
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="default"
          onClick={handleApproveReports}
          disabled={selectedRows.size === 0 || loading}
        >
          <CheckIcon className="mr-2 h-4 w-4" />
          Approve Selected ({selectedRows.size})
        </Button>
        {/* Create Report button removed - now using inline table row */}
      </div>

      {/* Budget Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-muted-foreground">Loading budget reports...</div>
        </div>
      ) : (
        <BudgetTable
          data={data}
          metadata={metadata}
          groupBy={filters.groupBy}
          selectedRows={selectedRows}
          onRowSelect={handleRowSelect}
          onCreateReportChange={handleCreateReportChange}
          onApproveChanges={handleApproveChanges}
          onDecideChanges={handleDeclideChanges}
          currentMonth={filters.month}
          onCreateReport={handleCreateReport}
        />
      )
      }
    </div >
  );
}
