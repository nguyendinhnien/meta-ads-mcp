"use client";
import { useEffect, useState, useRef } from "react";
import { DateRange } from "react-day-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { RuleHistory } from "@/lib/types-rule";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { convertTimeToGMT7 } from "@/lib/rule-util";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { addDays } from "date-fns";
import { format } from 'date-fns';
import {
  Pagination,
  PaginationContent,
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 50;

// --- Helper Functions and Components for Action Content ---

interface ChangeDetail {
  key: string;
  oldVal?: any;
  newVal: any;
}

const formatDisplayValue = (val: any): string => {
  const maxLength = 50; // Max length before truncating

  if (val === null || val === undefined) return "null";

  // Handle primitive types first
  if (typeof val === 'string') {
    return val.length > maxLength ? val.substring(0, maxLength) + '...' : val;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }

  // Handle arrays
  if (Array.isArray(val)) {
    const str = `[${val.join(', ')}]`; // Simple representation
    return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
  }

  // Handle objects
  if (typeof val === 'object') {
    const str = JSON.stringify(val);
    return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
  }

  // Fallback for any other types
  return String(val);
};

const parseActionContent = (content: string): { summary: string | null; changes: ChangeDetail[] } => {
  let parsedContent: any = null;
  try {
    parsedContent = JSON.parse(content);
  } catch (error) {
    console.error("Failed to parse action_content JSON:", error);
    return { summary: "Error parsing content", changes: [] };
  }

  if (!parsedContent || typeof parsedContent !== 'object') {
    return { summary: "Invalid content format", changes: [] };
  }

  const summary = parsedContent.summary || null;
  delete parsedContent.summary; // Remove summary for easier iteration

  const changes: ChangeDetail[] = [];

  // Determine if it's likely a create or update based on content structure
  let isLikelyUpdate = false;
  Object.values(parsedContent).forEach(value => {
    if (typeof value === 'object' && value !== null && 'old' in value && 'new' in value) {
      isLikelyUpdate = true;
    }
  });

  // Populate changes based on the determined type
  Object.entries(parsedContent).forEach(([key, value]) => {
    if (isLikelyUpdate && typeof value === 'object' && value !== null && 'old' in value && 'new' in value) {
      // It's an update field with old/new structure
      changes.push({ key, oldVal: value.old, newVal: value.new });
    } else {
      // It's either a create action, or a field added/present during an update without the old/new structure
      // Treat its value as the 'new' value
      changes.push({ key, newVal: value });
    }
  });

  return { summary, changes };
};

const ChangeDetailViewer = ({ changes }: { changes: ChangeDetail[] }) => {
  if (changes.length === 0) {
    return <span className="text-xs text-muted-foreground">No details available.</span>;
  }

  return (
    <ul className="list-none space-y-1 text-xs">
      {changes.map((change, index) => (
        <li key={index}>
          <span className="font-medium">{change.key}:</span>{' '}
          {change.oldVal !== undefined ? (
            <>
              <span className="text-red-600">{formatDisplayValue(change.oldVal)}</span>
              <span className="mx-1">→</span>
              <span className="text-green-600 font-medium">{formatDisplayValue(change.newVal)}</span>
            </>
          ) : (
            <span className="text-green-600 font-medium">{formatDisplayValue(change.newVal)}</span>
          )}
        </li>
      ))}
    </ul>
  );
};

// --- End Helper Functions and Components ---

export function HistoriesSection() {
  const { getAllHistories } = useApiRule();
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRule, setSelectedRule] = useState("");
  const [action, setAction] = useState("");
  const [ruleName, setRuleName] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });
  const [ruleHistories, setRuleHistories] = useState<RuleHistory[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [isSearchTriggered, setIsSearchTriggered] = useState(false);
  const hasFetchedInitially = useRef(false);

  useEffect(() => {
    const fetchHistories = async () => {
      if (!isSearchTriggered && hasFetchedInitially.current) return;
      hasFetchedInitially.current = true;

      try {
        const response = await getAllHistories({
          page: currentPage,
          page_size: itemsPerPage,
          user: selectedUser,
          rule_id: selectedRule,
          action: action,
          rule_name: ruleName,
          start_date: startDate?.toISOString(),
          end_date: endDate?.toISOString(),
        });
        setRuleHistories(response.items);
        setTotalItems(response.metadata.total);
      } catch (error) {
        console.error("Failed to fetch rule histories:", error);
      }
    };
    fetchHistories();
  }, [currentPage, itemsPerPage, isSearchTriggered]);

  useEffect(() => {
    setIsSearchTriggered(false);
  }, [selectedUser, selectedRule, action, ruleName, startDate, endDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedUser, selectedRule, dateRange]);

  return (
    <div className="container mx-auto py-6 pl-6 pr-6">
      <div className="mb-6 space-y-4">
        <h1 className="text-2xl font-bold">Rule Update History</h1>
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Filter</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4">
                {/* <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map(user => (
                  <SelectItem key={user} value={user}>{user}</SelectItem>
                ))}
              </SelectContent>
              </Select> */}
                <div>
                  <Label className="text-sm font-semibold">User</Label>
                  <Input
                    placeholder="User..."
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="create">Create</SelectItem>
                <SelectItem value="update">Update</SelectItem>
                <SelectItem value="delete">Delete</SelectItem>
              </SelectContent>
            </Select> */}
                <div>
                  <Label className="text-sm font-semibold">Action</Label>
                  <Input
                    placeholder="Action..."
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold">Rule Name</Label>
                  <Input
                    placeholder="Rule Name..."
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="w-full"
                  />
                </div>

                <div>
                  <Label className="text-sm font-semibold">Pick range date</Label>
                  <DatePickerWithRange
                    dateDefault={dateRange}
                    handleDate={(date) => setDateRange(date || { from: undefined, to: undefined })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="flex justify-start gap-4">
          <Button variant="outline" onClick={() => {
            setSelectedUser("all");
            setAction("all");
            setRuleName("");
            setStartDate(undefined);
            setEndDate(undefined);
            setIsSearchTriggered(false);
          }}>
            Clean All Filters
          </Button>

          <Button variant="default" onClick={() => setIsSearchTriggered(true)}>
            Search
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Time</TableHead>
              <TableHead className="w-[10%]">User</TableHead>
              <TableHead className="w-[10%]">Action</TableHead>
              {/* <TableHead>Rules</TableHead> */}
              <TableHead className="w-[25%]">Summary</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ruleHistories.map((item, index) => {
              const { summary, changes } = parseActionContent(item.action_content);
              return (
                <TableRow key={index}>
                  <TableCell className="text-xs">
                    <div className="flex flex-col">
                      {(() => {
                        const timeInBangkok = convertTimeToGMT7(item.time)
                        return (
                          <>
                            <span>{format(timeInBangkok, 'yyyy-MM-dd')}</span>
                            <span className="text-muted-foreground">{format(timeInBangkok, 'HH:mm:ss')}</span>
                          </>
                        );
                      })()}
                    </div>
                  </TableCell>
                  <TableCell>{item.user}</TableCell>
                  <TableCell>{item.action}</TableCell>
                  {/* <TableCell>{item.rules}</TableCell> */}
                  <TableCell className="text-sm">{summary || '-'}</TableCell>
                  <TableCell>
                    <ChangeDetailViewer changes={changes} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {totalItems > ITEMS_PER_PAGE && (
        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>

                <span className="mx-2">{currentPage} of {Math.ceil(totalItems / itemsPerPage)}</span>

                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  disabled={currentPage >= Math.ceil(totalItems / itemsPerPage)}
                >
                  Next
                </Button>
              </div>

              <div className="mt-2 text-center text-sm text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to
                {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
              </div>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
