"use client";

import { useState } from "react";
import Link from "next/link";
import { addDays } from "date-fns";
import { ArrowUpRightIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Button } from "@/components/ui/button";
import FilterBar from "@/components/layout/pages/dashboard/FilterBar";
import UAOverallSection from "@/components/layout/pages/dashboard/UAOverallSection";

type Filters = {
  game: string;
  geo: string;
  platform: string;
  channel: string;
};

function getDefaultDateRange(): DateRange {
  return { from: addDays(new Date(), -14), to: new Date() };
}

export function SmartDashboardPage() {
  const [filters, setFilters] = useState<Filters>({
    game: "",
    geo: "",
    platform: "",
    channel: "",
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>(getDefaultDateRange);

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleRefresh = () => {
    setDateRange((prev) => (prev ? { ...prev } : undefined));
  };

  return (
    <div className="p-6 overflow-auto h-full">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-semibold">Smart Dashboard</h1>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/overview">
            <ArrowUpRightIcon className="h-4 w-4 mr-1.5" />
            Full Dashboard
          </Link>
        </Button>
      </div>
      <FilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onRefresh={handleRefresh}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
      />
      <UAOverallSection filters={filters} dateRange={dateRange} />
    </div>
  );
}
