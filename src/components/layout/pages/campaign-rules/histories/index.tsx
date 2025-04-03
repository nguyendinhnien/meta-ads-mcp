"use client";
import { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  const { getRuleHistories } = useApiRule();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState("all");
  const [selectedRule, setSelectedRule] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });
  const [ruleHistories, setRuleHistories] = useState<RuleHistory[]>([]);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    const fetchHistories = async () => {
      try {
        const response = await getRuleHistories({
          page: currentPage,
          page_size: itemsPerPage,
        });
        setRuleHistories(response.items);
        setTotalItems(response.metadata.total);
      } catch (error) {
        console.error("Failed to fetch rule histories:", error);
      }
    };

    fetchHistories();
  }, [currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedUser, selectedRule, dateRange]);

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6 space-y-4">
        <h1 className="text-2xl font-bold">Rule Update History</h1>
        
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
          
          <Select value={selectedUser} onValueChange={setSelectedUser}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by user" />
            </SelectTrigger>
            <SelectContent>
              {/* <SelectItem value="all">All Users</SelectItem>
              {users.map(user => (
                <SelectItem key={user} value={user}>{user}</SelectItem>
              ))} */}
            </SelectContent>
          </Select>

          <Select value={selectedRule} onValueChange={setSelectedRule}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by rule" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rules</SelectItem>
              {/* {rules.map(rule => (
                <SelectItem key={rule} value={rule}>{rule}</SelectItem>
              ))} */}
            </SelectContent>
          </Select>

          <DatePickerWithRange
            dateDefault={dateRange}
            handleDate={(date) => setDateRange(date || { from: undefined, to: undefined })}
          />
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
