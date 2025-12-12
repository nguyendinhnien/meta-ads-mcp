"use client";

import ConfirmAlert from "@/components/custom/confirm-alert";
import InputDialog from "@/components/custom/input-dialog";
import { Button } from "@/components/ui/button";
import { capitalizeFirstLetter } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { format, subYears } from "date-fns";
import { CheckIcon, CopyIcon, PlusIcon, SlidersHorizontalIcon, TrashIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BUDGET_REPORT_MANAGER_WORKSPACE_CODE, BUDGET_REPORT_PROJECTION_ROLE } from "../budget-report-constants";
import { BudgetFilterGroup, BudgetFilterOptions, BudgetFilterState, BudgetFilterType, createDefaultFilters } from "../components/budget-filter";
import { useApiBudgetReport, type BudgetReportFilter } from "../hooks/use-api-budget-report";
import { BudgetApprovedDialog } from "./budget-history-table";
import type { BudgetMetadata, CreateOrUpdateReportRequest, ReportIdentifier, ReportResponse } from "./budget-projection-types";
import { canManageFieldsForMonth, formatVersion, getMktFieldsForMonth } from "./budget-projection-utils";
import { BudgetTable } from "./budget-table";
import { getReportIdentifier, getRowId } from "./budget-table.extensions";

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

// Field difference interface for comparing report changes
interface FieldDiff {
  field: string;
  valueA: number;
  valueB: number;
  delta: number; // The difference
}

const compareSelectedFields = (
  reportA: Partial<ReportResponse>,
  reportB: Partial<ReportResponse>,
  report_month: string,
  metadata: BudgetMetadata
): FieldDiff[] => {
  const diffs: FieldDiff[] = [];

  // Compare gross_rev and net_rev
  ['gross_rev', 'net_rev'].forEach(key => {
    const valA = reportA[key as keyof ReportResponse] as number ?? 0;
    const valB = reportB[key as keyof ReportResponse] as number ?? 0;
    diffs.push({
      field: key,
      valueA: valA,
      valueB: valB,
      delta: valA - valB
    });
  });

  // Compare mkt fields dynamically
  Object.keys(metadata.mkt_fields[report_month]).forEach((mktKey) => {
    const valA = reportA.mkt?.[mktKey] ?? 0;
    const valB = reportB.mkt?.[mktKey] ?? 0;
    diffs.push({
      field: `mkt.${mktKey}`,
      valueA: valA,
      valueB: valB,
      delta: valA - valB
    });
  });

  return diffs;
};

export function BudgetProjectionSection() {
  const { keys } = useKeys();
  const {
    getBudgetReports,
    getMetadata,
    cloneLastMonthReport,
    createOrUpdateReport,
    approveReports,
    declineReports,
    updateMktField,
    deleteReport,
  } = useApiBudgetReport();

  // Permission check: Only approverL2 can access this page
  const userInfo = keys?.userInfo;
  // const allCountries = keys?.countries ?? [];
  const role = userInfo?.workspaces?.find((w) => w.workspaceCode === BUDGET_REPORT_MANAGER_WORKSPACE_CODE)?.role ?? "";
  const hasPermission = BUDGET_REPORT_PROJECTION_ROLE.includes(role);
  const isApproveL2 = role === "approverL2";

  const [data, setData] = useState<ReportResponse[]>([]);
  const [metadata, setMetadata] = useState<BudgetMetadata>({
    countries: [],
    game_groups: [],
    portals: [],
    platforms: [],
    mkt_fields: {},
    versions: []
  });
  const [loading, setLoading] = useState(false);

  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());

  // State for history dialog
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedHistoryReport, setSelectedHistoryReport] = useState<ReportIdentifier | null>(null);

  // State for delete confirmation dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<ReportIdentifier | null>(null);

  // State for mkt field dialogs
  const [mktFieldKeyDialogOpen, setMktFieldKeyDialogOpen] = useState(false);
  const [mktFieldNameDialogOpen, setMktFieldNameDialogOpen] = useState(false);
  const [deleteMktFieldDialogOpen, setDeleteMktFieldDialogOpen] = useState(false);
  const [mktFieldDeleteConfirmOpen, setMktFieldDeleteConfirmOpen] = useState(false);
  const [pendingMktFieldKey, setPendingMktFieldKey] = useState("");
  const [mktFieldToDelete, setMktFieldToDelete] = useState("");

  const [showFilters, setShowFilters] = useState(true);

  // State for new reusable filter component
  const [filters, setFilters] = useState<BudgetFilterState>(createDefaultFilters);

  // Get mkt_fields for the applied filter month
  const currentMktFields = useMemo(() =>
    getMktFieldsForMonth(metadata, filters.month),
    [metadata, filters.month]
  );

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

      // Sort by portal then platform
      const sortedResponse = response.sort((a, b) => {
        // Ensure "other" portal always comes last
        if (a.portal === "other" || a.platform === "other" || a.country === "other" || a.game_group === "other") return 1;
        if (b.portal === "other" || b.platform === "other" || b.country === "other" || b.game_group === "other") return -1;

        if (a.portal !== b.portal) {
          return a.portal.localeCompare(b.portal);
        }
        if (a.country !== b.country) {
          return a.country.localeCompare(b.country);
        }
        if (a.game_group !== b.game_group) {
          return a.game_group.localeCompare(b.game_group);
        }
        return a.platform.localeCompare(b.platform);
      });

      setData(sortedResponse);
    } catch (error) {
      console.error("Failed to fetch budget reports:", error);
    } finally {
      setLoading(false);
    }
  }, [filters, getBudgetReports]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchMetadata = useCallback(async () => {
    try {
      const meta = await getMetadata();
      setMetadata(meta);
    } catch (error) {
      console.error("Failed to fetch metadata:", error);
    }
  }, [getMetadata]);

  // Fetch metadata on mount
  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  // Generate month options for the last 2 years in yyyy-MM format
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



  // Compute versionOptions based on selected month
  const versionOptions = useMemo(() => {
    const currentMonth = format(new Date(), 'yyyy-MM');
    const isCurrentMonth = filters.month === currentMonth;

    if (isCurrentMonth) {
      // Show Latest + metadata versions for current month
      const latestOption = { value: "*", label: "Latest" };
      const metadataVersionOptions = (metadata?.versions || [])
        .map((version: string) => ({
          value: version,
          label: formatVersion(version)
        }))
        .sort((a, b) => {
          // Parse version format: yyyymmdd.x
          const [dateA, numA] = a.value.split('.');
          const [dateB, numB] = b.value.split('.');

          // Compare dates first
          const dateCompare = dateB.localeCompare(dateA);
          if (dateCompare !== 0) return dateCompare;

          // If dates are equal, compare numeric suffixes as numbers
          return (parseInt(numB) || 0) - (parseInt(numA) || 0);
        });

      return [latestOption, ...metadataVersionOptions];
    } else {
      // Show only Latest for past months
      return [{ value: "*", label: "Latest" }];
    }
  }, [filters.month, metadata?.versions]);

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
    // countryOptions: metadata?.countries.map((country: string) => {
    //   const countryObj = allCountries.find((c) => c.code.toLowerCase() === country.toLowerCase());
    //   return {
    //     value: country,
    //     label: (countryObj)
    //       ? `${countryObj.code.toUpperCase()} - ${countryObj.name}`
    //       : country
    //   };
    // }),
    platformOptions: [
      { value: "IOS", label: "iOS" },
      { value: "AND", label: "Android" },
    ],
    gameGroupOptions: metadata?.game_groups.map((game_group: string) => ({
      value: game_group,
      label: capitalizeFirstLetter(game_group)
    })),
    portalOptions: metadata?.portals.map((portal: string) => ({
      value: portal,
      label: portal
    })),
    monthOptions,
    versionOptions,
  };

  const enabledFilters: BudgetFilterType[] = [
    'groupBy', 'country', 'gameGroup', 'portal', 'platform', 'month', 'version'
  ];

  // Handle filter changes from the reusable component
  const handleFiltersChange = useCallback((newFilters: BudgetFilterState) => {
    // using function to force rerender
    setFilters(() => ({ ...newFilters }));
  }, []);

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
      const comparison = compareSelectedFields(originalReport, updatedData, identifier.report_month, metadata);
      const hasChanges = comparison.some(diff => diff.delta !== 0);

      if (!hasChanges) {
        toast.warning("No changes detected. Please modify at least one value before updating.");
        return;
      }

      // Construct request with mkt object
      const reportData: CreateOrUpdateReportRequest = {
        portal: identifier.portal,
        platform: identifier.platform,
        report_month: identifier.report_month,
        gross_rev: updatedData.gross_rev ?? originalReport.gross_rev,
        net_rev: updatedData.net_rev ?? originalReport.net_rev,
        mkt: updatedData.mkt ?? originalReport.mkt,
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

      // Add metadata versions list (ensure no duplicates)
      setMetadata(prev => ({
        ...prev,
        versions: Array.from(new Set([...prev.versions, updatedReport.version]))
      }));

    } catch (error: any) {
      toast.error("Edit report failed for: " + error?.detail);
    }
  }, [data, metadata, createOrUpdateReport]);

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

      toast.success("Report approved successfully!");
    } catch (error) {
      console.error("Failed to approve report:", error);
      toast.error("Failed to approve report. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [approveReports]);

  // Handle individual report decision (decline)
  const handleDeclineChanges = useCallback(async (
    identifiers: ReportIdentifier[]
  ) => {
    try {
      setLoading(true);

      // Call API with version client is viewing
      const updatedReports = await declineReports(identifiers);

      // Update state using updatedReports
      setData(prevData => {
        const getReportKey = (r: any) =>
          `${r.portal}-${r.platform}-${r.report_month}`;

        const declinedKeys = new Set(identifiers.map(getReportKey));
        const updatedKeys = new Set(updatedReports.map(getReportKey));
        const filteredPrevData = prevData.filter(report => {
          const key = getReportKey(report);
          // Keep the report if it was not declined AND the API didn't return an updated version of it.
          return !declinedKeys.has(key) && !updatedKeys.has(key);
        });

        return [...filteredPrevData, ...updatedReports];
      });
      toast.success("Report declined successfully!");
    } catch (error) {
      console.error("Failed to decline report:", error);
      toast.error("Failed to decline report. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [declineReports]);

  // Calculate selected pending rows count
  const selectedPendingCount = useMemo(() => {
    return data.filter(row =>
      row.status === "pending" && selectedRows.has(getRowId(row))
    ).length;
  }, [data, selectedRows]);

  // Handler for approve/decline selected reports
  const handleSelectedAction = useCallback(async (isApproved: boolean) => {
    if (selectedRows.size === 0) {
      toast.warning("Please select at least one report to approve");
      return;
    }

    const pendingReports = data.filter(
      item => item.status === "pending"
    );

    if (pendingReports.length === 0) {
      toast.warning("No pending reports selected");
      return;
    }

    try {
      if (isApproved) {
        await handleApproveChanges(pendingReports.map(r => getReportIdentifier(r)));
      } else {
        await handleDeclineChanges(pendingReports.map(r => getReportIdentifier(r)));
      }

      // Refresh data after approval
      setSelectedRows(new Set());
    } catch (error) {
      console.error("Failed to approve reports:", error);
      toast.error("Failed to approve reports. Please try again.");
    }
  }, [data, handleApproveChanges, handleDeclineChanges, selectedRows.size]);

  // Handle row selection toggle
  const handleRowSelect = useCallback((rowData: ReportResponse) => {
    const rowId = getRowId(rowData);
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(rowId)) {
        newSet.delete(rowId);
      } else {
        newSet.add(rowId);
      }
      return newSet;
    });
  }, []);

  // Handle select all toggle (only pending rows)
  const handleSelectAll = useCallback(() => {
    const pendingRows = data.filter(row => row.status === "pending");
    const pendingRowIds = pendingRows.map(row => getRowId(row));
    const allPendingSelected = pendingRowIds.every(id => selectedRows.has(id));

    if (allPendingSelected) {
      // Deselect all pending rows
      setSelectedRows(prev => {
        const newSet = new Set(prev);
        pendingRowIds.forEach(id => newSet.delete(id));
        return newSet;
      });
    } else {
      // Select all pending rows
      setSelectedRows(prev => new Set([...prev, ...pendingRowIds]));
    }
  }, [data, selectedRows]);

  //  Handle clone last month
  const handleCloneLastMonth = useCallback(async () => {
    try {
      setLoading(true);
      await cloneLastMonthReport(filters.month);
      fetchData();
      toast.success("Last month cloned successfully!");
    } catch (error) {
      console.error("Failed to clone last month:", error);
      toast.error("Failed to clone last month. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [cloneLastMonthReport, fetchData, filters.month]);

  // Handler for creating a new MKT field - step 1: get key
  const handleCreateMktField = useCallback(() => {
    setMktFieldKeyDialogOpen(true);
  }, []);

  // Handle mkt field key confirmation
  const handleMktFieldKeyConfirm = useCallback((key: string) => {
    setPendingMktFieldKey(key);
    setMktFieldKeyDialogOpen(false);
    setMktFieldNameDialogOpen(true);
  }, []);

  // Handle mkt field name confirmation and create
  const handleMktFieldNameConfirm = useCallback(async (name: string) => {
    setMktFieldNameDialogOpen(false);
    setLoading(true);
    try {
      const report_month = filters.month;
      await updateMktField(pendingMktFieldKey, name, report_month, "create");
      await fetchMetadata();
      toast.success(`Marketing Field '${name}' created successfully!`);
      setPendingMktFieldKey("");
    } catch (error) {
      console.error("Failed to create MKT field:", error);
      toast.error("Failed to create Marketing Field. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [filters.month, updateMktField, pendingMktFieldKey, fetchMetadata]);

  // Handler for deleting an MKT field - step 1: prompt for field name
  const handleDeleteMktField = useCallback(() => {
    const currentFields = Object.keys(currentMktFields);
    if (currentFields.length === 0) {
      toast.warning("No marketing fields to delete.");
      return;
    }
    setDeleteMktFieldDialogOpen(true);
  }, [currentMktFields]);

  // Handle mkt field delete input confirmation
  const handleMktFieldDeleteInput = useCallback((fieldName: string) => {
    const currentFields = Object.keys(currentMktFields);
    if (!currentFields.includes(fieldName)) {
      toast.warning(`Field '${fieldName}' not found.`);
      return;
    }
    setMktFieldToDelete(fieldName);
    setDeleteMktFieldDialogOpen(false);
    setMktFieldDeleteConfirmOpen(true);
  }, [currentMktFields]);

  // Handle mkt field delete confirmation
  const handleMktFieldDeleteConfirm = useCallback(async () => {
    setLoading(true);
    try {
      const report_month = filters.month;
      await updateMktField(mktFieldToDelete, "", report_month, "delete");
      await fetchMetadata();
      toast.success(`Marketing Field '${mktFieldToDelete}' deleted successfully!`);
      setMktFieldToDelete("");
    } catch (error) {
      console.error("Failed to delete MKT field:", error);
      toast.error("Failed to delete Marketing Field. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [filters.month, updateMktField, mktFieldToDelete, fetchMetadata]);

  // Handle show history
  const handleShowHistory = useCallback((identifier: ReportIdentifier) => {
    setSelectedHistoryReport(identifier);
    setHistoryDialogOpen(true);
  }, []);

  // Handle delete report - opens confirmation dialog
  const handleDeleteReport = useCallback(async (identifier: ReportIdentifier) => {
    setReportToDelete(identifier);
    setDeleteDialogOpen(true);
  }, []);

  // Confirm and execute delete
  const handleConfirmDelete = useCallback(async () => {
    if (!reportToDelete) return;

    try {
      setLoading(true);

      // Call API without version field
      await deleteReport({
        portal: reportToDelete.portal,
        platform: reportToDelete.platform,
        report_month: reportToDelete.report_month,
      });

      // Remove deleted report from state
      setData(prevData =>
        prevData.filter(report =>
          !(report.portal === reportToDelete.portal &&
            report.platform === reportToDelete.platform &&
            report.report_month === reportToDelete.report_month &&
            report.version === reportToDelete.version)
        )
      );

      toast.success("Report deleted successfully!");
    } catch (error: any) {
      console.error("Failed to delete report:", error);
      toast.error(`Failed to delete report: ${error?.response?.data?.detail || error?.message || "Please try again"}`);
    } finally {
      setLoading(false);
      setReportToDelete(null);
    }
  }, [reportToDelete, deleteReport]);

  if (!hasPermission) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center py-6 px-6 max-h-dvh">
        <div className="text-center">
          <h1 className="text-2xl font-bold">You do not have permission to access this page.</h1>
        </div>
      </div>
    );
  }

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
      {isApproveL2 ? (
        <div className="flex justify-end items-center gap-2 mb-4">
          {/* Clone last month button */}
          <Button
            onClick={handleCloneLastMonth}
            disabled={loading}>
            <CopyIcon className="mr-2 h-4 w-4" />
            Clone Last Month
          </Button>

          <Button
            onClick={handleCreateMktField}
            disabled={loading || !canManageFieldsForMonth(metadata, filters.month)}
            className="bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-400 disabled:text-gray-200"
          >
            <PlusIcon className="mr-2 h-4 w-4" />
            Create Mkt Field
          </Button>
          <Button
            onClick={handleDeleteMktField}
            disabled={loading || Object.keys(currentMktFields).length === 0 || !canManageFieldsForMonth(metadata, filters.month)}
            className="bg-red-600 hover:bg-red-700 text-white disabled:bg-gray-400 disabled:text-gray-200"
          >
            <TrashIcon className="mr-2 h-4 w-4" />
            Delete Mkt Field
          </Button>
          <Button
            onClick={() => handleSelectedAction(true)}
            disabled={selectedPendingCount === 0 || loading}
            className="bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-400 disabled:text-gray-200"
          >
            <CheckIcon className="mr-2 h-4 w-4" />
            Approve Selected ({selectedPendingCount})
          </Button>
          <Button
            onClick={() => handleSelectedAction(false)}
            disabled={selectedPendingCount === 0 || loading}
            className="bg-red-600 hover:bg-red-700 text-white disabled:bg-gray-400 disabled:text-gray-200"
          >
            <XIcon className="mr-2 h-4 w-4" />
            Decline Selected ({selectedPendingCount})
          </Button>
        </div>
      ) : (<div></div>)
      }

      {/* Budget Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-muted-foreground">Loading budget reports...</div>
        </div>
      ) : (
        <BudgetTable
          data={data}
          metadata={metadata}
          currentMonth={filters.month}
          groupBy={filters.groupBy}
          selectedRows={selectedRows}
          onRowToggle={handleRowSelect}
          onToggleAll={handleSelectAll}
          onCreateReportChange={handleCreateReportChange}
          onApproveChanges={handleApproveChanges}
          onDecideChanges={handleDeclineChanges}
          onCreateReport={handleCreateReport}
          onShowHistory={handleShowHistory}
          isApproveL2={isApproveL2}
          onDeleteReport={handleDeleteReport}
        />
      )
      }

      <BudgetApprovedDialog
        open={historyDialogOpen}
        onOpenChange={setHistoryDialogOpen}
        reportIdentifier={selectedHistoryReport}
        metadata={metadata}
      />

      <ConfirmAlert
        open={deleteDialogOpen}
        setOpen={setDeleteDialogOpen}
        title="Delete Budget Report"
        description={`Are you sure you want to delete the report for ${reportToDelete?.portal} - ${reportToDelete?.platform}? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
        isLoading={loading}
      />

      {/* MKT Field Creation Dialogs */}
      <InputDialog
        open={mktFieldKeyDialogOpen}
        setOpen={setMktFieldKeyDialogOpen}
        title="Create Marketing Field"
        description="Enter the key for the new Marketing Field (e.g., 'paid_cost')."
        label="Field Key"
        placeholder="paid_cost"
        confirmText="Next"
        onConfirm={handleMktFieldKeyConfirm}
      />

      <InputDialog
        open={mktFieldNameDialogOpen}
        setOpen={setMktFieldNameDialogOpen}
        title="Create Marketing Field"
        description="Enter the display name for the new Marketing Field (e.g., 'Paid Cost')."
        label="Field Name"
        placeholder="Paid Cost"
        confirmText="Create"
        onConfirm={handleMktFieldNameConfirm}
      />

      {/* MKT Field Deletion Dialogs */}
      <InputDialog
        open={deleteMktFieldDialogOpen}
        setOpen={setDeleteMktFieldDialogOpen}
        title="Delete Marketing Field"
        description={`Available fields: ${Object.keys(currentMktFields).join(', ')}`}
        label="Field Key to Delete"
        placeholder="Enter field key"
        confirmText="Next"
        onConfirm={handleMktFieldDeleteInput}
      />

      <ConfirmAlert
        open={mktFieldDeleteConfirmOpen}
        setOpen={setMktFieldDeleteConfirmOpen}
        title="Confirm Delete Marketing Field"
        description={`Are you sure you want to delete the Marketing Field: ${mktFieldToDelete}? This action cannot be undone.`}
        onConfirm={handleMktFieldDeleteConfirm}
        isLoading={loading}
      />
    </div >
  );
}
