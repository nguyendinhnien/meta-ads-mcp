"use client";

import { memo } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading skeleton for chart components
 * Memoized to prevent unnecessary re-renders
 */
export const ChartSkeleton = memo(function ChartSkeleton() {
  return (
    <div className="h-[280px] flex items-center justify-center bg-slate-50 rounded-lg">
      <div className="text-center">
        <Skeleton className="h-6 w-6 rounded-full mx-auto mb-2" />
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
});

/**
 * Loading skeleton for KPI dashboard cards
 */
export const KPIDashboardSkeleton = memo(function KPIDashboardSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="bg-white rounded-lg border border-slate-200 p-5">
          <Skeleton className="h-4 w-32 mb-2" />
          <Skeleton className="h-8 w-24 mb-3" />
          <Skeleton className="h-6 w-40" />
        </div>
      ))}
    </div>
  );
});

export default ChartSkeleton;
