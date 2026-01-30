import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarIcon, FilterIcon } from "lucide-react";
import { useMemo } from "react";
import type { BudgetManageFilterOptions, BudgetManageMetadata } from "../../budget-manage-types";
import { useBudgetManage } from "../../contexts/BudgetManageContext";

interface FilterBarProps {
  metadata: BudgetManageMetadata;
  onFilter?: () => void;
}

export const FilterBar = ({ metadata, onFilter }: FilterBarProps) => {
  const { filters, setFilters } = useBudgetManage();

  const filterOptions: BudgetManageFilterOptions = useMemo(() => {
    return {
      report_months: metadata.report_months.map(report_month => ({ value: report_month, label: report_month })),
      app_names: metadata.app_names.map(app_name => ({ value: app_name, label: app_name })),
      platforms: metadata.platforms.map(platform => ({ value: platform.key, label: platform.display_name })),
      channels: metadata.channels.map(channel => ({ value: channel.key, label: channel.display_name })),
    };
  }, [metadata]);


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
            {filterOptions.report_months.map((month) => (
              <SelectItem key={month.value} value={month.value}>{month.label}</SelectItem>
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
            {filterOptions.app_names.map((appName) => (
              <SelectItem key={appName.value} value={appName.value}>{appName.label}</SelectItem>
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
              <SelectItem key={platform.value} value={platform.value}>{platform.label}</SelectItem>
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
              <SelectItem key={channel.value} value={channel.value}>{channel.label}</SelectItem>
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

