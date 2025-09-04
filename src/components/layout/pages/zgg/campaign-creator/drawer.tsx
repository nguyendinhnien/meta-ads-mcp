import React from "react";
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

    // Load options from centralized constants
    React.useEffect(() => {
        const loadOptions = () => {
            try {
                const countries = getCountryOptions();
                const languages = getLanguageOptions();
                console.log("countries", countries);
                if (countries.length > 0) {
                    setCountryOptions(countries);
                }

                if (languages.length > 0) {
                    setLanguageOptions(languages);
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

    React.useEffect(() => {
        setLocalCountryPositives(countryPositives);
        setLocalCountryNegatives(countryNegatives);
        setLocalLanguagePositives(languagePositives);
        setLocalLanguageNegatives(languageNegatives);
    }, [countryPositives, countryNegatives, languagePositives, languageNegatives, open]);

    // Handle country positives change with mutual exclusion logic
    const handleCountryPositivesChange = (selected: { label: string, value: string }[] | string[]) => {
        console.log("selected", selected);
        const selectedObjects = Array.isArray(selected) && selected.length > 0 && typeof selected[0] === 'string'
            ? (selected as string[]).map(val => {
                const option = countryOptions.find(opt => opt.value === val);
                return option || { label: val, value: val };
            })
            : selected as { label: string, value: string }[];

        setLocalCountryPositives(selectedObjects);
        // Remove any countries from negatives that are now in positives
        const selectedValues = selectedObjects.map(item => item.value);
        const filteredNegatives = localCountryNegatives.filter(country => !selectedValues.includes(country.value));
        setLocalCountryNegatives(filteredNegatives);
        setValidationError(""); // Clear validation error when user makes changes
    };

    // Handle country negatives change with mutual exclusion logic
    const handleCountryNegativesChange = (selected: { label: string, value: string }[] | string[]) => {
        const selectedObjects = Array.isArray(selected) && selected.length > 0 && typeof selected[0] === 'string'
            ? (selected as string[]).map(val => {
                const option = countryOptions.find(opt => opt.value === val);
                return option || { label: val, value: val };
            })
            : selected as { label: string, value: string }[];

        setLocalCountryNegatives(selectedObjects);
        // Remove any countries from positives that are now in negatives
        const selectedValues = selectedObjects.map(item => item.value);
        const filteredPositives = localCountryPositives.filter(country => !selectedValues.includes(country.value));
        setLocalCountryPositives(filteredPositives);
        setValidationError(""); // Clear validation error when user makes changes
    };

    // Handle language positives change
    const handleLanguagePositivesChange = (selected: { label: string, value: string }[] | string[]) => {
        const selectedObjects = Array.isArray(selected) && selected.length > 0 && typeof selected[0] === 'string'
            ? (selected as string[]).map(val => {
                const option = languageOptions.find(opt => opt.value === val);
                return option || { label: val, value: val };
            })
            : selected as { label: string, value: string }[];

        setLocalLanguagePositives(selectedObjects);
        setValidationError(""); // Clear validation error when user makes changes
    };

    // Validation function
    const validateForm = (): boolean => {
        const hasCountryPositives = localCountryPositives.length > 0;
        const hasCountryNegatives = localCountryNegatives.length > 0;
        const hasLanguages = localLanguagePositives.length > 0;

        if (!hasCountryPositives && !hasCountryNegatives && !hasLanguages) {
            setValidationError("At least one field must be filled: Include Countries, Exclude Countries, or Languages");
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {mode === 'edit' ? 'Edit Locations & Languages' : 'Add Locations & Languages'}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-6">
                    {validationError && (
                        <Alert variant="destructive">
                            <AlertDescription>{validationError}</AlertDescription>
                        </Alert>
                    )}
                    <div>
                        <Label>Include Countries</Label>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={countryOptions}
                                            values={localCountryPositives}
                                            onChange={handleCountryPositivesChange}
                                            placeholder="Select countries to include"
                                            returnObjects={true}
                                            renderValue={(selected) => {
                                                if (selected.length === 0) return null;
                                                if (selected.length <= 3) {
                                                    return selected.map((item: any) => item.label).join(", ");
                                                }
                                                return `${selected.length} countries selected`;
                                            }}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localCountryPositives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Selected Countries:</div>
                                            <div className="space-y-1">
                                                {localCountryPositives.map((item, index) => (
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
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={countryOptions}
                                            values={localCountryNegatives}
                                            onChange={handleCountryNegativesChange}
                                            placeholder="Select countries to exclude"
                                            returnObjects={true}
                                            renderValue={(selected) => {
                                                if (selected.length === 0) return null;
                                                if (selected.length <= 3) {
                                                    return selected.map((item: any) => item.label).join(", ");
                                                }
                                                return `${selected.length} countries selected`;
                                            }}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localCountryNegatives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Excluded Countries:</div>
                                            <div className="space-y-1">
                                                {localCountryNegatives.map((item, index) => (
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
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div>
                                        <MultiSelect
                                            options={languageOptions}
                                            values={localLanguagePositives}
                                            onChange={handleLanguagePositivesChange}
                                            placeholder="Select languages"
                                            returnObjects={true}
                                            renderValue={(selected) => {
                                                if (selected.length === 0) return null;
                                                if (selected.length <= 3) {
                                                    return selected.map((item: any) => item.label).join(", ");
                                                }
                                                return `${selected.length} languages selected`;
                                            }}
                                        />
                                    </div>
                                </TooltipTrigger>
                                {localLanguagePositives.length > 3 && (
                                    <TooltipContent side="top" className="max-w-xs">
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Selected Languages:</div>
                                            <div className="space-y-1">
                                                {localLanguagePositives.map((item, index) => (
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