"use client";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { convertTimeToGMT7 } from "@/lib/rule-util";
import { RuleHistory } from "@/lib/types-rule";
import { generatePaginationRange } from "@/lib/utils";
import { addDays, format } from "date-fns";
import { SlidersHorizontalIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DateRange } from "react-day-picker";

const ITEMS_PER_PAGE = 20; // Adjusted for consistency, was 50

// --- Helper Functions and Components for Action Content ---

interface ChangeDetail {
  key: string;
  oldVal?: any;
  newVal?: any;
  isAdded?: boolean;    // Added for clarity
  isRemoved?: boolean;  // Added for clarity
  isModified?: boolean; // Added for clarity
}

const formatDisplayValue = (val: any): string => {
  const maxLength = 50;
  if (val === null || val === undefined) return "<span class=\"text-gray-400\">(empty)</span>";
  if (typeof val === 'string') return val.length > maxLength ? `\"${val.substring(0, maxLength)}...\"` : `\"${val}\"`;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    const str = JSON.stringify(val);
    return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
  }
  if (typeof val === 'object') {
    const str = JSON.stringify(val);
    return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
  }
  return String(val);
};

// UPDATED: processHistoryItemDetails will replace parseActionContent for generating ChangeDetail[]
const processHistoryItemDetails = (actionContentString: string, action: string): { summary: string | null; changes: ChangeDetail[] } => {
  let parsedContent;
  try {
    parsedContent = JSON.parse(actionContentString);
  } catch (error) {
    console.error("Failed to parse action_content JSON:", error);
    return { summary: "Error parsing content", changes: [{ key: "Error", newVal: "Invalid action_content (JSON parse failed)", isModified: true }] };
  }

  const changeDetailsData = parsedContent.change_details as Record<string, any> | undefined;
  const ruleSnapshotData = parsedContent.rule_snapshot as Record<string, any> | undefined;
  const derivedSummary = parsedContent.summary || parsedContent.rule_name || (changeDetailsData ? changeDetailsData.name : null) || parsedContent.rules;

  const finalChanges: ChangeDetail[] = [];

  if (action === "Create") {
    if (changeDetailsData) {
      for (const key in changeDetailsData) {
        if (Object.prototype.hasOwnProperty.call(changeDetailsData, key)) {
          finalChanges.push({ key, newVal: changeDetailsData[key], isAdded: true });
        }
      }
    } else {
      finalChanges.push({ key: "Info", newVal: "No change_details found for Create action.", isAdded: true });
    }
  } else if (action === "Update") {
    if (changeDetailsData) {
      for (const key in changeDetailsData) {
        if (Object.prototype.hasOwnProperty.call(changeDetailsData, key)) {
          const detail = changeDetailsData[key];
          if (typeof detail === 'object' && detail !== null && 'old' in detail && 'new' in detail) {
            finalChanges.push({
              key,
              oldVal: detail.old,
              newVal: detail.new,
              isModified: true
            });
          } else {
            finalChanges.push({ key, newVal: detail, isModified: true, isAdded: false });
          }
        }
      }
      if (Object.keys(changeDetailsData).length === 0) {
        finalChanges.push({ key: "Info", newVal: "Update action with no specific field changes listed in change_details.", isAdded: true });
      }
    } else {
      finalChanges.push({ key: "Warning", newVal: "Missing change_details for Update action.", isModified: true });
    }
  } else if (action === "Delete") {
    if (ruleSnapshotData) {
      for (const key in ruleSnapshotData) {
        if (Object.prototype.hasOwnProperty.call(ruleSnapshotData, key)) {
          finalChanges.push({ key, oldVal: ruleSnapshotData[key], isRemoved: true });
        }
      }
    } else {
      finalChanges.push({ key: "Info", newVal: "No rule_snapshot found for Delete action.", isAdded: true });
    }
  } else { // Fallback for other/unknown actions
    if (changeDetailsData) {
      for (const key in changeDetailsData) {
        if (Object.prototype.hasOwnProperty.call(changeDetailsData, key)) {
          finalChanges.push({ key, newVal: changeDetailsData[key], isAdded: true });
        }
      }
    } else {
      finalChanges.push({ key: "Info", newVal: `No change_details for action: ${action}.`, isAdded: true });
    }
  }
  return { summary: derivedSummary, changes: finalChanges };
};


const ChangeDetailViewer = ({ changes }: { changes: ChangeDetail[] }) => {
  if (!changes || changes.length === 0) {
    return <span className="text-xs text-muted-foreground">No specific details available.</span>;
  }

  return (
    <ul className="list-none space-y-1 text-xs">
      {changes.map((change, index) => (
        <li key={index}>
          <span className="font-semibold text-gray-700 dark:text-gray-300">{change.key}:</span>{' '}
          {change.isModified && (
            <>
              <span className="text-red-500 line-through" dangerouslySetInnerHTML={{ __html: formatDisplayValue(change.oldVal) }} />
              <span className="mx-1">→</span>
              <span className="text-green-500 font-medium" dangerouslySetInnerHTML={{ __html: formatDisplayValue(change.newVal) }} />
            </>
          )}
          {change.isAdded && (
            <span className="text-green-500 font-medium" dangerouslySetInnerHTML={{ __html: formatDisplayValue(change.newVal) }} />
          )}
          {change.isRemoved && (
            <span className="text-red-500 line-through" dangerouslySetInnerHTML={{ __html: formatDisplayValue(change.oldVal) }} />
          )}
        </li>
      ))}
    </ul>
  );
};

// --- End Helper Functions and Components ---

export function HistoriesSection() {
  const { getAllHistories } = useApiRule();
  // Filters State
  const [user, setUser] = useState(""); // Renamed from selectedUser
  // const [selectedRule, setSelectedRule] = useState(""); // Rule ID filter seems to be missing from UI, keeping if needed for API
  const [action, setAction] = useState("all"); // Default to 'all'
  const [ruleName, setRuleName] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });

  // Pagination and Data State
  const [currentPage, setCurrentPage] = useState(1);
  const [ruleHistories, setRuleHistories] = useState<RuleHistory[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isFiltersOpen, setIsFiltersOpen] = useState(true);

  const fetchHistories = useCallback(async (pageToFetch: number) => {
    setIsLoading(true);
    try {
      const response = await getAllHistories({
        page: pageToFetch,
        page_size: ITEMS_PER_PAGE,
        user: user || undefined,
        action: action === "all" ? undefined : action,
        rule_name: ruleName || undefined,
        start_date: dateRange.from ? format(dateRange.from, 'yyyy-MM-dd') : undefined,
        end_date: dateRange.to ? format(dateRange.to, 'yyyy-MM-dd') : undefined,
      });
      setRuleHistories(response.items);
      setTotalItems(response.metadata.total);
    } catch (error) {
      console.error("Failed to fetch rule histories:", error);
      // todo: toast.error("Failed to load rule histories.");
    } finally {
      setIsLoading(false);
    }
  }, [getAllHistories, user, action, ruleName, dateRange]);

  useEffect(() => {
    fetchHistories(currentPage);
  }, [currentPage, fetchHistories]);

  useEffect(() => {
    setCurrentPage(1);
  }, [user, action, ruleName, dateRange]);


  const handleClearFilters = () => {
    setUser("");
    setAction("all");
    setRuleName("");
    setDateRange({
      from: addDays(new Date(), -7),
      to: new Date(),
    });
    // setCurrentPage(1); // Handled by useEffect
  };

  const handleApplyFilters = () => {
    // fetchHistories(1); // Or rely on useEffect that resets page and fetches
    setCurrentPage(1); // Ensure page reset triggers fetch
  };

  return (
    <div className="container mx-auto py-6 pl-6 pr-6">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold">Rule Update History</h1>
        <Button variant="outline" onClick={() => setIsFiltersOpen(!isFiltersOpen)}>
          <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
          Filters
        </Button>
      </div>

      <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="mb-6">
        <CollapsibleContent>
          <Card>
            <CardHeader>
              <CardTitle>Filter History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="user">User</Label>
                  <Input
                    id="user"
                    placeholder="Enter user..."
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="action">Action</Label>
                  {/* Changed to Select for consistency */}
                  <Select value={action} onValueChange={setAction} name="action">
                    <SelectTrigger id="action">
                      <SelectValue placeholder="All Actions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="Create">Create</SelectItem>
                      <SelectItem value="Update">Update</SelectItem>
                      <SelectItem value="Delete">Delete</SelectItem>
                      {/* Add other specific actions if API supports them as distinct filters */}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="ruleName">Rule Name</Label>
                  <Input
                    id="ruleName"
                    placeholder="Enter rule name..."
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="dateRange">Date Range</Label>
                  <DatePickerWithRange
                    dateDefault={dateRange}
                    handleDate={(date) => setDateRange(date || { from: undefined, to: undefined })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleClearFilters}>Clear Filters</Button>
                <Button onClick={handleApplyFilters}>Apply Filters</Button>
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Time</TableHead>
              <TableHead className="w-[10%]">User</TableHead>
              <TableHead className="w-[10%]">Action</TableHead>
              <TableHead className="w-[10%]">Rule</TableHead>
              <TableHead className="w-[20%]">Summary</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">Loading history...</TableCell>
              </TableRow>
            ) : ruleHistories.length > 0 ? (
              ruleHistories.map((item) => {
                const { summary, changes } = processHistoryItemDetails(item.action_content, item.action);
                return (
                  <TableRow key={item.id}>
                    <TableCell className="text-xs">
                      <div className="flex flex-col">
                        {(() => {
                          const timeInBangkok = convertTimeToGMT7(item.time);
                          return (
                            <>
                              <span>{format(timeInBangkok, 'yyyy-MM-dd')}</span>
                              <span className="text-muted-foreground">{format(timeInBangkok, 'HH:mm:ss')}</span>
                            </>
                          );
                        })()}
                      </div>
                    </TableCell>
                    <TableCell>{item.user}</TableCell><TableCell>{item.action}</TableCell>
                    <TableCell>{item.rules}</TableCell>
                    <TableCell className="text-sm">
                      {summary || <span className="text-muted-foreground italic">No summary</span>}
                    </TableCell><TableCell>
                      <ChangeDetailViewer changes={changes} />
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8">No rule history found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalItems > 0 && Math.ceil(totalItems / ITEMS_PER_PAGE) > 1 && (
        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              {currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious onClick={() => setCurrentPage(prev => prev - 1)} />
                </PaginationItem>
              )}
              {generatePaginationRange(currentPage, Math.ceil(totalItems / ITEMS_PER_PAGE)).map((item, index) => {
                if (typeof item === 'string') {
                  return (
                    <PaginationItem key={`${item}-${index}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  );
                }
                return (
                  <PaginationItem key={item}>
                    <PaginationLink
                      onClick={() => setCurrentPage(item)}
                      isActive={currentPage === item}
                    >
                      {item}
                    </PaginationLink>
                  </PaginationItem>
                );
              })}
              {currentPage < Math.ceil(totalItems / ITEMS_PER_PAGE) && (
                <PaginationItem>
                  <PaginationNext onClick={() => setCurrentPage(prev => prev + 1)} />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </div>
      )}
      {totalItems > 0 && (
        <div className="mt-1 text-center text-xs text-muted-foreground">
          Page {currentPage} of {Math.ceil(totalItems / ITEMS_PER_PAGE)} ({totalItems} items)
        </div>
      )}
    </div>
  );
}
