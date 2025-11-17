import { useEffect, useState, useMemo } from "react";

import { DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CheckIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CircleIcon } from "lucide-react";
import { GoogleStatus, GoogleCampaignData } from "@/lib/types-gg";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select";
import { useKeys } from "@/providers/keys-provider";
import { useSearchParams } from "next/navigation";

export const GeneralInfo = ({
    // Values
    fullCampaignName,
    packageName,
    dailyBudget,
    targetCPA,
    status,
    locationPositives,
    locationNegatives,
    languagePositives,
    languageNegatives,
    // Callbacks
    setFullCampaignName,
    setPackageName,
    setDailyBudget,
    setTargetCPA,
    setStatus,
    setLocationPositives,
    setLocationNegatives,
    setLanguagePositives,
    setLanguageNegatives,
    // Other props
    currentCampaign,
}: {
    // Values
    fullCampaignName: string;
    packageName: string;
    dailyBudget: number;
    targetCPA: number;
    status: GoogleStatus;
    locationPositives: string[];
    locationNegatives: string[];
    languagePositives: string[];
    languageNegatives: string[];
    // Callbacks
    setFullCampaignName: (value: string) => void;
    setPackageName: (value: string) => void;
    setDailyBudget: (value: number) => void;
    setTargetCPA: (value: number) => void;
    setStatus: (value: GoogleStatus) => void;
    setLocationPositives: (value: string[]) => void;
    setLocationNegatives: (value: string[]) => void;
    setLanguagePositives: (value: string[]) => void;
    setLanguageNegatives: (value: string[]) => void;
    // Other props
    currentCampaign: GoogleCampaignData | undefined;
}) => {
    const adAccount = useSearchParams().get("adAccountId");
    const { keys, setKeys } = useKeys();
    const googleAdAccounts = keys?.googleAdAccounts || [];
    const googleAdAccount = googleAdAccounts.find((account: any) => account.id === adAccount);
    const currencyCode = googleAdAccount?.currency_code || "USD";

    const workspace = keys.workspace;
    const workspaceCountries = workspace?.manageCountries;

    const [languages, setLanguages] = useState<Array<{ label: string, value: string, languageCode: string }>>([]);
    const [countries, setCountries] = useState<Array<{ label: string, value: string, countryCode: string }>>([]);

    useEffect(() => {
        setLanguages(keys?.googleLanguages ?? []);
    }, [keys?.googleLanguages]);

    useEffect(() => {
        setCountries(keys?.googleLocations ?? []);
    }, [keys?.googleLocations]);

    const formatNumberWithTwoDecimals = (value: string | number): number => {
        if (value === '' || value === null || value === undefined) {
            return 0;
        }

        const stringValue = String(value);
        // Remove any non-numeric characters except decimal point
        let cleanedValue = stringValue.replace(/[^\d.]/g, '');

        // Handle multiple decimal points - keep only the first one
        const decimalIndex = cleanedValue.indexOf('.');
        if (decimalIndex !== -1) {
            const beforeDecimal = cleanedValue.substring(0, decimalIndex);
            const afterDecimal = cleanedValue.substring(decimalIndex + 1).replace(/\./g, '');
            // Limit to 2 decimal places
            if (afterDecimal.length > 2) {
                cleanedValue = beforeDecimal + '.' + afterDecimal.substring(0, 2);
            } else {
                cleanedValue = beforeDecimal + '.' + afterDecimal;
            }
        }

        // Handle empty string or just decimal point
        if (cleanedValue === '' || cleanedValue === '.') {
            return 0;
        }

        // Parse to number
        const numValue = parseFloat(cleanedValue);

        // Check if valid number
        if (isNaN(numValue) || !isFinite(numValue)) {
            return 0;
        }

        // Round to 2 decimal places to ensure precision
        return Math.round(numValue * 100) / 100;
    };

    const handleChangeTargetCPA = (e: any) => {
        const formattedValue = formatNumberWithTwoDecimals(e.target.value);
        setTargetCPA(formattedValue);
    };

    const handleChangeDailyBudget = (e: any) => {
        const formattedValue = formatNumberWithTwoDecimals(e.target.value);
        setDailyBudget(formattedValue);
    };

    const handleChangePackageName = (e: any) => {
        const pkgName = e.target.value;
        setPackageName(pkgName);
    };

    const handleChangeLocationPositives = (selected: string[]) => {
        setLocationPositives(selected);
        setLocationNegatives(locationNegatives.filter(loc => !selected.includes(loc)));
    };
    const handleChangeLocationNegatives = (selected: string[]) => {
        setLocationNegatives(selected);
        setLocationPositives(locationPositives.filter(loc => !selected.includes(loc)));
    };
    const handleChangeLanguagePositives = (selected: string[]) => {
        setLanguagePositives(selected);
        setLanguageNegatives(languageNegatives.filter(lang => !selected.includes(lang)));
    };

    const handleChangeName = (e: any) => {
        const n = e.target.value;
        setFullCampaignName(n);
    };
    const [countryOptions, setCountryOptions] = useState<MultiSelectOption[]>([]);
    const [languageOptions, setLanguageOptions] = useState<MultiSelectOption[]>([]);

    // Load options from centralized constants
    useEffect(() => {
        const loadOptions = () => {
            try {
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
    }, [countries, languages, workspaceCountries]);

    // Memoized sorted options for better performance - selected items first
    const sortedCountryOptionsForPositives = useMemo(() => {
        return [...countryOptions].sort((a, b) => {
            const aSelected = locationPositives.includes(a.value);
            const bSelected = locationPositives.includes(b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [countryOptions, locationPositives]);

    const sortedCountryOptionsForNegatives = useMemo(() => {
        return [...countryOptions].sort((a, b) => {
            const aSelected = locationNegatives.includes(a.value);
            const bSelected = locationNegatives.includes(b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [countryOptions, locationNegatives]);

    const sortedLanguageOptions = useMemo(() => {
        return [...languageOptions].sort((a, b) => {
            const aSelected = languagePositives.includes(a.value);
            const bSelected = languagePositives.includes(b.value);

            // Selected items first
            if (aSelected && !bSelected) return -1;
            if (!aSelected && bSelected) return 1;

            // Then sort alphabetically
            return a.label.localeCompare(b.label);
        });
    }, [languageOptions, languagePositives]);

    return (
        <div className="mx-6">
            <DialogTitle>General</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="campaign_name" className="text-left">
                        Campaign name
                    </Label>
                    <div className="col-span-3 relative">
                        <Input
                            // disabled={action !== "create"}
                            id="name"
                            value={fullCampaignName}
                            className="pr-16"
                            onChange={handleChangeName}
                            maxLength={128}
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-muted-foreground">
                            {fullCampaignName.length}/128
                        </span>
                    </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="app_id" className="text-left">
                        App ID
                    </Label>
                    <Input
                        disabled={currentCampaign !== undefined}
                        id="app_id"
                        value={packageName}
                        className="col-span-3"
                        onChange={handleChangePackageName}
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="daily_budget" className="text-left">
                        Daily budget
                    </Label>
                    <div className="col-span-3 relative">
                        <Input
                            id="daily_budget"
                            type="number"
                            value={dailyBudget}
                            className="pr-12"
                            onChange={handleChangeDailyBudget}
                            step="0.01"
                            min="0"
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-sm text-muted-foreground">
                            {currencyCode}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="target_cpa" className="text-left">
                        Target CPA
                    </Label>
                    <div className="col-span-3 relative">
                        <Input
                            id="target_cpa"
                            type="number"
                            value={targetCPA}
                            className="pr-12"
                            onChange={handleChangeTargetCPA}
                            step="0.01"
                            min="0"
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-sm text-muted-foreground">
                            {currencyCode}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="status" className="text-left">
                        Status
                    </Label>
                    <Select value={status as GoogleStatus} onValueChange={(value) => setStatus(value as GoogleStatus)} name="status">
                        <SelectTrigger id="status" className="col-span-3" disabled={currentCampaign === undefined}>
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={GoogleStatus.PAUSED}>
                                <CircleIcon
                                    className="text-yellow-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Paused
                            </SelectItem>
                            <SelectItem value={GoogleStatus.ENABLED}>
                                <CircleIcon
                                    className="text-green-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Enabled
                            </SelectItem>
                            <SelectItem value={GoogleStatus.REMOVED} disabled>
                                <CircleIcon
                                    className="text-grey-500 w-2 h-2 fill-current"
                                    style={{ width: '0.5rem', height: '0.5rem' }}
                                />
                                Removed
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <Separator className="my-2" />
            <DialogTitle>Languages and Locations</DialogTitle>
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="locations" className="text-left">
                        Locations
                    </Label>
                    <MultiSelect
                        options={sortedCountryOptionsForPositives}
                        values={locationPositives}
                        onChange={handleChangeLocationPositives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                countryOptions.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select locations"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="except_locations" className="text-left">
                        Exclude locations
                    </Label>
                    <MultiSelect
                        options={sortedCountryOptionsForNegatives}
                        values={locationNegatives}
                        onChange={handleChangeLocationNegatives}
                        placeholder="Select locations"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                countryOptions.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select locations"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="languages" className="text-left">
                        Languages
                    </Label>
                    <MultiSelect
                        options={sortedLanguageOptions}
                        values={languagePositives}
                        onChange={handleChangeLanguagePositives}
                        placeholder="Select languages"
                        className="col-span-3"
                        renderValue={selected =>
                            selected.length ?
                                languageOptions.filter(status => selected.includes(status.value))
                                    .map(status => status.label)
                                    .join(", ") : "Select languages"
                        }
                        dropdownClassName="max-h-60 overflow-y-auto"
                        optionRender={({ option, checked }) => (
                            <div className="flex items-center gap-2">
                                <span className="flex-1">{option.label}</span>
                                {checked && <CheckIcon className="w-4 h-4 text-primary shrink-0" />}
                            </div>
                        )}
                        searchPlaceholder="Search statuses..."
                    />
                </div>
            </div>
        </div>
    );
};
