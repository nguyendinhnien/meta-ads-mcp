"use client";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react';
import DatePickerWithRange from "../date-picker-with-range";

export type FilterOption = {
    value: any;
    label: string;
    icon?: React.ComponentType<{ className?: string }>
};

export interface FilterConfig {
    type: 'input' | 'multiselect' | 'select' | 'daterange' | 'multi-input';
    label: string;
    placeholder: string;
    optionsKey: string;
}

interface FilterOptions {
    [key: string]: FilterOption[];
}

// Text Fill Selector Component
export const TextFillSelector = ({ filterType, filterLabel, placeholder, value, onChange }: {
    filterType: string;
    filterLabel: string;
    placeholder?: string;
    value?: string;
    onChange: (value: string) => void;
}) => (
    <div className="w-full">
        <Label htmlFor={`filter-${filterType}`} className="block text-sm font-medium text-foreground mb-1">
            {filterLabel}
        </Label>
        <Input
            id={`filter-${filterType}`}
            type="text"
            placeholder={placeholder}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => onChange(e.target.value.trim())}
            className="w-full min-h-[42px] px-3 py-2 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground"
        />
    </div>
);

// Single Item Selector Component
export const SingleItemSelector = ({ filterType, filterLabel, placeholder, value, onChange, options = [] }: {
    filterType: string;
    filterLabel: string;
    placeholder?: string;
    value?: any;
    onChange: (value: any) => void;
    options: FilterOption[];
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
        <div className="w-full">
            <Label className="block text-sm font-medium text-foreground mb-1">
                {filterLabel}
            </Label>
            <Popover open={open} onOpenChange={setOpen} modal={true}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="w-full px-3 py-2 border border-border rounded-md cursor-pointer flex items-center justify-between hover:border-border/80 min-w-0 bg-background"
                        aria-label={selectedOption ? `Selected: ${selectedOption.label}` : placeholder}
                    >
                        <span className={`truncate ${selectedOption ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {selectedOption ? selectedOption.label : placeholder}
                        </span>
                        <ChevronDownIcon className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
                    </button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0 bg-popover border-border" align="start">
                    <div className="p-3 border-b border-border">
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
                                    {value === option.value && (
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
        </div>
    );
};

// Multiple Item Selector Component
export const MultipleItemSelector = ({ filterType, filterLabel, placeholder, value = [], onChange, options = [] }: {
    filterType: string;
    filterLabel: string;
    placeholder?: string;
    value?: any[];
    onChange: (value: any[]) => void;
    options: FilterOption[];
}) => {
    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const filteredOptions = options.filter(option =>
        option.label.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const selectedOptions = options.filter(option => value.includes(option.value));

    const toggleOption = (optionValue: any) => {
        const newValue = value.includes(optionValue)
            ? value.filter(v => v !== optionValue)
            : [...value, optionValue];
        onChange(newValue);
    };

    const removeOption = (optionValue: any) => {
        onChange(value.filter(v => v !== optionValue));
    };

    return (
        <div className="w-full">
            <Label className="block text-sm font-medium text-foreground mb-1">
                {filterLabel}
            </Label>
            <Popover open={open} onOpenChange={setOpen} modal={true}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="w-full min-h-[42px] px-3 py-2 border border-border rounded-md bg-background cursor-pointer hover:border-border/80 min-w-0"
                        aria-label={selectedOptions.length > 0 ? `Selected: ${selectedOptions.map(opt => opt.label).join(', ')}` : placeholder}
                    >
                        {selectedOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-1 overflow-hidden">
                                {selectedOptions.map((option) => (
                                    <span
                                        key={option.value}
                                        className="inline-flex items-center px-2 py-1 bg-primary/10 text-primary text-sm rounded-md flex-shrink-0"
                                    >
                                        <span className="truncate max-w-[100px]">{option.label}</span>
                                        <XIcon
                                            className="w-3 h-3 ml-1 cursor-pointer hover:text-primary/80 flex-shrink-0"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeOption(option.value);
                                            }}
                                        />
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground truncate">{placeholder}</span>
                                <ChevronDownIcon className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
                            </div>
                        )}
                    </button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0 bg-popover border-border" align="start">
                    <div className="p-3 border-b border-border">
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
                    <div className="max-h-60 overflow-y-auto">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option) => (
                                <div
                                    key={option.value}
                                    className="px-3 py-2 hover:bg-accent hover:text-accent-foreground cursor-pointer flex items-center justify-between"
                                    onClick={() => toggleOption(option.value)}
                                >
                                    <span className="text-foreground truncate">{option.label}</span>
                                    {value.includes(option.value) && (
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
        </div>
    );
};

export const MultipleStringInput = ({ 
    filterLabel, 
    placeholder = "Type and press Enter to add items...", 
    value = [], 
    onChange
}: {
    filterLabel: string;
    placeholder?: string;
    value?: string[];
    onChange: (value: string[]) => void;
}) => {
    const [open, setOpen] = useState(false);
    const [inputValue, setInputValue] = useState('');

    const addItem = () => {
        const trimmedValue = inputValue.trim();
        if (trimmedValue && !value.includes(trimmedValue)) {
            onChange([...value, trimmedValue]);
        }
        setInputValue('');
    };

    const removeItem = (itemToRemove: string) => {
        onChange(value.filter(item => item !== itemToRemove));
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addItem();
        }
    };

    const handleClose = () => {
        if (inputValue.trim()) {
            addItem();
        }
        setOpen(false);
    };

    return (
        <div className="w-full">
            <Label className="block text-sm font-medium text-foreground mb-1">
                {filterLabel}
            </Label>
            <Popover open={open} onOpenChange={(isOpen) => {
                if (!isOpen) {
                    handleClose();
                } else {
                    setOpen(isOpen);
                }
            }} modal={true}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        className="w-full min-h-[42px] px-3 py-2 border border-border rounded-md bg-background cursor-pointer hover:border-border/80 min-w-0"
                        aria-label={value.length > 0 ? `Selected items: ${value.join(', ')}` : placeholder}
                    >
                        {value.length > 0 ? (
                            <div className="flex flex-wrap gap-1 overflow-hidden">
                                {value.map((item, index) => (
                                    <span
                                        key={`${item}-${index}`}
                                        className="inline-flex items-center px-2 py-1 bg-primary/10 text-primary text-sm rounded-md flex-shrink-0"
                                    >
                                        <span className="truncate max-w-[100px]">{item}</span>
                                        <XIcon
                                            className="w-3 h-3 ml-1 cursor-pointer hover:text-primary/80 flex-shrink-0"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeItem(item);
                                            }}
                                        />
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground truncate">{placeholder}</span>
                                <ChevronDownIcon className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
                            </div>
                        )}
                    </button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0 bg-popover border-border" align="start">
                    <div className="p-3 border-b border-border">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Type item and press Enter to add..."
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-ring"
                                autoFocus
                            />
                        </div>
                        <div className="flex items-center justify-between mt-2">
                            <div className="text-xs text-muted-foreground">
                                Press Enter to add item
                            </div>
                            <button
                                type="button"
                                onClick={addItem}
                                disabled={!inputValue.trim()}
                                className="inline-flex items-center px-2 py-1 text-xs bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <CheckIcon className="w-3 h-3 mr-1" />
                                Add
                            </button>
                        </div>
                    </div>
                    
                    {/* Show current items */}
                    {value.length > 0 && (
                        <div className="max-h-60 overflow-y-auto">
                            <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border">
                                Current Items ({value.length})
                            </div>
                            {value.map((item, index) => (
                                <div
                                    key={`current-${item}-${index}`}
                                    className="px-3 py-2 hover:bg-accent hover:text-accent-foreground cursor-pointer flex items-center justify-between group"
                                    onClick={() => removeItem(item)}
                                >
                                    <span className="text-foreground truncate">{item}</span>
                                    <XIcon className="w-4 h-4 text-muted-foreground group-hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {value.length === 0 && (
                        <div className="px-3 py-6 text-center text-muted-foreground">
                            No items added yet. Type above and press Enter to add items.
                        </div>
                    )}
                </PopoverContent>
            </Popover>
        </div>
    );
};

export const normalizeOptions = (options: string[] | FilterOption[]): FilterOption[] => {
    return options.map(option => {
        if (typeof option === 'string') {
            return { label: option, value: option };
        }
        return option;
    });
};

interface FilterRendererProps {
    config: FilterConfig;
    filterType: string;
    filterValue: any;
    filterOptions: FilterOption[];
    onFilterChange: (filterType: string, value: any) => void;
}

export const FilterRenderer: React.FC<FilterRendererProps> = ({
    config,
    filterType,
    filterValue,
    filterOptions,
    onFilterChange,
}) => {
    switch (config.type) {
        case 'input':
            return (
                <TextFillSelector
                    filterType={filterType}
                    filterLabel={config.label}
                    placeholder={config.placeholder}
                    value={filterValue as string}
                    onChange={(value) => onFilterChange(filterType, value)}
                />
            );
        case 'multi-input':
            return (
                <MultipleStringInput
                    filterLabel={config.label}
                    placeholder={config.placeholder}
                    value={filterValue as string[]}
                    onChange={(value) => onFilterChange(filterType, value)}
                />
            );

        case 'multiselect':
            return (
                <MultipleItemSelector
                    filterType={filterType}
                    filterLabel={config.label}
                    placeholder={config.placeholder}
                    value={filterValue as string[]}
                    onChange={(value) => onFilterChange(filterType, value)}
                    options={filterOptions}
                />
            );

        case 'select':
            return (
                <SingleItemSelector
                    filterType={filterType}
                    filterLabel={config.label}
                    placeholder={config.placeholder}
                    value={Array.isArray(filterValue)
                        ? (filterValue as any[])[0]
                        : filterValue}
                    options={filterOptions}
                    onChange={(value) => onFilterChange(filterType, value)}
                />
            );

        case 'daterange':
            return (
                <div className="w-full">
                    <label className="block text-sm font-medium text-foreground mb-1">
                        {config.label}
                    </label>
                    <DatePickerWithRange
                        className="w-full"
                        dateDefault={filterValue}
                        handleDate={(date) => onFilterChange(filterType, date || { from: undefined, to: undefined })}
                    />
                </div>
            );

        default:
            return null;
    }
};