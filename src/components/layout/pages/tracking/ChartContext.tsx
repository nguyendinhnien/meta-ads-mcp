"use client"

import { createContext, useContext, useRef, useCallback } from 'react';

interface ChartContextType {
  refreshChartData: () => Promise<void>;
  setRefreshFunction: (chartId: string, fn: () => Promise<void>) => void;
}

const ChartContext = createContext<ChartContextType>({
  refreshChartData: async () => {},
  setRefreshFunction: () => {},
});

export const useChartContext = () => useContext(ChartContext);

export function ChartProvider({ children }: { children: React.ReactNode }) {
  // Use useRef to persist the refresh functions between renders
  const refreshFunctionsRef = useRef<Map<string, () => Promise<void>>>(new Map());

  const setRefreshFunction = useCallback((chartId: string, fn: () => Promise<void>) => {
    refreshFunctionsRef.current.set(chartId, fn);
  }, []);

  const refreshChartData = useCallback(async () => {
    console.group("Chart Refresh Flow");
    console.log("Starting chart refresh for all charts");
    
    const promises = Array.from(refreshFunctionsRef.current.values()).map(async (refreshFn) => {
      try {
        await refreshFn();
      } catch (error) {
        console.error("Error refreshing chart:", error);
      }
    });
    
    await Promise.all(promises);
    console.log("All charts refreshed");
    console.groupEnd();
  }, []);

  return (
    <ChartContext.Provider value={{ refreshChartData, setRefreshFunction }}>
      {children}
    </ChartContext.Provider>
  );
}