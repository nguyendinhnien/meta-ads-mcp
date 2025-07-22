"use client";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { addDays, endOfDay, format, startOfDay } from "date-fns";
import { useCallback, useEffect, useState } from "react";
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
  { value: "campaign_name", label: "Campaign Name" },
  { value: "status", label: "Status" },
  { value: "execution_type", label: "Execution Type" },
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

export function ViewHistoriesModal({
  isOpen,
  onClose,
  ruleName,
  ruleId,
}: ViewHistoriesModalProps) {
  const { getHistoriesByRule } = useApiRule();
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
    if (filters.page !== 1) {
      fetchHistories();
    }
  }, [filters.page]);

  useEffect(() => {
    if (searchTrigger > 0) {
      fetchHistories();
    }
  }, [searchTrigger, fetchHistories]);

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

  const formatExecutionStatus = (status: string) => {
    const statusMap: Record<string, { label: string; className: string }> = {
      SUCCESS: { label: "Success", className: "text-green-600" },
      FAILED: { label: "Failed", className: "text-red-600" },
      PENDING: { label: "Pending", className: "text-yellow-600" },
      IN_PROGRESS: { label: "In Progress", className: "text-blue-600" }
    };

    const statusInfo = statusMap[status] || { label: status, className: "text-gray-600" };
    return <span className={statusInfo.className}>{statusInfo.label}</span>;
  };

  const totalPages = Math.ceil(totalItems / filters.page_size);

  return (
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
                    <Input
                      placeholder="Filter by status..."
                      value={tempFilters.status}
                      onChange={(e) => setTempFilters(prev => ({ ...prev, status: e.target.value.trim() }))}
                    />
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
                      <TableHead>Target Id</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Changes</TableHead>
                      <TableHead>Trigger Context</TableHead>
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
                            <div className="font-medium">{history.trigger_context?.target_name ?? ""}</div>
                            <div className="text-xs text-muted-foreground">ID: {history.target_id}</div>
                          </TableCell>
                          <TableCell>{formatExecutionStatus(history.status)}</TableCell>
                          <TableCell>
                            <pre className="whitespace-pre-wrap text-sm max-h-32 overflow-auto">
                              {JSON.stringify(history.changes, null, 2)}
                            </pre>
                          </TableCell>
                          <TableCell>
                            <pre className="whitespace-pre-wrap text-sm max-h-32 overflow-auto">
                              {JSON.stringify(history.trigger_context, null, 2)}
                            </pre>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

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
  );
}



