import React from "react";
import {
    Drawer,
    DrawerTrigger,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerFooter,
    DrawerClose,
} from "@/components/ui/drawer";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

// Example country and language options (should be replaced with real data or imported from a shared file)
const COUNTRY_OPTIONS: MultiSelectOption[] = [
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

const LANGUAGE_OPTIONS: MultiSelectOption[] = [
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

    const handleSubmit = () => {
        onSubmitCriteria({
            countryPositives: localCountryPositives,
            countryNegatives: localCountryNegatives,
            languagePositives: localLanguagePositives,
            languageNegatives: localLanguageNegatives,
        });
        onOpenChange(false);
    };

    return (
        <Drawer open={open} onOpenChange={onOpenChange} direction="right">
            <DrawerContent>
                <DrawerHeader>
                    <DrawerTitle>
                        {mode === 'edit' ? 'Edit Criteria: Countries & Languages' : 'Add Criteria: Countries & Languages'}
                    </DrawerTitle>
                </DrawerHeader>
                <div className="p-4 space-y-6">
                    <div>
                        <Label>Include Countries</Label>
                        <MultiSelect
                            options={COUNTRY_OPTIONS}
                            values={localCountryPositives}
                            onChange={setLocalCountryPositives}
                            placeholder="Select countries to include"
                        />
                    </div>
                    <div>
                        <Label>Exclude Countries</Label>
                        <MultiSelect
                            options={COUNTRY_OPTIONS}
                            values={localCountryNegatives}
                            onChange={setLocalCountryNegatives}
                            placeholder="Select countries to exclude"
                        />
                    </div>
                    <div>
                        <Label>Languages</Label>
                        <MultiSelect
                            options={LANGUAGE_OPTIONS}
                            values={localLanguagePositives}
                            onChange={setLocalLanguagePositives}
                            placeholder="Select languages"
                        />
                    </div>
                    {/* <div>
                        <Label>Exclude Languages</Label>
                        <MultiSelect
                            options={LANGUAGE_OPTIONS}
                            values={localLanguageNegatives}
                            onChange={setLocalLanguageNegatives}
                            placeholder="Select languages to exclude"
                        />
                    </div> */}
                </div>
                <DrawerFooter>
                    <Button variant="default" onClick={handleSubmit}>
                        {mode === 'edit' ? 'Update Criteria' : 'Create Criteria'}
                    </Button>
                    <DrawerClose asChild>
                        <Button variant="outline">Close</Button>
                    </DrawerClose>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}; 