"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
import { CheckIcon, ChevronsUpDownIcon, EditIcon, InfoIcon, PlusIcon, TrashIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { getActionIconColorClass, getRowStateColorClasses } from "../budget-report-colors";
import { extractErrorMessage, filterValidMktFields, getCurrentMonth } from "../budget-report-utils";
import type { BudgetMetadata, CreateOrUpdateReportRequest, ReportIdentifier, ReportResponse } from "./budget-projection-types";
import {
  COLUMN_WIDTHS,
  calculateStickyLeft,
  formatCellValue,
  formatInputWhileTyping,
  formatPageCurrency,
  formatPagePercentage,
  getColumnClasses,
  getColumnGroups,
  getReportIdentifier,
  getRowId,
  parsePageCurrency,
} from "./budget-table.extensions";

interface BudgetTableProps {
  data: ReportResponse[];
  metadata: BudgetMetadata;
  currentMonth: string;
  groupBy?: string[];
  selectedRows?: Set<string>;
  onRowToggle?: (identifier: ReportResponse) => void;
  onToggleAll?: () => void;
  onCreateReportChange?: (
    identifier: ReportIdentifier,
    data: Partial<ReportResponse>
  ) => Promise<void>;
  onApproveChanges?: (identifiers: ReportIdentifier[]) => Promise<void>;
  onDecideChanges?: (identifiers: ReportIdentifier[]) => Promise<void>;
  onCreateReport?: (data: CreateOrUpdateReportRequest) => Promise<void>;
  onShowHistory?: (identifier: ReportIdentifier) => void;
  isApproveL2: boolean;
  onDeleteReport?: (identifier: ReportIdentifier) => void;
}

export function BudgetTable({
  data,
  groupBy = [],
  selectedRows = new Set(),
  onRowToggle: onRowSelect,
  onToggleAll: onSelectAll,
  onCreateReportChange,
  onApproveChanges,
  onDecideChanges,
  metadata,
  currentMonth,
  onCreateReport,
  onShowHistory,
  isApproveL2,
  onDeleteReport,
}: BudgetTableProps) {

  // Calculate dynamic column groups once based on metadata
  const dynamicColumnGroups = useMemo(
    () => getColumnGroups(metadata, currentMonth),
    [currentMonth, metadata]
  );

  // Track inline editing state
  const [editingRowIds, setEditingRowIds] = useState<Set<string>>(new Set());
  const [editFormData, setEditFormData] = useState<Record<string, Partial<ReportResponse>>>({});
  const [editInputData, setEditInputData] = useState<Record<string, Record<string, string>>>({});
  const [savingRowIds, setSavingRowIds] = useState<Set<string>>(new Set());

  // Create report form state
  const [createFormData, setCreateFormData] = useState<{
    portal: string;
    platform: string;
    gross_rev: number;
    net_rev: number;
    mkt: Record<string, number>;
  }>({
    portal: '',
    platform: '',
    gross_rev: 0,
    net_rev: 0,
    mkt: {},
  });
  const [createInputData, setCreateInputData] = useState<Record<string, string>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);

  // Calculate totals for editable columns
  const totals = useMemo(() => {
    const totalValues: Record<string, number> = {
      gross_rev: 0,
      net_rev: 0,
      total_mkt: 0,
      profit: 0,
    };

    // Sum gross_rev, net_rev, total_mkt, and profit
    data.forEach(row => {
      totalValues.gross_rev += row.gross_rev || 0;
      totalValues.net_rev += row.net_rev || 0;
      totalValues.total_mkt += row.total_mkt || 0;
      totalValues.profit += row.profit || 0;
    });

    // Sum all mkt fields dynamically (exclude "other" portal rows)
    const mktTotals: Record<string, number> = {};
    data.forEach(row => {
      // Skip mkt fields for "other" portal
      if (row.portal === "other") return;

      if (row.mkt) {
        Object.entries(row.mkt).forEach(([key, value]) => {
          mktTotals[key] = (mktTotals[key] || 0) + (value || 0);
        });
      }
    });

    // Calculate mkt_net_rev_ratio for totals
    const mkt_net_rev_ratio = totalValues.net_rev > 0
      ? totalValues.total_mkt / totalValues.net_rev
      : 0;

    // Merge mkt totals into main totals object
    return {
      ...totalValues,
      mkt: mktTotals,
      mkt_net_rev_ratio,
    } as Record<string, number | Record<string, number>> & {
      mkt: Record<string, number>;
      mkt_net_rev_ratio: number;
    };
  }, [data]);

  // Calculate if the selected month is the current month
  const isCurrentMonth = currentMonth === getCurrentMonth();

  const handleEditClick = (row: ReportResponse) => {
    const rowId = getRowId(row);
    setEditingRowIds(prev => new Set(prev).add(rowId));
    setEditFormData(prev => ({
      ...prev,
      [rowId]: {
        gross_rev: row.gross_rev,
        net_rev: row.net_rev,
        mkt: { ...row.mkt }, // Store entire mkt object
      }
    }));
    setEditInputData(prev => ({
      ...prev,
      [rowId]: {
        gross_rev: String(row.gross_rev || ''),
        net_rev: String(row.net_rev || ''),
        ...Object.fromEntries(
          Object.entries(row.mkt || {}).map(([k, v]) => [`mkt.${k}`, String(v || '')])
        )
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
    setEditInputData(prev => {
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

    // Validate: net_rev cannot be bigger than gross_rev
    const grossRev = updatedData.gross_rev ?? row.gross_rev ?? 0;
    const netRev = updatedData.net_rev ?? row.net_rev ?? 0;

    if (netRev > grossRev) {
      toast.error("Net Revenue cannot be greater than Gross Revenue");
      return;
    }

    setSavingRowIds(prev => new Set(prev).add(rowId));

    try {
      // For "other" portal, don't send mkt fields
      const dataToSend = row.portal === "other"
        ? {
          gross_rev: updatedData.gross_rev,
          net_rev: updatedData.net_rev,
        }
        : {
          ...updatedData,
          mkt: filterValidMktFields(
            updatedData.mkt || {},
            metadata,
            row.report_month
          )
        };

      await onCreateReportChange(
        getReportIdentifier(row),
        dataToSend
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
      setEditInputData(prev => {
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
    // Store raw input string
    setEditInputData(prev => ({
      ...prev,
      [rowId]: {
        ...prev[rowId],
        [field]: value
      }
    }));

    // Also parse and store number for validation
    if (field.startsWith('mkt.')) {
      const mktKey = field.split('.')[1];
      setEditFormData(prev => ({
        ...prev,
        [rowId]: {
          ...prev[rowId],
          mkt: {
            ...(prev[rowId]?.mkt || {}),
            [mktKey]: parsePageCurrency(value)
          }
        }
      }));
    } else {
      setEditFormData(prev => ({
        ...prev,
        [rowId]: {
          ...prev[rowId],
          [field]: parsePageCurrency(value)
        }
      }));
    }
  };

  // Create report form handlers
  const handleCreateFieldChange = (field: string, value: string) => {
    // Store raw input string
    setCreateInputData(prev => ({
      ...prev,
      [field]: value
    }));

    // Check if it's a nested mkt field
    if (field.startsWith('mkt.')) {
      const mktKey = field.split('.')[1];
      setCreateFormData(prev => ({
        ...prev,
        mkt: {
          ...prev.mkt,
          [mktKey]: parsePageCurrency(value)
        }
      }));
    } else {
      setCreateFormData(prev => ({
        ...prev,
        [field]: field === 'portal' || field === 'platform'
          ? value
          : parsePageCurrency(value)
      }));
    }
  };

  const handleCreateSubmit = async () => {
    if (!onCreateReport || !currentMonth) return;

    // Validation
    if (!createFormData.portal || !createFormData.platform) {
      toast.warning("Please select both Portal and Platform");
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
        // Don't include mkt fields for "other" portal, otherwise filter to valid fields only
        mkt: createFormData.portal === "other"
          ? {}
          : filterValidMktFields(createFormData.mkt, metadata, currentMonth),
      };

      await onCreateReport(requestData);

      // Clear form on success
      setCreateFormData({
        portal: '',
        platform: '',
        gross_rev: 0,
        net_rev: 0,
        mkt: {},
      });

      toast.success("Report created successfully!");
    } catch (error) {
      toast.error(extractErrorMessage(error, "Failed to create report"));
    } finally {
      setIsCreating(false);
    }
  };

  // Calculate pending rows state for checkbox
  const pendingRows = useMemo(() => data.filter(row => row.status === "pending"), [data]);
  const selectedPendingRows = useMemo(() =>
    pendingRows.filter(row => selectedRows.has(getRowId(row))),
    [pendingRows, selectedRows]
  );
  const allPendingSelected = pendingRows.length > 0 && selectedPendingRows.length === pendingRows.length;
  const somePendingSelected = selectedPendingRows.length > 0 && !allPendingSelected;

  // Calculate total column count for colSpan (add 1 for checkbox column when no groupBy)
  const visibleGroupingColumns = dynamicColumnGroups.grouping.columns.filter(col =>
    groupBy.length === 0 || groupBy.includes(col.groupKey!)
  ).length;
  const totalColumns = visibleGroupingColumns +
    dynamicColumnGroups.data.columns.length +
    dynamicColumnGroups.calculated.columns.length +
    (groupBy.length > 0 ? 0 : (dynamicColumnGroups.action.columns.length + 1)); // +1 for checkbox when no groupBy

  // Get visible grouping column keys for sticky positioning calculation
  const visibleGroupingColumnKeys = dynamicColumnGroups.grouping.columns
    .filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey!))
    .map(col => col.key);

  return (
    <Table className="overflow-auto max-h-200" wrapperClassName="w-full overflow-x-auto max-h-200 rounded-lg border">
      <TableHeader className="sticky top-0 z-20 bg-background">
        <TableRow>
          {Object.entries(dynamicColumnGroups).map(([groupKey, group]) => {
            // Hide action columns when groupBy is active
            if (groupKey === "action" && groupBy.length > 0) return null;

            const columns = groupKey === "grouping"
              ? group.columns.filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey || ""))
              : group.columns;

            if (columns.length === 0) return null;

            return columns.map((column) => {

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
                stickyClasses = "sticky right-0 right-[40px] z-20 border bg-background";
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

          {/* Checkbox column header - sticky right after action column */}
          {groupBy.length === 0 && (
            <TableHead
              className="sticky right-0 z-20 border bg-background"
              style={{ minWidth: `${COLUMN_WIDTHS.checkbox}px` }}
            >
              {onSelectAll && (
                <Checkbox
                  checked={somePendingSelected ? "indeterminate" : allPendingSelected}
                  onCheckedChange={onSelectAll}
                  disabled={pendingRows.length === 0}
                  aria-label="Select all pending rows"
                />
              )}
            </TableHead>
          )}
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
            const isSelected = selectedRows.has(rowId);
            const isPending = row.status === "pending";
            const isOtherRow = row.portal === "other";

            return (
              <TableRow
                key={rowId}
                className={cn(
                  "hover:bg-muted min-h-[52px]",
                  isEditing && getRowStateColorClasses("editing"),
                  isSelected && isPending && getRowStateColorClasses("selected")
                )}
              >
                {/* Block 1: Grouping columns */}
                {dynamicColumnGroups.grouping.columns
                  .filter(col => groupBy.length === 0 || groupBy.includes(col.groupKey!))
                  .map((column) => {
                    const cellClasses = getColumnClasses(dynamicColumnGroups.grouping.color, false);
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
                {dynamicColumnGroups.data.columns.map((column) => {
                  const cellClasses = cn(
                    dynamicColumnGroups.data.width,
                    getColumnClasses(dynamicColumnGroups.data.color, false),
                  );

                  // Get field value - handle nested mkt fields
                  let fieldValue: any;
                  if (column.key.startsWith('mkt.')) {
                    const mktKey = column.key.split('.')[1];
                    fieldValue = editFormData[rowId]?.mkt?.[mktKey];
                  } else {
                    fieldValue = editFormData[rowId]?.[column.key as keyof ReportResponse];
                  }

                  // Get raw input value and apply smart formatting
                  const rawValue = editInputData[rowId]?.[column.key] ?? String(fieldValue || '');
                  const inputValue = formatInputWhileTyping(rawValue);

                  // Disable mkt field inputs for "other" portal
                  const isDisabled = row.portal === "other" && column.key.startsWith('mkt.');

                  return (
                    <TableCell key={column.key} className={cellClasses}>
                      {isEditing ? (
                        isDisabled ? (
                          <div className="text-muted-foreground">-</div>
                        ) : (
                          <Input
                            type="text"
                            value={inputValue}
                            onChange={(e) => handleFieldChange(rowId, column.key, e.target.value)}
                            className="h-auto py-1 px-2"
                            placeholder="0"
                          />
                        )
                      ) : (
                        formatCellValue(row, column)
                      )}
                    </TableCell>
                  );
                })}

                {/* Block 3: Calculated columns */}
                {dynamicColumnGroups.calculated.columns.map((column) => {
                  const cellClasses = getColumnClasses(dynamicColumnGroups.calculated.color, false);

                  return (
                    <TableCell key={column.key} className={cn(cellClasses, isEditing && "text-gray-400")}>
                      {isEditing ? "" : formatCellValue(row, column)}
                    </TableCell>
                  );
                })}

                {/* Block 4: Action columns - Single cell with icon buttons */}
                {groupBy.length === 0 && (
                  <>
                    <TableCell
                      className="whitespace-nowrap sticky right-[40px] z-10 border-l bg-background"
                      style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
                    >
                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <>
                            {/* Accept button (green) */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-green-100 dark:hover:bg-green-900"
                              title="Accept changes"
                              onClick={() => handleSaveEdit(row)}
                              disabled={savingRowIds.has(rowId)}
                            >
                              <CheckIcon className={cn("h-4 w-4", getActionIconColorClass("accept"))} />
                            </Button>

                            {/* Decline button (red) */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 hover:bg-red-100 dark:hover:bg-red-900"
                              title="Cancel changes"
                              onClick={() => handleCancelEdit(rowId)}
                              disabled={savingRowIds.has(rowId)}
                            >
                              <XIcon className={cn("h-4 w-4", getActionIconColorClass("reject"))} />
                            </Button>
                          </>
                        ) : (
                          <>
                            {/* Approve button */}
                            {isApproveL2 && (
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
                                <CheckIcon className={cn("h-4 w-4", getActionIconColorClass("accept"))} />
                              </Button>
                            )}

                            {/* Decline button */}
                            {isApproveL2 && (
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
                                <XIcon className={cn("h-4 w-4", getActionIconColorClass("reject"))} />
                              </Button>
                            )}

                            {/* Edit button */}
                            {(() => {
                              // Determine if Edit button should be shown based on month and user role
                              const shouldShowEditButton = isApproveL2
                                ? true // L2 users: always show for all rows regardless of month
                                : isCurrentMonth
                                  ? !isOtherRow // Non-L2 + current month: show all except "other" row
                                  : false; // Non-L2 + past month: don't show any row

                              return shouldShowEditButton && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  title="Edit report"
                                  onClick={() => handleEditClick(row)}
                                >
                                  <EditIcon className={cn("h-4 w-4", getActionIconColorClass("edit"))} />
                                </Button>
                              );
                            })()}

                            {/* Info button (hidden in edit mode) */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              title="Information"
                              onClick={() => onShowHistory?.(getReportIdentifier(row))}
                            >
                              <InfoIcon className={cn("h-4 w-4", getActionIconColorClass("info"))} />
                            </Button>



                            {/* Delete button - visible for approverL2 for ALL statuses */}
                            {isApproveL2 && !isOtherRow && onDeleteReport && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 hover:bg-red-100 dark:hover:bg-red-900"
                                title="Delete report"
                                onClick={() => onDeleteReport(getReportIdentifier(row))}
                              >
                                <TrashIcon className={cn("h-4 w-4", getActionIconColorClass("delete"))} />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>

                    {/* Checkbox column - sticky right */}
                    <TableCell
                      className="sticky right-0 z-10 border-l bg-background"
                      style={{ minWidth: `${COLUMN_WIDTHS.checkbox}px` }}
                    >
                      {isPending && onRowSelect && (
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => onRowSelect(row)}
                          aria-label={`Select row ${rowId}`}
                        />
                      )}
                    </TableCell>
                  </>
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
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950"
              style={{
                left: '0px',
                minWidth: `${COLUMN_WIDTHS.country}px`
              }}
            />

            {/* Grouping column 2: Game Group (empty - extracted from portal) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950"
              style={{
                left: `${COLUMN_WIDTHS.country}px`,
                minWidth: `${COLUMN_WIDTHS.game_group}px`
              }}
            />

            {/* Grouping column 3: Portal (dropdown with search) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950"
              style={{
                left: `${COLUMN_WIDTHS.country + COLUMN_WIDTHS.game_group}px`,
                minWidth: `${COLUMN_WIDTHS.portal}px`
              }}
            >
              <Popover open={portalOpen} onOpenChange={setPortalOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={portalOpen}
                    className="h-8 w-full justify-between font-normal bg-transparent"
                  >
                    {createFormData.portal || "Portal"}
                    <ChevronsUpDownIcon className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[200px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search portals..." />
                    <CommandList>
                      <CommandEmpty>No portal found.</CommandEmpty>
                      <CommandGroup>
                        {metadata.portals.map((portal) => (
                          <CommandItem
                            key={portal}
                            value={portal}
                            onSelect={() => {
                              handleCreateFieldChange('portal', portal);
                              setPortalOpen(false);
                            }}
                          >
                            {portal}
                            <CheckIcon
                              className={cn(
                                "ml-auto h-4 w-4",
                                createFormData.portal === portal ? "opacity-100" : "opacity-0"
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </TableCell>

            {/* Grouping column 4: Platform (dropdown) */}
            <TableCell
              className="sticky z-10 border-r bg-blue-50 dark:bg-blue-950"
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

            {/* Data columns: Numeric inputs for all editable fields */}
            {dynamicColumnGroups.data.columns.map((column) => {
              // Get value - handle nested mkt fields
              let fieldValue: any;
              if (column.key.startsWith('mkt.')) {
                const mktKey = column.key.split('.')[1];
                fieldValue = createFormData.mkt[mktKey] || 0;
              } else {
                fieldValue = createFormData[column.key as keyof typeof createFormData] || 0;
              }

              // Get raw input value and apply smart formatting
              const rawValue = createInputData[column.key] ?? String(fieldValue || '');
              const inputValue = formatInputWhileTyping(rawValue);

              // Disable mkt field inputs for "other" portal
              const isOtherRowDisabled = createFormData.portal === "other" && column.key.startsWith('mkt.');

              return (
                <TableCell
                  key={column.key}
                  className={cn(
                    dynamicColumnGroups.data.width,
                    getColumnClasses(dynamicColumnGroups.data.color, false)
                  )}
                >
                  {isOtherRowDisabled ? (
                    <div className="h-8 flex items-center text-muted-foreground">-</div>
                  ) : (
                    <Input
                      type="text"
                      value={inputValue}
                      onChange={(e) => handleCreateFieldChange(column.key, e.target.value)}
                      className="h-8 py-1 px-2"
                      placeholder="0"
                    />
                  )}
                </TableCell>
              );
            })}

            {/* Calculated columns: show dash */}
            {dynamicColumnGroups.calculated.columns.map((column) => (
              <TableCell
                key={column.key}
                className={getColumnClasses(dynamicColumnGroups.calculated.color, false)}
              >
                -
              </TableCell>
            ))}

            {/* Action column: Plus button to create */}
            {(isApproveL2 || isCurrentMonth) && (
              <TableCell
                className="sticky right-[40px] z-10 border-l bg-blue-50 dark:bg-blue-950"
                style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 hover:bg-green-100 dark:hover:bg-green-900"
                  title="Create report"
                  onClick={handleCreateSubmit}
                  disabled={isCreating || !createFormData.portal || !createFormData.platform}
                >
                  <PlusIcon className={cn("h-4 w-4", getActionIconColorClass("add"))} />
                </Button>
              </TableCell>
            )}

            {/* Checkbox column - empty for create report row */}
            <TableCell
              className="sticky right-0 z-10 border-l bg-blue-50 dark:bg-blue-950"
              style={{ minWidth: `${COLUMN_WIDTHS.checkbox}px` }}
            />
          </TableRow>
        )}

        {/* Totals Row - only show when data exists */}
        {data.length > 0 && (
          <TableRow className="bg-gray-100 dark:bg-gray-800 font-semibold border-t-2 border-gray-300">
            {/* Grouping columns: show "TOTAL" in first visible column */}
            {dynamicColumnGroups.grouping.columns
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
            {dynamicColumnGroups.data.columns.map((column) => {
              // Get total value - handle nested mkt fields
              let totalValue: number;
              if (column.key.startsWith('mkt.')) {
                const mktKey = column.key.split('.')[1];
                totalValue = totals.mkt[mktKey] || 0;
              } else {
                totalValue = (totals[column.key] as number) || 0;
              }

              return (
                <TableCell key={column.key} className={cn(
                  dynamicColumnGroups.data.width,
                  getColumnClasses(dynamicColumnGroups.data.color, false),
                  "font-bold"
                )}>
                  {formatPageCurrency(totalValue)}
                </TableCell>
              );
            })}

            {/* Calculated columns: show calculated totals */}
            {dynamicColumnGroups.calculated.columns.map((column) => {
              let displayValue: string = "-";

              // Calculate total values for specific columns
              if (column.key === "total_mkt") {
                const totalMktValue = typeof totals.total_mkt === "number" ? totals.total_mkt : 0;
                displayValue = formatPageCurrency(totalMktValue);
              } else if (column.key === "profit") {
                const profitValue = typeof totals.profit === "number" ? totals.profit : 0;
                displayValue = formatPageCurrency(profitValue);
              } else if (column.key === "mkt_net_rev_ratio") {
                const ratioValue = typeof totals.mkt_net_rev_ratio === "number" ? totals.mkt_net_rev_ratio : 0;
                displayValue = ratioValue ? formatPagePercentage(ratioValue) : "-";
              }
              // pct_diff_last_month and status remain as dash

              return (
                <TableCell
                  key={column.key}
                  className={cn(
                    getColumnClasses(dynamicColumnGroups.calculated.color, false),
                    "font-bold"
                  )}
                >
                  {displayValue}
                </TableCell>
              );
            })}

            {/* Action column: empty cell if visible */}
            {groupBy.length === 0 && (
              <>
                <TableCell
                  className="sticky right-[40px] z-10 border-l bg-gray-100 dark:bg-gray-800"
                  style={{ minWidth: `${COLUMN_WIDTHS.action}px` }}
                />

                {/* Checkbox column - empty for totals row */}
                <TableCell
                  className="sticky right-0 z-10 border-l bg-gray-100 dark:bg-gray-800"
                  style={{ minWidth: `${COLUMN_WIDTHS.checkbox}px` }}
                />
              </>
            )}
          </TableRow>
        )}
      </TableBody>
    </Table >
  );
}
