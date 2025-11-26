"use client";

import type { BudgetMetadata, CreateOrUpdateReportRequest, ReportIdentifier, ReportResponse } from "@/components/layout/pages/budget-report/types-budget-report";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { CheckIcon, EditIcon, InfoIcon, PlusIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  COLUMN_GROUPS,
  COLUMN_WIDTHS,
  calculateStickyLeft,
  formatCellValue,
  formatPageCurrency,
  getColumnClasses,
  getReportIdentifier,
  getRowId,
} from "./budget-table.extensions";

interface BudgetTableProps {
  data: ReportResponse[];
  metadata: BudgetMetadata;
  groupBy?: string[];
  selectedRows?: Set<string>;
  onRowSelect?: (identifier: ReportIdentifier) => void;
  onCreateReportChange?: (
    identifier: ReportIdentifier,
    data: Partial<ReportResponse>
  ) => Promise<void>;
  onApproveChanges?: (identifiers: ReportIdentifier[]) => Promise<void>;
  onDecideChanges?: (identifiers: ReportIdentifier[]) => Promise<void>;
  currentMonth?: string;
  onCreateReport?: (data: CreateOrUpdateReportRequest) => Promise<void>;
}

export function BudgetTable({
  data,
  groupBy = [],
  selectedRows = new Set(),
  onRowSelect,
  onCreateReportChange,
  onApproveChanges,
  onDecideChanges,
  metadata,
  currentMonth,
  onCreateReport,
}: BudgetTableProps) {
  // Track inline editing state
  const [editingRowIds, setEditingRowIds] = useState<Set<string>>(new Set());
  const [editFormData, setEditFormData] = useState<Record<string, Partial<ReportResponse>>>({});
  const [savingRowIds, setSavingRowIds] = useState<Set<string>>(new Set());

  // Create report form state
  const [createFormData, setCreateFormData] = useState({
    portal: '',
    platform: '',
    gross_rev: 0,
    net_rev: 0,
    fb_app_install: 0,
    fb_boost_post: 0,
    google: 0,
    apple: 0,
    avow: 0,
    apploving: 0,
  });
  const [isCreating, setIsCreating] = useState(false);

  // Calculate totals for editable columns
  const totals = useMemo(() => {
    const editableFields = [
      'gross_rev', 'net_rev', 'fb_app_install', 'fb_boost_post',
      'google', 'apple', 'avow', 'apploving'
    ] as const;

    return editableFields.reduce((acc, field) => {
      acc[field] = data.reduce((sum, row) => sum + (row[field] || 0), 0);
      return acc;
    }, {} as Record<string, number>);
  }, [data]);

  const handleEditClick = (row: ReportResponse) => {
    const rowId = getRowId(row);
    setEditingRowIds(prev => new Set(prev).add(rowId));
    setEditFormData(prev => ({
      ...prev,
      [rowId]: {
        gross_rev: row.gross_rev,
        net_rev: row.net_rev,
        fb_app_install: row.fb_app_install,
        fb_boost_post: row.fb_boost_post,
        google: row.google,
        apple: row.apple,
        avow: row.avow,
        apploving: row.apploving,
      }
    }));
  };

  const handleCancelEdit = (rowId: string) => {
    setEditingRowIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(rowId);
      return newSet;
    });
    setEditFormData(prev => {
      const newData = { ...prev };
      delete newData[rowId];
      return newData;
    });
  };

  // Creating new report change version
  const handleSaveEdit = async (row: ReportResponse) => {
    if (!onCreateReportChange) return;

    const rowId = getRowId(row);
    const updatedData = editFormData[rowId];

    if (!updatedData) return;

    setSavingRowIds(prev => new Set(prev).add(rowId));

    try {
      await onCreateReportChange(
        getReportIdentifier(row),
        updatedData
      );

      // Clear edit state on success
      setEditingRowIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(rowId);
        return newSet;
      });
      setEditFormData(prev => {
        const newData = { ...prev };
        delete newData[rowId];
        return newData;
      });
    } catch (error) {
      console.error("Failed to save report:", error);
      // Keep row in edit mode on error
    } finally {
      setSavingRowIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(rowId);
        return newSet;
      });
    }
  };

  const handleFieldChange = (rowId: string, field: string, value: string) => {
    setEditFormData(prev => ({
      ...prev,
      [rowId]: {
        ...prev[rowId],
        [field]: value === "" ? 0 : value
      }
    }));
  };

  // Create report form handlers
  const handleCreateFieldChange = (field: string, value: string) => {
    setCreateFormData(prev => ({
      ...prev,
      [field]: field === 'portal' || field === 'platform'
        ? value
        : (value === "" ? 0 : Math.max(0, Number(value)))
    }));
  };

  const handleCreateSubmit = async () => {
    if (!onCreateReport || !currentMonth) return;

    // Validation
    if (!createFormData.portal || !createFormData.platform) {
      alert("Please select both Portal and Platform");
      return;
    }

    setIsCreating(true);

    try {
      const requestData: CreateOrUpdateReportRequest = {
        portal: createFormData.portal,
        platform: createFormData.platform,
        report_month: currentMonth,
        gross_rev: Math.max(0, Number(createFormData.gross_rev)),
        net_rev: Math.max(0, Number(createFormData.net_rev)),
        fb_app_install: Math.max(0, Number(createFormData.fb_app_install)),
        fb_boost_post: Math.max(0, Number(createFormData.fb_boost_post)),
        google: Math.max(0, Number(createFormData.google)),
        apple: Math.max(0, Number(createFormData.apple)),
        avow: Math.max(0, Number(createFormData.avow)),
        apploving: Math.max(0, Number(createFormData.apploving)),
      };

      await onCreateReport(requestData);

      // Clear form on success
      setCreateFormData({
        portal: '',
        platform: '',
        gross_rev: 0,
        net_rev: 0,
        fb_app_install: 0,
        fb_boost_post: 0,
        google: 0,
        apple: 0,
        avow: 0,
        apploving: 0,
      });

      alert("Report created successfully!");
    } catch (error) {
      console.error("Failed to create report:", error);
      alert("Failed to create report. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  // Calculate total column count for colSpan
  const visibleGroupingColumns = COLUMN_GROUPS.grouping.columns.filter(col =>
    groupBy.length === 0 || groupBy.includes(col.groupKey!)
  ).length;
  const totalColumns = visibleGroupingColumns +
    COLUMN_GROUPS.data.columns.length +
    COLUMN_GROUPS.calculated.columns.length +
    (groupBy.length > 0 ? 0 : COLUMN_GROUPS.action.columns.length);

  // Get visible grouping column keys for sticky positioning calculation
  const visibleGroupingColumnKeys = COLUMN_GROUPS.grouping.columns
    .filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey!))
    .map(col => col.key);

  return (
    <Table className="overflow-auto max-h-200" wrapperClassName="max-h-200 rounded-lg border">
      <TableHeader className="sticky top-0 z-20 bg-background">
        <TableRow>
          {Object.entries(COLUMN_GROUPS).map(([groupKey, group]) => {
            // Hide action columns when groupBy is active
            if (groupKey === "action" && groupBy.length > 0) return null;

            const columns = groupKey === "grouping"
              ? group.columns.filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey || ""))
              : group.columns;

            if (columns.length === 0) return null;

            return columns.map((column, idx) => {

              // if (column.format === "actions") {
              //   return (
              //     <TableHead key={column.key} className={column.width}>
              //       {onSelectAll && (
              //         <Checkbox
              //           checked={data.length > 0 && selectedRows.size === data.length}
              //           onCheckedChange={onSelectAll}
              //           aria-label="Select all"
              //         />
              //       )}
              //     </TableHead>
              //   );
              // }

              // Determine sticky positioning
              let stickyClasses = "";
              let widthStyle: React.CSSProperties = {};

              if (groupKey === "grouping") {
                // Sticky left for grouping columns
                const leftOffset = calculateStickyLeft(column.key, visibleGroupingColumnKeys);
                stickyClasses = "sticky z-20 border";
                widthStyle = {
                  left: `${leftOffset}px`,
                  minWidth: `${COLUMN_WIDTHS[column.key as keyof typeof COLUMN_WIDTHS]}px`,
                };
              } else if (groupKey === "action") {
                // Sticky right for action column
                stickyClasses = "sticky right-0 z-20 border bg-background";
                widthStyle = {
                  minWidth: `${COLUMN_WIDTHS.action}px`,
                };
              }

              return (
                <TableHead
                  key={column.key}
                  className={cn(getColumnClasses(group.color, true), stickyClasses)}
                  style={widthStyle}
                >
                  {column.label}
                </TableHead>
              );
            });
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={totalColumns} className="text-center py-8">
              No data found
            </TableCell>
          </TableRow>
        ) : (
          data.map((row) => {
            const rowId = getRowId(row);
            const isEditing = editingRowIds.has(rowId);
            return (
              <TableRow
                key={rowId}
                className={cn(
                  "hover:bg-muted/30 min-h-[52px]",
                  isEditing && "border-2 border-blue-500 bg-blue-50/30 dark:bg-blue-950/20"
                )}
              >
                {/* Block 1: Grouping columns */}
                {COLUMN_GROUPS.grouping.columns
                  .filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey!))
                  .map((column) => {
                    const cellClasses = getColumnClasses(COLUMN_GROUPS.grouping.color, false);
                    const leftOffset = calculateStickyLeft(column.key, visibleGroupingColumnKeys);

                    return (
                      <TableCell
                        key={column.key}
                        className={cn(cellClasses, "sticky z-10 border-r")}
                        style={{
                          left: `${leftOffset}px`,
                          minWidth: `${COLUMN_WIDTHS[column.key as keyof typeof COLUMN_WIDTHS]}px`,
                        }}
                      >
                        {formatCellValue(row, column)}
                      </TableCell>
                    );
                  })}

                {/* Block 2: Data columns */}
                {COLUMN_GROUPS.data.columns.map((column) => {
                  const cellClasses = cn(
                    COLUMN_GROUPS.data.width,
                    getColumnClasses(COLUMN_GROUPS.data.color, false),
                  );
                  const fieldValue = editFormData[rowId]?.[column.key as keyof ReportResponse];

                  if (isEditing) {
                    console.log(column.key, fieldValue, typeof fieldValue);
                  }

                  return (
                    <TableCell key={column.key} className={cellClasses}>
                      {isEditing ? (
                        <Input
                          type="number"
                          step="1"
                          value={fieldValue || 0}
                          onChange={(e) => handleFieldChange(rowId, column.key, e.target.value)}
                          className="h-auto py-1 px-2"
                        />
                      ) : (
                        formatCellValue(row, column)
                      )}
                    </TableCell>
                  );
                })}

                {/* Block 3: Calculated columns */}
                {COLUMN_GROUPS.calculated.columns.map((column) => {
                  const cellClasses = getColumnClasses(COLUMN_GROUPS.calculated.color, false);

                  return (
                    <TableCell key={column.key} className={cn(cellClasses, isEditing && "text-gray-400")}>
                      {isEditing ? "" : formatCellValue(row, column)}
                    </TableCell>
                  );
                })}

                {/* Block 4: Action columns - Single cell with 3 icon buttons */}
                {groupBy.length === 0 && (
                  <TableCell
                    className="whitespace-nowrap sticky right-0 z-10 border-l bg-background"
                    style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
                  >
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <>
                          {/* Accept button (green) */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-green-100 dark:hover:bg-green-900/30"
                            title="Accept changes"
                            onClick={() => handleSaveEdit(row)}
                            disabled={savingRowIds.has(rowId)}
                          >
                            <CheckIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
                          </Button>

                          {/* Decline button (red) */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 hover:bg-red-100 dark:hover:bg-red-900/30"
                            title="Cancel changes"
                            onClick={() => handleCancelEdit(rowId)}
                            disabled={savingRowIds.has(rowId)}
                          >
                            <XIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                          </Button>
                        </>
                      ) : (
                        <>
                          {/* Approve button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Approve report"
                            onClick={() => {
                              if (onApproveChanges) {
                                onApproveChanges([getReportIdentifier(row)]);
                              }
                            }}
                            hidden={row.status !== "pending"}
                          >
                            <CheckIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
                          </Button>

                          {/* Decline button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Decline report"
                            onClick={() => {
                              if (onDecideChanges) {
                                onDecideChanges([getReportIdentifier(row)]);
                              }
                            }}
                            hidden={row.status !== "pending"}
                          >
                            <XIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
                          </Button>

                          {/* Edit button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Edit report"
                            onClick={() => handleEditClick(row)}
                          >
                            <EditIcon className="h-4 w-4 text-muted-foreground" />
                          </Button>

                          {/* Info button (hidden in edit mode) */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Information"
                          >
                            <InfoIcon className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })
        )}

        {/* Create Report Row - only show when no groupBy active and metadata loaded */}
        {groupBy.length === 0 && (
          <TableRow>
            {/* Grouping column 1: Country (empty - extracted from portal) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950/30"
              style={{
                left: '0px',
                minWidth: `${COLUMN_WIDTHS.country}px`
              }}
            />

            {/* Grouping column 2: Game Group (empty - extracted from portal) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950/30"
              style={{
                left: `${COLUMN_WIDTHS.country}px`,
                minWidth: `${COLUMN_WIDTHS.game_group}px`
              }}
            />

            {/* Grouping column 3: Portal (dropdown) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950/30"
              style={{
                left: `${COLUMN_WIDTHS.country + COLUMN_WIDTHS.game_group}px`,
                minWidth: `${COLUMN_WIDTHS.portal}px`
              }}
            >
              <Select
                value={createFormData.portal}
                onValueChange={(val) => handleCreateFieldChange('portal', val)}
              >
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Portal" />
                </SelectTrigger>
                <SelectContent>
                  {metadata.portals.map(p => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TableCell>

            {/* Grouping column 4: Platform (dropdown) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950/30"
              style={{
                left: `${COLUMN_WIDTHS.country + COLUMN_WIDTHS.game_group + COLUMN_WIDTHS.portal}px`,
                minWidth: `${COLUMN_WIDTHS.platform}px`
              }}
            >
              <Select
                value={createFormData.platform}
                onValueChange={(val) => handleCreateFieldChange('platform', val)}
              >
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Platform" />
                </SelectTrigger>
                <SelectContent>
                  {metadata.platforms.map(p => (
                    <SelectItem key={p.key} value={p.key}>{p.display_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </TableCell>

            {/* Data columns: Numeric inputs for all 8 editable fields */}
            {COLUMN_GROUPS.data.columns.map((column) => (
              <TableCell
                key={column.key}
                className={cn(
                  COLUMN_GROUPS.data.width,
                  getColumnClasses(COLUMN_GROUPS.data.color, false)
                )}
              >
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={createFormData[column.key as keyof typeof createFormData] || 0}
                  onChange={(e) => handleCreateFieldChange(column.key, e.target.value)}
                  className="h-8 py-1 px-2"
                  placeholder="0"
                />
              </TableCell>
            ))}

            {/* Calculated columns: show dash */}
            {COLUMN_GROUPS.calculated.columns.map((column) => (
              <TableCell
                key={column.key}
                className={getColumnClasses(COLUMN_GROUPS.calculated.color, false)}
              >
                -
              </TableCell>
            ))}

            {/* Action column: Plus button to create */}
            <TableCell
              className="sticky right-0 z-10 border-l bg-blue-50 dark:bg-blue-950/30"
              style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
            >
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 hover:bg-green-100 dark:hover:bg-green-900/30"
                title="Create report"
                onClick={handleCreateSubmit}
                disabled={isCreating || !createFormData.portal || !createFormData.platform}
              >
                <PlusIcon className="h-4 w-4 text-green-600 dark:text-green-400" />
              </Button>
            </TableCell>
          </TableRow>
        )}

        {/* Totals Row - only show when data exists */}
        {data.length > 0 && (
          <TableRow className="bg-gray-100 dark:bg-gray-800 font-semibold border-t-2 border-gray-300">
            {/* Grouping columns: show "TOTAL" in first visible column */}
            {COLUMN_GROUPS.grouping.columns
              .filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey!))
              .map((column, idx) => {
                const leftOffset = calculateStickyLeft(column.key, visibleGroupingColumnKeys);
                return (
                  <TableCell
                    key={column.key}
                    className="sticky z-10 border-r bg-gray-100 dark:bg-gray-800"
                    style={{
                      left: `${leftOffset}px`,
                      minWidth: `${COLUMN_WIDTHS[column.key as keyof typeof COLUMN_WIDTHS]}px`,
                    }}
                  >
                    {idx === 0 ? "TOTAL" : ""}
                  </TableCell>
                );
              })}

            {/* Data columns: show formatted totals */}
            {COLUMN_GROUPS.data.columns.map((column) => (
              <TableCell key={column.key} className={cn(
                COLUMN_GROUPS.data.width,
                getColumnClasses(COLUMN_GROUPS.data.color, false),
                "font-bold"
              )}>
                {formatPageCurrency(totals[column.key] || 0)}
              </TableCell>
            ))}

            {/* Calculated columns: show dash */}
            {COLUMN_GROUPS.calculated.columns.map((column) => (
              <TableCell key={column.key} className={getColumnClasses(COLUMN_GROUPS.calculated.color, false)}>
                -
              </TableCell>
            ))}

            {/* Action column: empty cell if visible */}
            {groupBy.length === 0 && (
              <TableCell
                className="sticky right-0 z-10 border-l bg-gray-100 dark:bg-gray-800"
                style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
              />
            )}
          </TableRow>
        )}
      </TableBody>
    </Table >
  );
}
