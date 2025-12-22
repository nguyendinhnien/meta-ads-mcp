"use client";

import { FilterConfig, FilterOption, FilterRenderer } from "@/components/custom/campaign-rules/filter-selector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, startOfMonth } from "date-fns";
import { SlidersHorizontalIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";

// Filter types
export interface BudgetFilterState {
    // Required
    month: string;
    // For daily chart
    dateRange: DateRange;
    // Group by values
    groupBy: string[];
    // Filter values
    country: string[];
    gameGroup: string[];
    portal: string[];
    platform: string[];
    version: string[];
    channel: string[];
}

export type BudgetFilterType =
    | 'groupBy'
    | 'country'
    | 'gameGroup'
    | 'portal'
    | 'platform'
    | 'month'
    | 'dateRange'
    | 'version'
    | 'channel';


export interface BudgetFilterOptions {
    groupByOptions?: FilterOption[];
    countryOptions?: FilterOption[];
    gameGroupOptions?: FilterOption[];
    portalOptions?: FilterOption[];
    platformOptions?: FilterOption[];
    monthOptions?: FilterOption[];
    dateRangeOptions?: FilterOption[];
    versionOptions?: FilterOption[];
    channelOptions?: FilterOption[];
    [key: string]: FilterOption[] | undefined;
}

const FILTER_CONFIGS: Record<BudgetFilterType, FilterConfig> = {
    groupBy: {
        label: 'Group By',
        placeholder: 'Select group by',
        optionsKey: 'groupByOptions',
        type: 'multiselect'
    },
    country: {
        label: 'Country Code',
        placeholder: 'Select country codes',
        optionsKey: 'countryOptions',
        type: 'multiselect'
    },
    gameGroup: {
        label: 'Game Group',
        placeholder: 'Select game groups',
        optionsKey: 'gameGroupOptions',
        type: 'multiselect'
    },
    portal: {
        label: 'Portal',
        placeholder: 'Select portals',
        optionsKey: 'portalOptions',
        type: 'multiselect'
    },
    platform: {
        label: 'Platform',
        placeholder: 'Select platform',
        optionsKey: 'platformOptions',
        type: 'select'
    },
    month: {
        label: 'Month',
        placeholder: 'Select months',
        optionsKey: 'monthOptions',
        type: 'select'
    },
    dateRange: {
        label: 'Date Range',
        placeholder: 'Select date range',
        optionsKey: 'emptyOptions',
        type: 'daterange'
    },
    version: {
        label: 'Version',
        placeholder: 'Select versions',
        optionsKey: 'versionOptions',
        type: 'select'
    },
    channel: {
        label: 'Channel',
        placeholder: 'Select channels',
        optionsKey: 'channelOptions',
        type: 'multiselect'
    }
};

export interface BudgetFilterGroupProps {
    // Filter values
    filters: BudgetFilterState;
    onFiltersChange: (filters: BudgetFilterState) => void;

    // Enabled filter types
    enabledFilters: BudgetFilterType[];

    // Data for populating dropdowns
    filterOptions: BudgetFilterOptions;

    // Custom actions
    onSearch?: () => void;
    onClear?: () => void;

    // Styling
    className?: string;
    width?: string;

    // UI customization
    isVisible?: boolean;
    onToggleVisibility?: () => void;
    showToggleButton?: boolean;
}

// Default filter values
export const createDefaultFilters = (overrides?: Partial<BudgetFilterState>): BudgetFilterState => {
    const currentMonth = format(new Date(), 'yyyy-MM');

    return {
        month: currentMonth,
        dateRange: {
            from: startOfMonth(new Date()),
            to: new Date()
        },
        groupBy: [],
        country: [],
        gameGroup: [],
        portal: [],
        platform: [],
        version: ["*"],
        channel: [],
        ...overrides
    };
};

export function BudgetFilterGroup({
    filters,
    onFiltersChange,
    enabledFilters,
    filterOptions,
    isVisible = true,
    onToggleVisibility,
    showToggleButton = false,
    onSearch,
    onClear,
    className = "",
}: BudgetFilterGroupProps) {
    // Local state for immediate UI updates
    const [localFilters, setLocalFilters] = useState<BudgetFilterState>(filters);

    // Update local state when props change
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    // Handle filter changes
    const handleFilterChange = (filterType: string, value: any | any[]) => {
        const newFilters = {
            ...localFilters,
            [filterType]: value
        };
        setLocalFilters(newFilters);

        if (filterType === "month") {
            newFilters.version = ["*"];
            applyFilter(newFilters);
        }
    };

    // Clear all filters
    const clearFilters = () => {
        const clearedFilters = createDefaultFilters();
        setLocalFilters(clearedFilters);
        onFiltersChange(clearedFilters);
        onClear?.();
    };

    // Apply filter
    const applyFilter = (filters: BudgetFilterState | null = null) => {
        onFiltersChange(filters ?? localFilters);
        onSearch?.();
    };

    // Render filter field based on type
    const renderFilterField = (filterType: BudgetFilterType) => {
        const config = FILTER_CONFIGS[filterType];
        if (!config) return null;

        return <FilterRenderer
            config={config}
            filterType={filterType}
            filterValue={localFilters[filterType]}
            filterOptions={filterOptions[config.optionsKey] || []}
            onFilterChange={handleFilterChange}
        />;
    };

    return (
        <div className={`${className}`}>
            {/* Toggle Button */}
            {showToggleButton && onToggleVisibility && (
                <div className="mb-4 flex justify-end">
                    <Button
                        variant="outline"
                        onClick={onToggleVisibility}
                    >
                        <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                        Filters
                    </Button>
                </div>
            )}

            {/* Collapsible Filter Card */}
            {isVisible && (
                <Card className="flex flex-col gap-6 rounded-xl border py-6 shadow-sm mb-3">
                    <CardHeader className="@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 p-0 px-6">
                        <CardTitle className="leading-none font-semibold">Filter</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 px-6 space-y-4">
                        {/* Filter Grid */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
                            {enabledFilters.map(filterType => (
                                <div key={filterType}>
                                    {renderFilterField(filterType)}
                                </div>
                            ))}

                        </div>

                        <div className="border-t border-gray-200"></div>

                        {/* Action Buttons */}
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={clearFilters}
                            >
                                Clear
                            </Button>
                            <Button onClick={() => applyFilter()}>Apply Filters</Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}