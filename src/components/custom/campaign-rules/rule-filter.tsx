"use client";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { SlidersHorizontalIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { FilterConfig, FilterOption, FilterRenderer } from "./filter-selector";

// Filter types
export interface OptimizerFilters {
    ruleName: string;
    campaignName: string;
    adsetName: string;
    targetName: string;
    target: string[];
    targetSingle?: string;
    status: string[];
    createdBy: string[];
    updatedBy: string[];
    game: string[];
    campaign: string[];
    platform: string[];
    countryCode: string[];
    actionType: string[];
    dateRange: DateRange;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export type OptimizerFilterType =
    | 'ruleName'
    | 'campaignName'
    | 'adsetName'
    | 'targetName'
    | 'platform'
    | 'countryCode'
    | 'target'
    | 'targetSingle'
    | 'status'
    | 'createdBy'
    | 'updatedBy'
    | 'game'
    | 'campaign'
    | 'actionType'
    | 'dateRange'
    | 'sortBy'
    | 'sortOrder'
    ;

export interface OptimizerFilterOptions {
    emptyOptions?: FilterOption[];
    createdByOptions?: FilterOption[];
    updatedByOptions?: FilterOption[];
    gameOptions?: FilterOption[];
    campaignOptions?: FilterOption[];
    targetOptions?: FilterOption[];
    targetSingleOptions?: FilterOption[];
    statusOptions?: FilterOption[];
    platformOptions?: FilterOption[];
    countryCodeOptions?: FilterOption[];
    actionTypeOptions?: FilterOption[];
    sortByOptions?: FilterOption[];
    sortOrderOptions?: FilterOption[];
    [key: string]: FilterOption[] | undefined;
}

// Filter configuration
const FILTER_CONFIGS: Record<OptimizerFilterType, FilterConfig> = {
    ruleName: {
        label: 'Rule Name/ID',
        placeholder: 'Search by rule name...',
        optionsKey: 'emptyOptions',
        type: 'input'
    },
    campaignName: {
        label: 'Campaign Name/ID',
        placeholder: 'Search by campaign name...',
        optionsKey: 'emptyOptions', // Not used for input type
        type: 'input'
    },
    adsetName: {
        label: 'Adset Name/ID',
        placeholder: 'Search by adset name...',
        optionsKey: 'emptyOptions', // Not used for input type
        type: 'input'
    },
    targetName: {
        label: 'Target ID',
        placeholder: 'Search by target ID...',
        optionsKey: 'emptyOptions', // Not used for input type
        type: 'input'
    },
    targetSingle: {
        label: 'Target',
        placeholder: 'Select targets',
        optionsKey: 'targetSingleOptions',
        type: 'select'
    },
    target: {
        label: 'Target',
        placeholder: 'Select targets',
        optionsKey: 'targetOptions',
        type: 'multiselect'
    },
    status: {
        label: 'Status',
        placeholder: 'Select status',
        optionsKey: 'statusOptions',
        type: 'multiselect'
    },
    createdBy: {
        label: 'Creator',
        placeholder: 'Select creators',
        optionsKey: 'createdByOptions',
        type: 'multiselect'
    },
    updatedBy: {
        label: 'Updated By',
        placeholder: 'Select updaters',
        optionsKey: 'updatedByOptions',
        type: 'multiselect'
    },
    game: {
        label: 'Game',
        placeholder: 'Select games',
        optionsKey: 'gameOptions',
        type: 'multiselect'
    },
    campaign: {
        label: 'Campaign',
        placeholder: 'Select campaigns',
        optionsKey: 'campaignOptions',
        type: 'multiselect'
    },
    platform: {
        label: 'Platform',
        placeholder: 'Select platforms',
        optionsKey: 'platformOptions',
        type: 'select'
    },
    countryCode: {
        label: 'Country Code',
        placeholder: 'Select country codes',
        optionsKey: 'countryCodeOptions',
        type: 'multiselect'
    },
    actionType: {
        label: 'Action Type',
        placeholder: 'Select action types',
        optionsKey: 'actionTypeOptions',
        type: 'multiselect'
    },
    dateRange: {
        label: 'Date Range',
        placeholder: 'Select date range',
        optionsKey: 'emptyOptions', // Not used for daterange type
        type: 'daterange'
    },
    sortBy: {
        label: 'Sort By',
        placeholder: 'Select sorting option',
        optionsKey: 'sortByOptions',
        type: 'select'
    },
    sortOrder: {
        label: 'Sort Order',
        placeholder: 'Select order',
        optionsKey: 'sortOrderOptions',
        type: 'select'
    }
};

// Helper function to normalize filter options for MultiSelect component

export interface OptimizerFilterProps {
    // Filter values
    filters: OptimizerFilters;
    onFiltersChange: (filters: OptimizerFilters) => void;

    // Enabled filter types
    enabledFilters: OptimizerFilterType[];

    // Data for populating dropdowns
    filterOptions: OptimizerFilterOptions;

    // Custom actions
    onSearch?: () => void;
    onClear?: () => void;

    // Styling
    className?: string;

    // UI customization
    isVisible?: boolean;
    onToggleVisibility?: () => void;
    showToggleButton?: boolean;

    // Debounce settings
    searchDebounceMs?: number;
}

// Default filter values
export const createDefaultFilters = (overrides?: Partial<OptimizerFilters>): OptimizerFilters => ({
    ruleName: '',
    campaignName: '',
    adsetName: '',
    targetName: '',
    target: [],
    status: [],
    createdBy: [],
    updatedBy: [],
    game: [],
    campaign: [],
    platform: [],
    countryCode: [],
    actionType: [],
    dateRange: { from: undefined, to: undefined },
    sortBy: undefined,
    sortOrder: undefined,
    ...overrides
});

export function OptimizerFilter({
    filters,
    onFiltersChange,
    enabledFilters,
    filterOptions,
    isVisible = true,
    onToggleVisibility,
    showToggleButton = false,
    searchDebounceMs = 300,
    onSearch,
    onClear,
    className = "",
}: OptimizerFilterProps) {
    // Local state for immediate UI updates (especially for search input)
    const [localFilters, setLocalFilters] = useState<OptimizerFilters>(filters);

    // Update local state when props change
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    // Debounced search effect for rule name
    useEffect(() => {
        if (localFilters.ruleName !== filters.ruleName) {
            const timeoutId = setTimeout(() => {
                onFiltersChange(localFilters);
            }, searchDebounceMs);
            return () => clearTimeout(timeoutId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [localFilters.ruleName, filters.ruleName, onFiltersChange, searchDebounceMs]);

    // Handle filter changes
    const handleFilterChange = (filterType: string, value: string | string[] | DateRange) => {
        const newFilters = {
            ...localFilters,
            [filterType]: value
        };
        setLocalFilters(newFilters);

        // For non-search filters, update immediately
        const config = FILTER_CONFIGS[filterType as OptimizerFilterType];
        if (config && config.type !== 'input') {
            onFiltersChange(newFilters);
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
    const applyFilter = () => {
        onFiltersChange(localFilters);
        onSearch?.();
    };

    const renderFilterField = (filterType: OptimizerFilterType) => {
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
                <Card className="flex flex-col gap-6 rounded-xl border py-6 shadow-sm mb-6">
                    <CardHeader className="@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 p-0 px-6">
                        <CardTitle className="leading-none font-semibold">Filter Rules</CardTitle>
                    </CardHeader>
                    <CardContent className="px-6 space-y-4">
                        {/* Filter Grid */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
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
                            <Button
                                onClick={applyFilter}
                            >
                                Apply Filters
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}