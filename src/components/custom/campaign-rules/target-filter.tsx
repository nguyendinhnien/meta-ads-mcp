"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { FilterOption, MultipleItemSelector, SingleItemSelector, TextFillSelector } from "./filter-selector";

// Filter types
export interface TargetFilters {
    ruleName: string;
    campaignName: string;
    adsetName: string;
    target: string[];
    status: string[];
    createdBy: string[];
    updatedBy: string[];
    game: string[];
    campaign: string[];
    platform: string[];
    countryCode: string[];
    isActive: boolean | null;
    hasCbo: boolean | null;
}

export type TargetFilterType =
    | 'ruleName'
    | 'campaignName'
    | 'adsetName'
    | 'platform'
    | 'countryCode'
    | 'status'
    | 'isActive'
    | 'hasCbo'
    | 'createdBy'
    | 'updatedBy'
    | 'game'
    | 'campaign';


export interface FilterOptions {
    createdByOptions?: FilterOption[];
    updatedByOptions?: FilterOption[];
    gameOptions?: FilterOption[];
    campaignOptions?: FilterOption[];
    targetOptions?: FilterOption[];
    statusOptions?: FilterOption[];
    platformOptions?: FilterOption[];
    countryCodeOptions?: FilterOption[];
    isActiveOptions?: FilterOption[];
    hasCboOptions?: FilterOption[];
}

// Filter configuration for different filter types
interface FilterConfig {
    label: string;
    placeholder: string;
    optionsKey: keyof FilterOptions;
    type: 'input' | 'multiselect' | 'select';
}

const FILTER_CONFIGS: Record<TargetFilterType, FilterConfig> = {
    ruleName: {
        label: 'Rule Name/ID',
        placeholder: 'Search by rule name...',
        optionsKey: 'targetOptions', // Not used for input type
        type: 'input'
    },
    campaignName: {
        label: 'Campaign Name/ID',
        placeholder: 'Search by campaign name...',
        optionsKey: 'targetOptions', // Not used for input type
        type: 'input'
    },
    adsetName: {
        label: 'Adset Name/ID',
        placeholder: 'Search by adset name...',
        optionsKey: 'targetOptions', // Not used for input type
        type: 'input'
    },
    status: {
        label: 'Status',
        placeholder: 'Select status',
        optionsKey: 'statusOptions',
        type: 'select'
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
        placeholder: 'Select platform',
        optionsKey: 'platformOptions',
        type: 'select'
    },
    countryCode: {
        label: 'Country Code',
        placeholder: 'Select country codes',
        optionsKey: 'countryCodeOptions',
        type: 'multiselect'
    },
    isActive: {
        label: 'Is Active',
        placeholder: 'Select active status',
        optionsKey: 'isActiveOptions',
        type: 'select'
    },
    hasCbo: {
        label: 'Has CBO',
        placeholder: 'Select CBO status',
        optionsKey: 'hasCboOptions',
        type: 'select'
    }
};

export interface TargetFilterProps {
    // Filter values
    filters: TargetFilters;
    onFiltersChange: (filters: TargetFilters) => void;

    // Enabled filter types
    enabledFilters: TargetFilterType[];

    // Data for populating dropdowns
    filterOptions: FilterOptions;

    // Debounce settings
    searchDebounceMs?: number;

    // Custom actions
    onSearch?: () => void;
    onClear?: () => void;

    // Styling
    className?: string;
    width?: string;
}

// Default filter values
export const createDefaultFilters = (overrides?: Partial<TargetFilters>): TargetFilters => ({
    ruleName: '',
    campaignName: '',
    adsetName: '',
    target: [],
    status: [],
    createdBy: [],
    updatedBy: [],
    game: [],
    campaign: [],
    platform: [],
    countryCode: [],
    isActive: null,
    hasCbo: null,
    ...overrides
});

export function TargetFilter({
    filters,
    onFiltersChange,
    enabledFilters,
    filterOptions,
    searchDebounceMs = 300,
    onSearch,
    onClear,
    className = "",
}: TargetFilterProps) {
    // Local state for immediate UI updates
    const [localFilters, setLocalFilters] = useState<TargetFilters>(filters);

    // Update local state when props change
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    // Debounced search effect for input fields
    useEffect(() => {
        const inputFields = ['ruleName', 'campaignName', 'adsetName'];
        const hasInputChanges = inputFields.some(field =>
            localFilters[field as keyof TargetFilters] !== filters[field as keyof TargetFilters]
        );

        if (hasInputChanges) {
            const timeoutId = setTimeout(() => {
                onFiltersChange(localFilters);
            }, searchDebounceMs);
            return () => clearTimeout(timeoutId);
        }
    }, [localFilters, filters, onFiltersChange, searchDebounceMs]);

    // Handle filter changes
    const handleFilterChange = (filterType: keyof TargetFilters, value: any | any[]) => {
        console.log(`Filter changed: ${filterType} =`, value);
        const newFilters = {
            ...localFilters,
            [filterType]: value
        };
        setLocalFilters(newFilters);

        console.log("Updated local filters:", newFilters);

        // For select and multiselect filters, update immediately
        const config = FILTER_CONFIGS[filterType as TargetFilterType];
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

    // Render filter field based on type
    const renderFilterField = (filterType: TargetFilterType) => {
        const config = FILTER_CONFIGS[filterType];
        if (!config) return null;

        switch (config.type) {
            case 'input':
                return (
                    <TextFillSelector
                        filterType={filterType}
                        filterLabel={config.label}
                        placeholder={config.placeholder}
                        value={localFilters[filterType] as string}
                        onChange={(value) => handleFilterChange(filterType, value)}
                    />
                );
            case 'multiselect':
                const availableOptions = filterOptions[config.optionsKey] || [];
                return (
                    <MultipleItemSelector
                        filterType={filterType}
                        filterLabel={config.label}
                        placeholder={config.placeholder}
                        value={localFilters[filterType] as string[]}
                        onChange={(value) => handleFilterChange(filterType, value)}
                        options={availableOptions}
                    />
                );
            case 'select':
                return (
                    <SingleItemSelector
                        filterType={filterType}
                        filterLabel={config.label}
                        placeholder={config.placeholder}
                        value={Array.isArray(localFilters[filterType])
                            ? (localFilters[filterType])[0]
                            : localFilters[filterType]}
                        options={filterOptions[config.optionsKey] || []}
                        onChange={(value) => handleFilterChange(filterType, value)}
                    />
                );
            default:
                return null;
        }
    };

    return (
        <div className={`border-r px-8 py-6 space-y-6 overflow-y-auto bg-card ${className}`}>
            {/* Filter Fields */}
            {enabledFilters.map(filterType => (
                <div key={filterType}>
                    {renderFilterField(filterType)}
                </div>
            ))}

            {/* Action Buttons */}
            <div className="space-y-4">
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        onClick={clearFilters}
                    >
                        Clear
                    </Button>
                    <Button onClick={applyFilter}>Search</Button>
                </div>
            </div>
        </div>
    );
}