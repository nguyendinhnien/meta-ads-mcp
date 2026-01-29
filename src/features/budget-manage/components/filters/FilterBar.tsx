import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarIcon, FilterIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { MOCK_FILTER_OPTIONS } from "../../budget-manage-constants";
import type { FilterOptions } from "../../budget-manage-types";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { useApiBudgetManage } from "../../hooks/use-api-budget-manage";

interface FilterBarProps {
  onFilter?: () => void;
}

export const FilterBar = ({ onFilter }: FilterBarProps) => {
  const { filters, setFilters } = useBudgetManage();
  const { getFilterOptions } = useApiBudgetManage();

  const [filterOptions, setFilterOptions] = useState<FilterOptions>(MOCK_FILTER_OPTIONS);

  // Fetch filter options on mount
  useEffect(() => {
    const fetchOptions = async () => {
      const result = await getFilterOptions();
      if (result.data) {
        setFilterOptions(result.data);
      }
      // Fallback to mock data is handled in the API hook
    };

    fetchOptions();
  }, [getFilterOptions]);

  const handleApplyFilters = () => {
    onFilter?.();
  };

  return (
    <div className="bg-card rounded-xl border p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <FilterIcon className="h-4 w-4 text-primary" />
        <h3 className="font-medium text-sm">Filters</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <Select
          value={filters.month}
          onValueChange={(value) => setFilters({ ...filters, month: value })}
        >
          <SelectTrigger className="bg-background">
            <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Select Month" />
          </SelectTrigger>
          <SelectContent>
            {filterOptions.months.map((month) => (
              <SelectItem key={month} value={month}>{month}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.appName}
          onValueChange={(value) => setFilters({ ...filters, appName: value })}
        >
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All AppNames" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All AppNames</SelectItem>
            {filterOptions.appNames.map((appName) => (
              <SelectItem key={appName} value={appName}>{appName}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.platform}
          onValueChange={(value) => setFilters({ ...filters, platform: value })}
        >
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All Platforms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Platforms</SelectItem>
            {filterOptions.platforms.map((platform) => (
              <SelectItem key={platform} value={platform}>{platform}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.channel}
          onValueChange={(value) => setFilters({ ...filters, channel: value })}
        >
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="All Channels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Channels</SelectItem>
            {filterOptions.channels.map((channel) => (
              <SelectItem key={channel} value={channel}>{channel}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button onClick={handleApplyFilters} className="bg-primary hover:bg-primary/90">
          Apply Filters
        </Button>
      </div>
    </div>
  );
};
