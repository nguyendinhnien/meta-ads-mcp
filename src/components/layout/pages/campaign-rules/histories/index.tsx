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

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDays } from "date-fns";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

const ITEMS_PER_PAGE = 50;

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
    let isMounted = true;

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
              <TableHead>Time</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Rules</TableHead>
              <TableHead>Action Content</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ruleHistories.map((item, index) => (
              <TableRow key={index}>
                <TableCell>{item.time}</TableCell>
                <TableCell>{item.user}</TableCell>
                <TableCell>{item.action}</TableCell>
                <TableCell>{item.rules}</TableCell>
                <TableCell>{item.action_content}</TableCell>
              </TableRow>
            ))}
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
