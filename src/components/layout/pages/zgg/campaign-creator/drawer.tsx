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
    countryPositives: string[];
    countryNegatives: string[];
    languagePositives: string[];
    languageNegatives: string[];
    onChangeCountryPositives: (selected: string[]) => void;
    onChangeCountryNegatives: (selected: string[]) => void;
    onChangeLanguagePositives: (selected: string[]) => void;
    onChangeLanguageNegatives: (selected: string[]) => void;
    onSubmitCriteria: (criteria: {
        countryPositives: string[];
        countryNegatives: string[];
        languagePositives: string[];
        languageNegatives: string[];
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
    const [localCountryPositives, setLocalCountryPositives] = React.useState<string[]>(countryPositives);
    const [localCountryNegatives, setLocalCountryNegatives] = React.useState<string[]>(countryNegatives);
    const [localLanguagePositives, setLocalLanguagePositives] = React.useState<string[]>(languagePositives);
    const [localLanguageNegatives, setLocalLanguageNegatives] = React.useState<string[]>(languageNegatives);

    React.useEffect(() => {
        setLocalCountryPositives(countryPositives);
        setLocalCountryNegatives(countryNegatives);
        setLocalLanguagePositives(languagePositives);
        setLocalLanguageNegatives(languageNegatives);
    }, [countryPositives, countryNegatives, languagePositives, languageNegatives, open]);

    // Handle country positives change with mutual exclusion logic
    const handleCountryPositivesChange = (selected: string[]) => {
        setLocalCountryPositives(selected);
        // Remove any countries from negatives that are now in positives
        const filteredNegatives = localCountryNegatives.filter(country => !selected.includes(country));
        setLocalCountryNegatives(filteredNegatives);
        setValidationError(""); // Clear validation error when user makes changes
    };

    // Handle country negatives change with mutual exclusion logic
    const handleCountryNegativesChange = (selected: string[]) => {
        setLocalCountryNegatives(selected);
        // Remove any countries from positives that are now in negatives
        const filteredPositives = localCountryPositives.filter(country => !selected.includes(country));
        setLocalCountryPositives(filteredPositives);
        setValidationError(""); // Clear validation error when user makes changes
    };

    // Handle language positives change
    const handleLanguagePositivesChange = (selected: string[]) => {
        setLocalLanguagePositives(selected);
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
                        <MultiSelect
                            options={countryOptions}
                            values={localCountryPositives}
                            onChange={handleCountryPositivesChange}
                            placeholder="Select countries to include"
                        />
                    </div>
                    <div>
                        <Label>Exclude Countries</Label>
                        <MultiSelect
                            options={countryOptions}
                            values={localCountryNegatives}
                            onChange={handleCountryNegativesChange}
                            placeholder="Select countries to exclude"
                        />
                    </div>
                    <div>
                        <Label>Languages</Label>
                        <MultiSelect
                            options={languageOptions}
                            values={localLanguagePositives}
                            onChange={handleLanguagePositivesChange}
                            placeholder="Select languages"
                        />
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