"use client";
import { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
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

interface HistoryItem {
  time: string;
  user: string;
  action: string;
  rules: string;
  actionContent: string;
}

const ITEMS_PER_PAGE = 50;

export function HistoriesSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState("all");
  const [selectedRule, setSelectedRule] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });

  // Mock data - replace with actual API call
  const historyData: HistoryItem[] = [
    {
      time: "2025-04-01 10:30:00",
      user: "John Doe",
      action: "Update",
      rules: "Rule A",
      actionContent: "Changed threshold from 10 to 20"
    },
    // Add more mock data as needed
  ];

  // Mock users and rules - replace with actual data
  const users = ["John Doe", "Jane Smith"];
  const rules = ["Rule A", "Rule B", "Rule C"];

  const filteredHistory = historyData.filter(item => {
    const matchesSearch = 
      item.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.rules.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.actionContent.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesUser = selectedUser === "all" || item.user === selectedUser;
    const matchesRule = selectedRule === "all" || item.rules === selectedRule;
    
    const itemDate = new Date(item.time);
    const matchesDate = 
      (!dateRange.from || itemDate >= dateRange.from) &&
      (!dateRange.to || itemDate <= dateRange.to);

    return matchesSearch && matchesUser && matchesRule && matchesDate;
  });

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedUser, selectedRule, dateRange]);

  const totalPages = Math.ceil(filteredHistory.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentItems = filteredHistory.slice(startIndex, endIndex);

  const getPageNumbers = () => {
    const maxVisiblePages = 5;
    const pages: (number | 'ellipsis')[] = [];
    
    if (totalPages <= maxVisiblePages) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    pages.push(1);
    
    if (currentPage > 3) {
      pages.push('ellipsis');
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push('ellipsis');
    }

    pages.push(totalPages);
    
    return pages;
  };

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
              <SelectItem value="all">All Users</SelectItem>
              {users.map(user => (
                <SelectItem key={user} value={user}>{user}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedRule} onValueChange={setSelectedRule}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by rule" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rules</SelectItem>
              {rules.map(rule => (
                <SelectItem key={rule} value={rule}>{rule}</SelectItem>
              ))}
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
            {currentItems.map((item, index) => (
              <TableRow key={index}>
                <TableCell>{item.time}</TableCell>
                <TableCell>{item.user}</TableCell>
                <TableCell>{item.action}</TableCell>
                <TableCell>{item.rules}</TableCell>
                <TableCell>{item.actionContent}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              {currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  />
                </PaginationItem>
              )}

              {getPageNumbers().map((pageNum, index) => (
                <PaginationItem key={index}>
                  {pageNum === 'ellipsis' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      onClick={() => setCurrentPage(pageNum)}
                      isActive={currentPage === pageNum}
                    >
                      {pageNum}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              {currentPage < totalPages && (
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </div>
      )}

      <div className="mt-2 text-center text-sm text-muted-foreground">
        Showing {startIndex + 1} to {Math.min(endIndex, filteredHistory.length)} of {filteredHistory.length} entries
      </div>
    </div>
  );
}
