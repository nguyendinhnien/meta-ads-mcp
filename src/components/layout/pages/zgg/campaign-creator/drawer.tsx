import React, { useMemo } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCountryOptions, getLanguageOptions } from "@/lib/gg-constants";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useKeys } from "@/providers/keys-provider";

// Fallback options in case localStorage data is not available
const FALLBACK_COUNTRY_OPTIONS: MultiSelectOption[] = [
    { label: "United States", value: "US" },
    { label: "Canada", value: "CA" },
    { label: "United Kingdom", value: "GB" },
    { label: "Germany", value: "DE" },
    { label: "France", value: "FR" },
    { label: "Spain", value: "ES" },
    { label: "Italy", value: "IT" },
    { label: "Netherlands", value: "NL" },
    { label: "Belgium", value: "BE" },
    { label: "Sweden", value: "SE" },
    { label: "Norway", value: "NO" },
    { label: "Denmark", value: "DK" },
    { label: "Finland", value: "FI" },
    { label: "Australia", value: "AU" },
    { label: "Japan", value: "JP" },
    { label: "South Korea", value: "KR" },
    { label: "India", value: "IN" },
];

const FALLBACK_LANGUAGE_OPTIONS: MultiSelectOption[] = [
    { label: "English", value: "1000" },
    { label: "Vietnamese", value: "1014" },
    { label: "Spanish", value: "1003" },
];

export interface CountryLanguageDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    countryPositives: { label: string, value: string }[];
    countryNegatives: { label: string, value: string }[];
    languagePositives: { label: string, value: string }[];
    languageNegatives: { label: string, value: string }[];
    onChangeCountryPositives: (selected: { label: string, value: string }[]) => void;
    onChangeCountryNegatives: (selected: { label: string, value: string }[]) => void;
    onChangeLanguagePositives: (selected: { label: string, value: string }[]) => void;
    onChangeLanguageNegatives: (selected: { label: string, value: string }[]) => void;
    onSubmitCriteria: (criteria: {
        countryPositives: { label: string, value: string }[];
        countryNegatives: { label: string, value: string }[];
        languagePositives: { label: string, value: string }[];
        languageNegatives: { label: string, value: string }[];
    }) => void;
    mode: 'add' | 'edit';
}

export const CountryLanguageDrawer: React.FC<CountryLanguageDrawerProps> = ({
    open,
    onOpenChange,
    countryPositives,
    countryNegatives,
    languagePositives,
    languageNegatives,
    onChangeCountryPositives,
    onChangeCountryNegatives,
    onChangeLanguagePositives,
    onChangeLanguageNegatives,
    onSubmitCriteria,
    mode,
}) => {
    // State for validation error
    const [validationError, setValidationError] = React.useState<string>("");

    // State for dynamic options from centralized constants
    const [countryOptions, setCountryOptions] = React.useState<MultiSelectOption[]>(FALLBACK_COUNTRY_OPTIONS);
    const [languageOptions, setLanguageOptions] = React.useState<MultiSelectOption[]>(FALLBACK_LANGUAGE_OPTIONS);

    // State for tooltip visibility
    const [tooltipStates, setTooltipStates] = React.useState<{
        countryPositives: boolean;
        countryNegatives: boolean;
        languagePositives: boolean;
    }>({
        countryPositives: false,
        countryNegatives: false,
        languagePositives: false,
    });

    const { keys } = useKeys();
    const workspace = keys.workspace;
    const workspaceCountries = workspace?.manageCountries;
    const userInfo = keys.userInfo;
    const userManageGames = userInfo?.permission?.admin ? workspace?.manageGames : userInfo?.manageGames ?? [];

    // Load options from centralized constants
    React.useEffect(() => {
        const loadOptions = () => {
            try {
                const countries = getCountryOptions();
                const languages = getLanguageOptions();
                if (countries.length > 0) {
                    const filteredCountries = countries.filter(
                        (country: any) =>
                            workspaceCountries?.includes(country.countryCode)
                    );
                    const filteredCountriesOptions = filteredCountries.map(country => ({
                        label: country.countryCode + " - " + country.label,
                        value: country.value,
                        countryCode: country.countryCode,
                    }));
                    filteredCountriesOptions.sort((a, b) => a.label.localeCompare(b.label));
                    setCountryOptions(filteredCountriesOptions);
                }

                if (languages.length > 0) {
                    const languagesOptions = languages.map(language => ({
                        label: language.languageCode + " - " + language.label,
                        value: language.value,
                        languageCode: language.languageCode,
                    }));
                    languagesOptions.sort((a, b) => a.label.localeCompare(b.label));
                    setLanguageOptions(languagesOptions);
                }
            } catch (error) {
                console.error('Failed to load options from constants:', error);
            }
        };

        loadOptions();
    }, []);

    // Local state for selections
    const [localCountryPositives, setLocalCountryPositives] = React.useState<{ label: string, value: string }[]>(countryPositives);
    const [localCountryNegatives, setLocalCountryNegatives] = React.useState<{ label: string, value: string }[]>(countryNegatives);
    const [localLanguagePositives, setLocalLanguagePositives] = React.useState<{ label: string, value: string }[]>(languagePositives);
    const [localLanguageNegatives, setLocalLanguageNegatives] = React.useState<{ label: string, value: string }[]>(languageNegatives);

    // Memoized sorted options for better performance
    const sortedCountryOptionsForPositives = useMemo(() => {
        return [...countryOptions].sort((a, b) => {
            const aSelected = localCountryPositives.some(item => item.value === a.value);
            const bSelected = localCountryPositives.some(item => item.value === b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [countryOptions, localCountryPositives]);

    const sortedCountryOptionsForNegatives = useMemo(() => {
        return [...countryOptions].sort((a, b) => {
            const aSelected = localCountryNegatives.some(item => item.value === a.value);
            const bSelected = localCountryNegatives.some(item => item.value === b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [countryOptions, localCountryNegatives]);

    const sortedLanguageOptions = useMemo(() => {
        return [...languageOptions].sort((a, b) => {
            const aSelected = localLanguagePositives.some(item => item.value === a.value);
            const bSelected = localLanguagePositives.some(item => item.value === b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [languageOptions, localLanguagePositives]);

    React.useEffect(() => {
        setLocalCountryPositives(countryPositives);
        setLocalCountryNegatives(countryNegatives);
        setLocalLanguagePositives(languagePositives);
        setLocalLanguageNegatives(languageNegatives);
    }, [countryPositives, countryNegatives, languagePositives, languageNegatives, open]);

    // Reset tooltip states when drawer closes
    React.useEffect(() => {
        if (!open) {
            setTooltipStates({
                countryPositives: false,
                countryNegatives: false,
                languagePositives: false,
            });
        }
    }, [open]);

    // Handle click outside to close tooltips
    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Element;
            // Check if click is outside any tooltip content
            const isClickInsideTooltip = target.closest('[data-radix-tooltip-content]');
            if (!isClickInsideTooltip) {
                setTooltipStates({
                    countryPositives: false,
                    countryNegatives: false,
                    languagePositives: false,
                });
            }
        };

        if (open) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [open]);

    // Handle country positives change with mutual exclusion logic
    const handleCountryPositivesChange = (selected: string[]) => {
        console.log("selected", selected);
        const selectedObjects = selected.map(val => {
            const option = countryOptions.find(opt => opt.value === val);
            return option || { label: val, value: val };
        });

        // Sort selected items to show them first (maintain selection order)
        const sortedSelectedObjects = selectedObjects.sort((a, b) => {
            const aIndex = countryOptions.findIndex(opt => opt.value === a.value);
            const bIndex = countryOptions.findIndex(opt => opt.value === b.value);
            return aIndex - bIndex;
        });

        setLocalCountryPositives(sortedSelectedObjects);
        // Remove any countries from negatives that are now in positives
        const selectedValues = sortedSelectedObjects.map(item => item.value);
        const filteredNegatives = localCountryNegatives.filter(country => !selectedValues.includes(country.value));
        setLocalCountryNegatives(filteredNegatives);
        setValidationError(""); // Clear validation error when user makes changes

        setTooltipStates(prev => ({ ...prev, countryPositives: true }));
    };

    // Handle country negatives change with mutual exclusion logic
    const handleCountryNegativesChange = (selected: string[]) => {
        const selectedObjects = selected.map(val => {
            const option = countryOptions.find(opt => opt.value === val);
            return option || { label: val, value: val };
        });

        // Sort selected items to show them first (maintain selection order)
        const sortedSelectedObjects = selectedObjects.sort((a, b) => {
            const aIndex = countryOptions.findIndex(opt => opt.value === a.value);
            const bIndex = countryOptions.findIndex(opt => opt.value === b.value);
            return aIndex - bIndex;
        });

        setLocalCountryNegatives(sortedSelectedObjects);
        // Remove any countries from positives that are now in negatives
        const selectedValues = sortedSelectedObjects.map(item => item.value);
        const filteredPositives = localCountryPositives.filter(country => !selectedValues.includes(country.value));
        setLocalCountryPositives(filteredPositives);
        setValidationError(""); // Clear validation error when user makes changes

        setTooltipStates(prev => ({ ...prev, countryNegatives: true }));
    };

    // Handle language positives change
    const handleLanguagePositivesChange = (selected: string[]) => {
        const selectedObjects = selected.map(val => {
            const option = languageOptions.find(opt => opt.value === val);
            return option || { label: val, value: val };
        });

        // Sort selected items to show them first (maintain selection order)
        const sortedSelectedObjects = selectedObjects.sort((a, b) => {
            const aIndex = languageOptions.findIndex(opt => opt.value === a.value);
            const bIndex = languageOptions.findIndex(opt => opt.value === b.value);
            return aIndex - bIndex;
        });

        setLocalLanguagePositives(sortedSelectedObjects);
        setValidationError(""); // Clear validation error when user makes changes

        setTooltipStates(prev => ({ ...prev, languagePositives: true }));
    };

    // Validation function
    const validateForm = (): boolean => {
        const hasCountryPositives = localCountryPositives.length > 0;
        const hasCountryNegatives = localCountryNegatives.length > 0;
        const hasLanguages = localLanguagePositives.length > 0;

        // Country positives is required
        if (!hasCountryPositives) {
            setValidationError("At least one country must be selected in Include Countries");
            return false;
        }

        setValidationError("");
        return true;
    };

    const handleSubmit = () => {
        if (!validateForm()) {
            return;
        }

        onSubmitCriteria({
            countryPositives: localCountryPositives,
            countryNegatives: localCountryNegatives,
            languagePositives: localLanguagePositives,
            languageNegatives: localLanguageNegatives,
        });
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={(open) => {
            if (!open) {
                // Check if any tooltip is visible using state
                const isAnyTooltipOpen = Object.values(tooltipStates).some(isVisible => isVisible);

                // Only close if no tooltips are visible
                console.log(open);
                console.log('isAnyTooltipOpen', isAnyTooltipOpen);
                console.log('tooltipStates', tooltipStates);
                if (!isAnyTooltipOpen) {
                    onOpenChange(false);
                }
            }
        }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {mode === 'edit' ? 'Edit Locations & Languages' : 'Add Locations & Languages'}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                    {validationError && (
                        <Alert className="border-red-500 bg-red-50 text-red-700">
                            <AlertDescription className="text-red-700">{validationError}</AlertDescription>
                        </Alert>
                    )}
                    <div>
                        <Label>Include Countries</Label>
                        <TooltipProvider>
                            <Tooltip open={tooltipStates.countryPositives} onOpenChange={(open) => setTooltipStates(prev => ({ ...prev, countryPositives: open }))}>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={sortedCountryOptionsForPositives}
                                            values={localCountryPositives.map(item => item.value)}
                                            onChange={handleCountryPositivesChange}
                                            placeholder="Select countries to include"
                                            showAsTags={true}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localCountryPositives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Selected Countries:</div>
                                            <div className="space-y-1">
                                                {localCountryPositives
                                                    .sort((a, b) => {
                                                        const aIndex = countryOptions.findIndex(opt => opt.value === a.value);
                                                        const bIndex = countryOptions.findIndex(opt => opt.value === b.value);
                                                        return aIndex - bIndex;
                                                    })
                                                    .map((item, index) => (
                                                        <div key={index} className="text-xs">
                                                            {item.label}
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    </TooltipContent>
                                )}
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <div>
                        <Label>Exclude Countries</Label>
                        <TooltipProvider>
                            <Tooltip open={tooltipStates.countryNegatives} onOpenChange={(open) => setTooltipStates(prev => ({ ...prev, countryNegatives: open }))}>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={sortedCountryOptionsForNegatives}
                                            values={localCountryNegatives.map(item => item.value)}
                                            onChange={handleCountryNegativesChange}
                                            placeholder="Select countries to exclude"
                                            showAsTags={true}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localCountryNegatives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Excluded Countries:</div>
                                            <div className="space-y-1">
                                                {localCountryNegatives
                                                    .sort((a, b) => {
                                                        const aIndex = countryOptions.findIndex(opt => opt.value === a.value);
                                                        const bIndex = countryOptions.findIndex(opt => opt.value === b.value);
                                                        return aIndex - bIndex;
                                                    })
                                                    .map((item, index) => (
                                                        <div key={index} className="text-xs">
                                                            {item.label}
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    </TooltipContent>
                                )}
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <div>
                        <Label>Languages</Label>
                        <TooltipProvider>
                            <Tooltip open={tooltipStates.languagePositives} onOpenChange={(open) => setTooltipStates(prev => ({ ...prev, languagePositives: open }))}>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={sortedLanguageOptions}
                                            values={localLanguagePositives.map(item => item.value)}
                                            onChange={handleLanguagePositivesChange}
                                            placeholder="Select languages"
                                            showAsTags={true}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localLanguagePositives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Selected Languages:</div>
                                            <div className="space-y-1">
                                                {localLanguagePositives
                                                    .sort((a, b) => {
                                                        const aIndex = languageOptions.findIndex(opt => opt.value === a.value);
                                                        const bIndex = languageOptions.findIndex(opt => opt.value === b.value);
                                                        return aIndex - bIndex;
                                                    })
                                                    .map((item, index) => (
                                                        <div key={index} className="text-xs">
                                                            {item.label}
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    </TooltipContent>
                                )}
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="default" onClick={handleSubmit}>
                        {mode === 'edit' ? 'Update' : 'Create'}
                    </Button>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}; 