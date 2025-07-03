"use client"

import { createContext, useContext, useRef, useCallback } from 'react';

interface ChartContextType {
  refreshChartData: () => Promise<void>;
  setRefreshFunction: (fn: () => Promise<void>) => void;
}

const ChartContext = createContext<ChartContextType>({
  refreshChartData: async () => {},
  setRefreshFunction: () => {},
});

export const useChartContext = () => useContext(ChartContext);

export function ChartProvider({ children }: { children: React.ReactNode }) {
  // Use useRef to persist the refresh function between renders
  const refreshFunctionRef = useRef<(() => Promise<void>) | null>(null);

  const setRefreshFunction = useCallback((fn: () => Promise<void>) => {
    refreshFunctionRef.current = fn;
  }, []);

  const refreshChartData = useCallback(async () => {
    console.group("Chart Refresh Flow");
    console.log("Starting chart refresh");
    
    if (refreshFunctionRef.current) {
      console.log("Executing refresh function");
      await refreshFunctionRef.current();
      console.log("Refresh complete");
    } else {
      console.warn("No refresh function registered");
    }
    
    console.groupEnd();
  }, []);

  return (
    <ChartContext.Provider value={{ refreshChartData, setRefreshFunction }}>
      {children}
    </ChartContext.Provider>
  );
}