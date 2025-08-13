"use client";
import PaginationComponent from "@/components/custom/campaign-rules/PaginationComponent";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { convertTimeToGMT7 } from "@/lib/rule-util";
import { RuleExecuteHistory } from "@/lib/types-rule";
import { getRoleOfUser } from "@/lib/utils";
import { useKeys } from "@/providers/keys-provider";
import { addDays, endOfDay, format, startOfDay } from "date-fns";
import { NotepadTextIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DateRange } from "react-day-picker";
import { flushSync } from "react-dom";

interface ViewHistoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  ruleName: string;
  ruleId: string;
}

const SORT_OPTIONS = [
  { value: "triggered_at", label: "Trigger Time" },
  // { value: "campaign_name", label: "Campaign Name" },
  { value: "status", label: "Status" },
  // { value: "execution_type", label: "Execution Type" },
];

const defaultFilters = {
  target_id: "",
  status: "",
  // execution_type: "",
  page: 1,
  page_size: 50,
  sort_by: "triggered_at",
  sort_direction: "desc" as "asc" | "desc",
};

const defaultTimeRange = {
  from: addDays(startOfDay(new Date()), -7),
  to: endOfDay(new Date()),
};

const statusMap: Record<string, { label: string; className: string }> = {
  'completed': { label: "Sent to Approval", className: "text-green-600" },
  'pending_approval': { label: "Sent to Approval", className: "text-green-600" },
  'conditions_not_met': { label: "Condition not Meet: Standard", className: "text-gray-600" },
  'conditions_not_met:source': { label: "Condition not Meet: Source", className: "text-gray-600" },
  'conditions_not_met:destination': { label: "Condition not Meet: Destination", className: "text-gray-600" },
  'success_no_effective_change': { label: "Action not Trigger", className: "text-gray-600" },
  'failed_target_not_found': { label: "Target not Found", className: "text-yellow-600" }
};

const label2StatusMap: Record<string, string> = {
  "Sent to Approval": "completed|pending_approval",
  "Condition not Meet: Standard": "conditions_not_met",
  "Condition not Meet: Source": "conditions_not_met:source",
  "Condition not Meet: Destination": "conditions_not_met:destination",
  "Action not Trigger": "success_no_effective_change",
  "Target not Found": "failed_target_not_found"
};

const formatExecutionStatus = (status: string) => {
  const statusInfo = statusMap[status] || { label: status, className: "text-gray-600" };
  return <span className={statusInfo.className}>{statusInfo.label}</span>;
};

export function ViewHistoriesModal({
  isOpen,
  onClose,
  ruleName,
  ruleId,
}: ViewHistoriesModalProps) {
  const { keys } = useKeys();
  const user = useMemo(() => keys.userInfo || { userCode: "unknown" }, [keys.userInfo]);
  const workspace = useMemo(() => keys.workspace, [keys.workspace]);

  const { getHistoriesByRule, getHistorieDetail } = useApiRule();
  const [histories, setHistories] = useState<RuleExecuteHistory[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [searchTrigger, setSearchTrigger] = useState(0);
  const [filters, setFilters] = useState(defaultFilters);
  const [tempFilters, setTempFilters] = useState(defaultFilters);

  const [dateRange, setDateRange] = useState<DateRange>(defaultTimeRange);
  const [tempDateRange, setTempDateRange] = useState<DateRange>(defaultTimeRange);

  const fetchHistories = useCallback(async () => {
    console.log("Fetching histories with filters:", {
      ruleId,
      target_id: filters.target_id,
      status: filters.status,
      // execution_type: filters.execution_type,
      from_date: dateRange.from?.toISOString(),
      to_date: dateRange.to?.toISOString(),
      page: filters.page,
      page_size: filters.page_size,
      sort_by: filters.sort_by,
      sort_direction: filters.sort_direction,
    });
    if (!isOpen || !ruleId) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await getHistoriesByRule({
        rule_id: ruleId,
        target_id: filters.target_id,
        status: filters.status,
        // execution_type: filters.execution_type,
        from_date: dateRange.from?.toISOString(),
        to_date: dateRange.to?.toISOString(),
        page: filters.page,
        page_size: filters.page_size,
        sort_by: filters.sort_by,
        sort_direction: filters.sort_direction,
      });
      setHistories(response.items);
      setTotalItems(response.metadata.total);
    } catch (error) {
      console.error("Error fetching histories:", error);
      setError("Failed to load rule histories");
    } finally {
      setIsLoading(false);
    }
  }, [ruleId, searchTrigger, isOpen, getHistoriesByRule]);

  useEffect(() => {
    if (isOpen) {
      fetchHistories();
    }
  }, [isOpen]);

  useEffect(() => {
    if (searchTrigger > 0) {
      fetchHistories();
    }
  }, [searchTrigger]);

  const handleSearch = () => {
    flushSync(() => {
      setFilters({ ...tempFilters, page: 1 });
      setDateRange(tempDateRange);
    });
    setSearchTrigger(prev => prev + 1);
  };

  const handleClearFilters = () => {
    flushSync(() => {
      setTempFilters(defaultFilters);
      setTempDateRange(defaultTimeRange);
      setFilters(defaultFilters);
      setDateRange(defaultTimeRange);
    });
    setSearchTrigger(prev => prev + 1);
  };

  const totalPages = Math.ceil(totalItems / filters.page_size);

  // Detail popup state
  const showDetail: boolean = useMemo(() => {
    return "approverL2" == getRoleOfUser(user.userCode, workspace);
  }, [user, workspace]);

  const [selectedHistory, setSelectedHistory] = useState<RuleExecuteHistory | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const handleShowDetails = async (execution_id: string) => {
    const executionDetail = await getHistorieDetail(execution_id);
    setSelectedHistory(executionDetail);
    setIsDetailOpen(true);
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent
          side="bottom"
          className="h-screen w-screen p-0 gap-0 max-h-screen"
          style={{ height: '100vh' }}
        >
          <div className="h-full flex flex-col">
            <div className="border-b bg-card">
              <div className="flex justify-between items-center px-8 py-6">
                <SheetTitle className="text-xl font-bold truncate">Rule Execution History - {ruleName}</SheetTitle>
              </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
              {/* Left Panel - Filters */}
              <div className="w-[300px] border-r overflow-y-auto bg-card">
                <Card className="border-0 rounded-none">
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <Label>Target ID</Label>
                      <Input
                        placeholder="Filter by target ID..."
                        value={tempFilters.target_id}
                        onChange={(e) => setTempFilters(prev => ({ ...prev, target_id: e.target.value.trim() }))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select
                        value={tempFilters.status}
                        onValueChange={(e) => {
                          if (e == "*") return setTempFilters(prev => ({ ...prev, status: "" }));
                          return setTempFilters(prev => ({ ...prev, status: e.trim() }));
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem key="status-all" value="*">
                            All Status
                          </SelectItem>
                          {Object.entries(label2StatusMap).map(([label, value]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* <div className="space-y-2">
                    <Label>Execution Type</Label>
                    <Input
                      placeholder="Filter by execution type..."
                      value={tempFilters.execution_type}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, execution_type: e.target.value }))}
                    />
                  </div> */}

                    <div className="space-y-2">
                      <Label>Date Range</Label>
                      <DatePickerWithRange
                        dateDefault={tempDateRange}
                        handleDate={(date) => setTempDateRange(date || { from: undefined, to: undefined })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Items per page</Label>
                      <Select
                        value={tempFilters.page_size.toString()}
                        onValueChange={(value) => setTempFilters(prev => ({ ...prev, page_size: Number(value) }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select page size" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="20">20</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                          <SelectItem value="100">100</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Sort By</Label>
                      <Select
                        value={tempFilters.sort_by}
                        onValueChange={(value) => setTempFilters(prev => ({ ...prev, sort_by: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select field to sort" />
                        </SelectTrigger>
                        <SelectContent>
                          {SORT_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Sort Direction</Label>
                      <Select
                        value={tempFilters.sort_direction}
                        onValueChange={(value: "asc" | "desc") => setTempFilters(prev => ({ ...prev, sort_direction: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select sort direction" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">Ascending</SelectItem>
                          <SelectItem value="desc">Descending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        onClick={handleClearFilters}
                      >
                        Clear Filters
                      </Button>
                      <Button
                        variant="default"
                        onClick={handleSearch}
                      >
                        Search
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Panel - Table */}
              <div className="flex-1 overflow-auto p-6">
                {error && (
                  <div className="mb-4 p-4 text-red-500 bg-red-50 rounded-md">
                    {error}
                  </div>
                )}

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Trigger Time</TableHead>
                        <TableHead>Target</TableHead>
                        <TableHead>Status</TableHead>
                        {/* <TableHead>Changes</TableHead>
                        <TableHead>Trigger Context</TableHead> */}
                        {showDetail && (<TableHead>Detail</TableHead>)}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : histories.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            No execution history found
                          </TableCell>
                        </TableRow>
                      ) : (
                        histories.map((history, index) => (
                          <TableRow key={index}>
                            <TableCell>{format(convertTimeToGMT7(history.triggered_at), 'yyyy-MM-dd HH:mm:ss')}</TableCell>
                            <TableCell>
                              <div className="font-medium">{history.target_name ?? ""}</div>
                              <div className="text-xs text-muted-foreground">ID: {history.target_id}</div>
                            </TableCell>
                            <TableCell>{formatExecutionStatus(history.status)}</TableCell>
                            {/* <TableCell>
                              <pre className="whitespace-pre-wrap text-sm max-h-32 overflow-auto">
                                {JSON.stringify(history.changes, null, 2)}
                              </pre>
                            </TableCell>
                            <TableCell>
                              <pre className="whitespace-pre-wrap text-sm max-h-32 overflow-auto">
                                {JSON.stringify(history.trigger_context, null, 2)}
                              </pre>
                            </TableCell> */}
                            {showDetail && (
                              <TableCell>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleShowDetails(history.id)}
                                  aria-label="Detail"
                                >
                                  <NotepadTextIcon className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                <PaginationComponent
                  currentPage={filters.page}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  onPageChange={(value) => {
                    setFilters(prev => ({ ...prev, page: value }));
                    setSearchTrigger(prev => prev + 1);
                  }}
                />

                {totalPages > 1 && (
                  <div className="mt-4 flex justify-center">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                        disabled={filters.page === 1}
                      >
                        Previous
                      </Button>
                      <span className="mx-2">
                        Page {filters.page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                        disabled={filters.page === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent
          className="w-full max-w-[1400px] sm:max-w-[1400px] max-h-[90vh] bg-background flex flex-col"
          style={{ margin: 'auto' }}>
          <DialogHeader>
            <DialogTitle>Execution Details</DialogTitle>
          </DialogHeader>
          {selectedHistory && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="font-semibold">Trigger Time: </Label>
                  {format(convertTimeToGMT7(selectedHistory.triggered_at), 'yyyy-MM-dd HH:mm:ss')}
                </div>
                <div>
                  <Label className="font-semibold">Target ID: </Label>
                  {selectedHistory.target_id}
                </div>
                <div>
                  <Label className="font-semibold">Target Name: </Label>
                  {selectedHistory.target_name ?? "N/A"}
                </div>
                <div>
                  <Label className="font-semibold">Status: </Label>
                  {formatExecutionStatus(selectedHistory.status)}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="font-semibold text-lg">Changes</Label>
                  <div className="bg-card p-4 rounded-md">
                    <pre className="whitespace-pre-wrap text-sm overflow-auto">
                      {JSON.stringify(selectedHistory.changes, null, 2)}
                    </pre>
                  </div>
                </div>

                <div>
                  <Label className="font-semibold text-lg">Trigger Context</Label>
                  <div className="bg-card p-4 rounded-md">
                    <pre className="whitespace-pre-wrap text-sm overflow-auto">
                      {JSON.stringify(selectedHistory.trigger_context, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}



