"use client";
import { useState } from 'react';
import { DateRange } from 'react-day-picker';
import { addDays } from 'date-fns';
import Header from '@/components/layout/pages/dashboard/Header';
import FilterBar from '@/components/layout/pages/dashboard/FilterBar';
import SectionNavigator from '@/components/layout/pages/dashboard/SectionNavigator';
import UAOverallSection from '@/components/layout/pages/dashboard/UAOverallSection';
import BreakdownAnalysis from '@/components/layout/pages/dashboard/BreakdownAnalysis';
import PerformanceDetails from '@/components/layout/pages/dashboard/PerformanceDetails';
import CreativeAnalysis from '@/components/layout/pages/dashboard/CreativeAnalysis';
import TargetAudienceAnalysis from '@/components/layout/pages/dashboard/TargetAudienceAnalysis';
import AIAnalysisSection from '@/components/layout/pages/dashboard/AIAnalysisSection';
import CustomDashboard from '@/components/layout/pages/dashboard/CustomDashboard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboardIcon, WrenchIcon } from 'lucide-react';
import { toast } from 'sonner';

const DashboardSection = () => {
  const [filters, setFilters] = useState({
    geo: 'All',
    platform: 'All',
    channel: 'All',
    campaign: 'All',
    adSet: 'All',
    ad: 'All',
  });

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -14),
    to: new Date(),
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    toast.success(`Filter updated: ${key} → ${value}`);
  };

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setDateRange(range);
    toast.success(`Date range updated`);
  };

  const handleRefresh = () => {
    toast.info('Refreshing dashboard data...');
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <SectionNavigator />

      <main className="container mx-auto py-6 px-4">
        <FilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onRefresh={handleRefresh}
          dateRange={dateRange}
          onDateRangeChange={handleDateRangeChange}
        />

        <Tabs defaultValue="default" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="default" className="gap-2">
              <LayoutDashboardIcon className="w-4 h-4" />
              Default View
            </TabsTrigger>
            <TabsTrigger value="custom" className="gap-2">
              <WrenchIcon className="w-4 h-4" />
              Custom View
            </TabsTrigger>
          </TabsList>

          <TabsContent value="default" className="space-y-6">
            {/* Section 1: UA Overall */}
            <UAOverallSection filters={filters} dateRange={dateRange} />

            {/* Section 2: AI Analysis */}
            <div id="ai-analysis" className="scroll-mt-20">
              <AIAnalysisSection filters={filters} dateRange={dateRange} />
            </div>

            {/* Section 3: Breakdown Analysis */}
            <BreakdownAnalysis filters={filters} dateRange={dateRange} />

            {/* Section 4: Performance Details */}
            <PerformanceDetails filters={filters} dateRange={dateRange} />

            {/* Section 5: Creative Analysis */}
            <div id="creative-analysis" className="scroll-mt-20">
              <CreativeAnalysis filters={filters} dateRange={dateRange} />
            </div>

            {/* Section 6: Target Audience Analysis */}
            <TargetAudienceAnalysis filters={filters} dateRange={dateRange} />
          </TabsContent>

          <TabsContent value="custom">
            <CustomDashboard />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default DashboardSection;
