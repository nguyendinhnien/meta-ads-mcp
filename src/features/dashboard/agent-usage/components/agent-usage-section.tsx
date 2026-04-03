"use client";

import { useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import type { DateRange } from "react-day-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DatePickerWithRange from "@/components/custom/date-picker-with-range";
import { AgentUsageTrendsTab } from "./agent-usage-trends-tab";
import { AgentUsageLeaderboardTab } from "./agent-usage-leaderboard-tab";
import { AgentUsageToolsTab } from "./agent-usage-tools-tab";

type Granularity = "day" | "week" | "month";

const GRANULARITY_OPTIONS: { value: Granularity; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export function AgentUsageSection() {
  const [dateRange, setDateRange] = useState<DateRange>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [granularity, setGranularity] = useState<Granularity>("day");

  const { startDate, endDate } = useMemo(
    () => ({
      startDate: format(dateRange.from ?? subDays(new Date(), 30), "yyyy-MM-dd"),
      endDate: format(dateRange.to ?? new Date(), "yyyy-MM-dd"),
    }),
    [dateRange],
  );

  const handleDateChange = (date?: DateRange) => {
    if (date?.from && date?.to) {
      setDateRange(date);
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold tracking-tight">
          <span className="text-violet-400">Agent</span> Usage
        </h1>
        <div className="flex items-center gap-2">
          <DatePickerWithRange
            dateDefault={dateRange}
            handleDate={handleDateChange}
          />
          <div className="flex gap-0.5 rounded-lg bg-muted p-0.5">
            {GRANULARITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setGranularity(opt.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  granularity === opt.value
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="trends">
        <TabsList>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="tools">Tools</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="mt-4">
          <AgentUsageTrendsTab
            startDate={startDate}
            endDate={endDate}
            granularity={granularity}
          />
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-4">
          <AgentUsageLeaderboardTab
            startDate={startDate}
            endDate={endDate}
          />
        </TabsContent>

        <TabsContent value="tools" className="mt-4">
          <AgentUsageToolsTab
            startDate={startDate}
            endDate={endDate}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
