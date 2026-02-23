import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CheckIcon, ChevronsUpDownIcon, FilterIcon, SearchIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { BudgetManageFilterOptions, BudgetManageMetadata } from "../../budget-manage-types";
import { useBudgetManage } from "../../contexts/BudgetManageContext";
import { formatMonthLabel } from "../../utils/format-utils";

interface FilterBarProps {
  metadata: BudgetManageMetadata;
  onFilter?: () => void;
}

const FilterBarSelector = ({ placeholder, value, onChange, options = [], disableSearch = false }: {
  placeholder?: string;
  value?: any;
  onChange: (value: any) => void;
  options: { label: string; value: any }[];
  disableSearch?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedOption = options.find(option => {
    return String(option.value) === String(value)
  });

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-full px-3 border rounded-md cursor-pointer flex items-center justify-between min-w-0 bg-background transition-colors hover:bg-accent/50"
          aria-label={selectedOption ? `Selected: ${selectedOption.label}` : placeholder}
        >
          <span className={`truncate ${selectedOption ? 'text-foreground' : 'text-muted-foreground'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronsUpDownIcon className="w-4 h-4 text-muted-foreground shrink-0 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="min-w-(--radix-popover-trigger-width) p-0 bg-popover border-border"
        align="start"
        sideOffset={4}
      >
        {!disableSearch && (
          <div className="p-3 border-b border-border ">
            <div className="relative">
              <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring"
              />
            </div>
          </div>
        )}

        <div className="max-h-60 overflow-y-auto">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <div
                key={option.value}
                className="px-3 py-2 hover:bg-accent hover:text-accent-foreground cursor-pointer flex items-center justify-between"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setSearchQuery('');
                }}
              >
                <span className="text-foreground truncate">{option.label}</span>
                {String(value) === String(option.value) && (
                  <CheckIcon className="w-4 h-4 text-primary" />
                )}
              </div>
            ))
          ) : (
            <div className="px-3 py-2 text-muted-foreground">No options found</div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export const FilterBar = ({ metadata, onFilter }: FilterBarProps) => {
  const { filters, setFilters } = useBudgetManage();

  const filterOptions: BudgetManageFilterOptions = useMemo(() => {
    return {
      report_months: metadata.report_months.map(report_month => ({
        value: report_month,
        label: formatMonthLabel(report_month)
      })),
      app_names: [
        { value: 'All', label: 'All appNames' },
        ...metadata.app_names.map(app_name => ({
          value: app_name.display_name,
          label: `${app_name.key} - ${app_name.display_name}`
        })),
      ],
      platforms: [
        { value: 'All', label: 'All platforms' },
        ...metadata.platforms.map(platform => ({
          value: platform.key,
          label: platform.display_name
        })),
      ],
      channels: [
        { value: 'All', label: 'All channels' },
        ...metadata.channels.map(channel => ({
          value: channel.key,
          label: channel.display_name
        })),
      ],
    };
  }, [metadata]);

  // Effect to auto-select the first month on mount
  useEffect(() => {
    if (!filters.month && filterOptions.report_months.length > 0) {
      setFilters({
        month: new Date().toISOString().slice(0, 7),
      });
    }
  }, [filterOptions.report_months, filters.month, setFilters]);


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
        <FilterBarSelector
          placeholder="Select month..."
          value={filters.month}
          options={filterOptions.report_months}
          onChange={(value) => setFilters({ month: value })}
        />

        <FilterBarSelector
          placeholder="Select appName..."
          value={filters.appName || "All"}
          options={filterOptions.app_names}
          onChange={(value) => setFilters({
            appName: value === "All" ? "" : value,
          })}
        />

        <FilterBarSelector
          placeholder="Select platform..."
          value={filters.platform || "All"}
          options={filterOptions.platforms}
          onChange={(value) => setFilters({
            platform: value === "All" ? "" : value,
          })}
          disableSearch={true}
        />

        <FilterBarSelector
          placeholder="Select channel..."
          value={filters.channel || "All"}
          options={filterOptions.channels}
          onChange={(value) => setFilters({
            channel: value === "All" ? "" : value,
          })}
          disableSearch={true}
        />

        <Button onClick={handleApplyFilters} className="bg-primary hover:bg-primary/90">
          Apply Filters
        </Button>
      </div>
    </div >
  );
};

