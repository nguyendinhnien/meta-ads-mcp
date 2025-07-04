"use client";

import { MultiSelect } from "@/components/custom/multi-select";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SlidersHorizontalIcon } from "lucide-react";
import { useEffect, useState } from "react";

// Filter types
export interface RuleFilters {
    ruleName: string;
    target: string[];
    status: string[];
    createdBy: string[];
    updatedBy: string[];
    game: string[];
    campaign: string[];
}

export type FilterType =
    | 'ruleName'
    | 'target'
    | 'status'
    | 'createdBy'
    | 'updatedBy'
    | 'game'
    | 'campaign';

export type FilterOption = string | {
    value: string;
    label: string;
    icon?: React.ComponentType<{ className?: string }>
};

export interface FilterOptions {
    createdByOptions?: FilterOption[];
    updatedByOptions?: FilterOption[];
    gameOptions?: FilterOption[];
    campaignOptions?: FilterOption[];
    targetOptions?: FilterOption[];
    statusOptions?: FilterOption[];
}

// Filter configuration for MultiSelect filters
interface FilterConfig {
    label: string;
    placeholder: string;
    optionsKey: keyof FilterOptions;
}

const FILTER_CONFIGS: Record<Exclude<FilterType, 'ruleName'>, FilterConfig> = {
    target: {
        label: 'Target',
        placeholder: 'Select targets',
        optionsKey: 'targetOptions'
    },
    status: {
        label: 'Status',
        placeholder: 'Select status',
        optionsKey: 'statusOptions'
    },
    createdBy: {
        label: 'Creator',
        placeholder: 'Select creators',
        optionsKey: 'createdByOptions'
    },
    updatedBy: {
        label: 'Updated By',
        placeholder: 'Select updaters',
        optionsKey: 'updatedByOptions'
    },
    game: {
        label: 'Game',
        placeholder: 'Select games',
        optionsKey: 'gameOptions'
    },
    campaign: {
        label: 'Campaign',
        placeholder: 'Select campaigns',
        optionsKey: 'campaignOptions'
    }
};

// Helper function to normalize filter options for MultiSelect component
const normalizeOptions = (options: FilterOption[]) => {
    return options.map(option => {
        if (typeof option === 'string') {
            return { label: option, value: option };
        }
        return option;
    });
};

// Reusable Input Filter Component for ruleName
const InputFilter = ({ filterType, filterLabel, placeholder, value, onChange }: {
    filterType: string;
    filterLabel: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
}) => (
    <div key={filterType}>
        <label className="text-sm leading-none font-medium">
            {filterLabel}
        </label>
        <Input
            id={`filter_${filterType}`}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="mt-1"
        />
    </div>
);

// Reusable MultiSelect Filter Component
const MultiSelectFilter = ({
    filterType,
    filterLabel,
    filterOption,
    defaultValue,
    placeholder,
    onChange,
}: {
    filterType: Exclude<FilterType, 'ruleName'>;
    filterLabel: string;
    filterOption: FilterOption[];
    defaultValue?: string[];
    placeholder: string;
    onChange: (value: string[]) => void;
}) => (
    <div key={filterType}>
        <label className="text-sm leading-none font-medium">{filterLabel}</label>
        <div className="mt-1">
            <MultiSelect
                options={normalizeOptions(filterOption || [])}
                onValueChange={(e) => onChange(e)}
                defaultValue={defaultValue}
                placeholder={placeholder}
            />
        </div>
    </div>
);

export interface RuleFilterProps {
    // Filter values
    filters: RuleFilters;
    onFiltersChange: (filters: RuleFilters) => void;

    // Enabled filter types
    enabledFilters: FilterType[];

    // Data for populating dropdowns
    filterOptions: FilterOptions;

    // UI customization
    isVisible?: boolean;
    onToggleVisibility?: () => void;
    showToggleButton?: boolean;

    // Debounce settings
    searchDebounceMs?: number;
}

// Default filter values
export const createDefaultFilters = (): RuleFilters => ({
    ruleName: '',
    target: [],
    status: [],
    createdBy: [],
    updatedBy: [],
    game: [],
    campaign: []
});

export function RuleFilter({
    filters,
    onFiltersChange,
    enabledFilters,
    filterOptions,
    isVisible = true,
    onToggleVisibility,
    showToggleButton = false,
    searchDebounceMs = 300
}: RuleFilterProps) {
    // Local state for immediate UI updates (especially for search input)
    const [localFilters, setLocalFilters] = useState<RuleFilters>(filters);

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
    const handleFilterChange = (filterType: keyof RuleFilters, value: string | string[]) => {
        const newFilters = {
            ...localFilters,
            [filterType]: value
        };
        setLocalFilters(newFilters);

        // For non-search filters, update immediately
        if (filterType !== 'ruleName') {
            onFiltersChange(newFilters);
        }
    };

    // Clear all filters
    const clearFilters = () => {
        const clearedFilters = createDefaultFilters();
        setLocalFilters(clearedFilters);
        onFiltersChange(clearedFilters);
    };

    // Check if any filters are active
    const hasActiveFilters = () => {
        return localFilters.ruleName.length > 0 ||
            Object.entries(localFilters)
                .filter(([key]) => key !== 'ruleName')
                .some(([, value]) => Array.isArray(value) && value.length > 0);
    };

    // Simplified render filter field function
    const renderFilterField = (filterType: FilterType) => {
        if (filterType === 'ruleName') {
            return <InputFilter filterType={filterType}
                filterLabel="Rule Name"
                placeholder="Search by rule name..."
                value={localFilters.ruleName}
                onChange={(value) => handleFilterChange('ruleName', value)}
            />;
        }

        const config = FILTER_CONFIGS[filterType as Exclude<FilterType, 'ruleName'>];
        if (!config) {
            return null;
        }

        return (
            <MultiSelectFilter
                filterType={filterType as Exclude<FilterType, 'ruleName'>}
                filterLabel={config.label}
                filterOption={filterOptions[config.optionsKey] || []}
                defaultValue={localFilters[filterType] as string[]}
                placeholder={config.placeholder}
                onChange={(value) => handleFilterChange(filterType, value)}
            />
        );
    };

    return (
        <div>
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
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                                disabled={!hasActiveFilters()}
                            >
                                Clear
                            </Button>
                            <Button
                                onClick={() => onFiltersChange(localFilters)}
                                disabled={!hasActiveFilters()}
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
